import { relative, resolve } from 'node:path';
import { loadConfig, resolveConfig, type ConfigInput } from '../config/config.ts';
import { ShipeasyError } from '../core/errors.ts';
import { parseCommits } from '../core/conventional.ts';
import { render } from '../core/template.ts';
import { breakingChoice, type BreakingBump } from '../core/version.ts';
import { versionFromTag } from '../package/go.ts';
import { detectEcosystem } from '../package/project.ts';
import {
  discoverGoModules,
  discoverWorkspaces,
  sortByDependencies,
  type WorkspacePackage,
} from '../package/workspaces.ts';
import { createExecutor, type Executor } from '../system/exec.ts';
import { createLogger } from '../system/logger.ts';
import { PLAIN } from '../system/style.ts';
import * as git from '../vcs/git.ts';
import { release, type ReleaseOptions, type ReleaseResult } from './release.ts';
import { gt, isReleaseType, parse } from '../core/semver.ts';

export interface WorkspaceReleaseOptions extends Omit<
  ReleaseOptions,
  'executor' | 'scoped' | 'configRoot' | 'dependencyUpdates'
> {
  /** Only release these packages (by name), plus the dependents that must follow. */
  filter?: readonly string[];
  /** Builds the executor for a package directory. Defaults to the real one. */
  createExecutor?: (cwd: string) => Executor;
}

/** Per-package defaults: tags and commits are named after the package. */
const WORKSPACE_DEFAULTS: ConfigInput = {
  git: {
    tagName: '${name}@${version}',
    commitMessage: 'chore(release): ${name}@${version}',
    tagAnnotation: 'Release ${name}@${version}',
  },
};

/**
 * Releases every workspace package that changed since its own last tag. Packages that depend on a
 * released package get their dependency range updated and a patch release of their own.
 * Dependencies are released before their dependents.
 */
export async function releaseWorkspaces(options: WorkspaceReleaseOptions = {}): Promise<ReleaseResult[]> {
  const root = resolve(options.cwd ?? process.cwd());
  const dryRun = options.dryRun ?? false;
  const logger = options.logger ?? createLogger();
  const style = logger.style ?? PLAIN;
  const makeExecutor = options.createExecutor ?? ((cwd: string) => createExecutor({ cwd, dryRun, logger }));
  const inc = options.increment;
  const explicit = inc !== undefined && inc !== 'auto';
  const exact = explicit && !isReleaseType(inc);
  if (exact && !parse(inc)) {
    throw new ShipeasyError(
      `"${inc}" is neither a version nor a release type (major, minor, patch, ...) or auto.`,
    );
  }

  const config = resolveConfig(
    WORKSPACE_DEFAULTS,
    await loadConfig(root, options.configPath),
    options.config ?? {},
  );

  const ecosystem = detectEcosystem(root, config.ecosystem);
  if (ecosystem !== 'npm' && ecosystem !== 'go') {
    throw new ShipeasyError(
      `--workspaces works with npm packages and Go modules, not with ${ecosystem} projects.`,
    );
  }
  const isGo = ecosystem === 'go';
  // Go tags a module in a sub-directory as "<dir>/vX.Y.Z"; the root module is plain "vX.Y.Z".
  const tagNameFor = (pkg: WorkspacePackage): string => {
    if (!isGo) return config.git.tagName;
    const dir = relative(root, pkg.dir).replace(/\\/g, '/');
    return dir === '' ? 'v${version}' : `${dir}/v` + '${version}';
  };

  // Several packages share one list of GitHub releases, so each title says which package it is.
  const releaseNameFor = (pkg: WorkspacePackage): string => {
    const name = isGo ? relative(root, pkg.dir).replace(/\\/g, '/') : pkg.name.replace(/^@/, '');
    return name === '' ? 'v${version}' : 'v${version}@' + name;
  };

  // Go: a nested module is not part of the module above it, so its commits do not count there.
  const nestedOf = (pkg: WorkspacePackage): string[] =>
    isGo
      ? all
          .filter(
            (o) => o !== pkg && relative(pkg.dir, o.dir) !== '' && !relative(pkg.dir, o.dir).startsWith('..'),
          )
          .map((o) => relative(pkg.dir, o.dir).replace(/\\/g, '/'))
      : [];

  const all = isGo ? await discoverGoModules(root) : await discoverWorkspaces(root);
  const publishable = all.filter((p) => !p.private);
  if (publishable.length === 0) throw new ShipeasyError('No public workspace packages to release.');
  for (const name of options.filter ?? []) {
    if (!publishable.some((p) => p.name === name))
      throw new ShipeasyError(`Unknown workspace package: ${name}`);
  }
  const candidates = options.filter?.length
    ? publishable.filter((p) => options.filter?.includes(p.name))
    : publishable;

  if (exact) {
    // Checked for all of them first, so that no release stops halfway through the list.
    const newer = candidates.filter((p) => !gt(inc.replace(/^v/, ''), p.version));
    if (newer.length > 0) {
      throw new ShipeasyError(
        `Version ${inc} must be greater than ${newer.map((p) => `${p.name}@${p.version}`).join(', ')}. Use --filter to choose packages.`,
      );
    }
  }

  // 1. which packages changed on their own?
  const reasons = new Map<string, string>();
  const bumps = new Map<string, BreakingBump>();
  for (const pkg of candidates) {
    if (explicit) {
      reasons.set(pkg.name, exact ? `version ${inc.replace(/^v/, '')}` : `${inc} bump`);
      continue;
    }
    const exec = makeExecutor(pkg.dir);
    const tag = await git.latestTag(exec, render(tagNameFor(pkg), { name: pkg.name, version: '*' }));
    const commits = parseCommits(await git.commitsSince(exec, tag, '.', nestedOf(pkg)));
    if (commits.length > 0) {
      reasons.set(
        pkg.name,
        `${commits.length} commit${commits.length === 1 ? '' : 's'} since ${tag ?? 'the start'}`,
      );
      // Asked here, for all packages, so that no question comes after the first package is released.
      const current = isGo
        ? ((tag && versionFromTag(tag, tagNameFor(pkg), pkg.name)) ?? '0.0.0')
        : pkg.version;
      const choice = dryRun ? undefined : breakingChoice({ current, increment: inc, commits });
      if (choice && options.chooseBump) {
        const bump = await options.chooseBump({ ...choice, name: pkg.name });
        bumps.set(pkg.name, bump);
        reasons.set(pkg.name, `${reasons.get(pkg.name)}, ${bump} bump → ${choice.versions[bump]}`);
      }
    }
  }

  // 2. dependents of released packages follow with a patch release
  const patchOnly = new Set<string>();
  for (let grew = true; grew;) {
    grew = false;
    for (const pkg of publishable) {
      if (reasons.has(pkg.name)) continue;
      const via = pkg.dependencies.find((d) => reasons.has(d));
      if (via) {
        reasons.set(pkg.name, `depends on ${via}`);
        patchOnly.add(pkg.name);
        grew = true;
      }
    }
  }

  const selected = sortByDependencies(publishable.filter((p) => reasons.has(p.name)));
  if (selected.length === 0)
    throw new ShipeasyError('Nothing to release: no workspace package changed since its last release.');

  const label = (p: WorkspacePackage): string => `${p.name} (${relative(root, p.dir) || '.'})`;
  logger.info(
    style.bold(`Workspace release plan (${selected.length} package${selected.length === 1 ? '' : 's'}):`),
  );
  for (const pkg of selected) {
    logger.info(`  ${style.cyan('•')} ${style.bold(label(pkg))}: ${reasons.get(pkg.name)}`);
  }

  if (!dryRun && options.confirm && !(await options.confirm('Release these packages?'))) {
    throw new ShipeasyError('Release aborted.', 130);
  }

  // 3. release them one by one, dependencies first
  const results: ReleaseResult[] = [];
  const released: Record<string, string> = {};
  for (const pkg of selected) {
    logger.step(style.bold(pkg.name));
    const updates = Object.fromEntries(
      pkg.dependencies.filter((d) => d in released).map((d) => [d, released[d] as string]),
    );
    const {
      filter: _filter,
      createExecutor: _create,
      confirm: _confirm,
      chooseBump: _choose,
      ...rest
    } = options;
    const result = await release({
      ...rest,
      cwd: pkg.dir,
      configRoot: root,
      scoped: true,
      excludePaths: nestedOf(pkg),
      defaults: { ...WORKSPACE_DEFAULTS, github: { releaseName: releaseNameFor(pkg) } },
      ...(isGo && {
        config: { ...options.config, git: { ...options.config?.git, tagName: tagNameFor(pkg) } },
      }),
      executor: makeExecutor(pkg.dir),
      dependencyUpdates: updates,
      increment: patchOnly.has(pkg.name) && (!explicit || exact) ? 'patch' : (bumps.get(pkg.name) ?? inc),
    });
    released[pkg.name] = result.version;
    results.push(result);
  }
  logger.step(
    style.bold(
      dryRun
        ? `Dry run complete: would release ${results.map((r) => `${r.name}@${r.version}`).join(', ')}.`
        : style.green(`Released ${results.map((r) => `${r.name}@${r.version}`).join(', ')}`),
    ),
  );
  return results;
}
