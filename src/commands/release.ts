import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { insertSection, renderSection } from '../core/changelog.ts';
import { loadConfig, resolveConfig, type ConfigInput, type ShipeasyConfig } from '../config/config.ts';
import { parseCommits } from '../core/conventional.ts';
import { ShipeasyError } from '../core/errors.ts';
import { createExecutor, type Executor } from '../system/exec.ts';
import * as git from '../vcs/git.ts';
import { openUrl } from '../system/browser.ts';
import { createGithubRelease, newReleaseUrl, parseGithubRepo, type GithubRepo } from '../vcs/github.ts';
import { createLogger, type Logger } from '../system/logger.ts';
import { detectPackageManager, publishCommand } from '../package/pm.ts';
import { parse } from '../core/semver.ts';
import { detectEcosystem, readModulePath, setModuleMajor, versionFromTag } from '../package/go.ts';
import {
  readPackage,
  type PackageInfo,
  setDependencyVersions,
  setLockVersion,
  setVersion,
} from '../package/pkg.ts';
import { render } from '../core/template.ts';
import { resolveVersion } from '../core/version.ts';

export interface ReleaseOptions {
  cwd?: string;
  /** Explicit version, release type (`minor`, `prerelease`, ...) or `auto` (default). */
  increment?: string;
  /** Print what would happen without changing anything. */
  dryRun?: boolean;
  /** Path to a config file; defaults to `.shipeasy.json` / package.json "shipeasy". */
  configPath?: string;
  /** Overrides applied on top of the config file (e.g. CLI flags). */
  config?: ConfigInput;
  logger?: Logger;
  executor?: Executor;
  /** Asked once, before anything changes. Omit to proceed without asking. */
  confirm?: (question: string) => Promise<boolean>;
  now?: () => Date;
  /** Environment used to find the GitHub token. Defaults to process.env. */
  env?: Readonly<Record<string, string | undefined>>;
  /** HTTP client for the GitHub API. Defaults to the global fetch. */
  fetch?: typeof fetch;
  /** Opens a URL in the browser (used when there is no GitHub token). Defaults to the OS opener. */
  openUrl?: (url: string) => Promise<boolean>;
  /** Monorepo: only commits that touched `cwd` count (used by the workspaces release). */
  scoped?: boolean;
  /** With `scoped`: sub-directories (relative to `cwd`) whose commits do not count, e.g. nested Go modules. */
  excludePaths?: readonly string[];
  /** Monorepo: where the shared config lives, when it is not `cwd`. */
  configRoot?: string;
  /** Config defaults, applied below the config file and the overrides. */
  defaults?: ConfigInput;
  /** Monorepo: dependency name → new version, written into this package's package.json. */
  dependencyUpdates?: Readonly<Record<string, string>>;
}

export interface ReleaseResult {
  name: string;
  previousVersion: string;
  version: string;
  tagName: string;
  dryRun: boolean;
  committed: boolean;
  tagged: boolean;
  pushed: boolean;
  published: boolean;
  /** The generated changelog section (when the changelog or GitHub release is enabled). */
  changelog: string | undefined;
  /** URL of the GitHub release, when one was created. */
  githubRelease: string | undefined;
  /** `api` = created directly, `browser` = the prefilled "new release" page was opened. */
  githubReleaseVia: 'api' | 'browser' | undefined;
}

const isoDate = (d: Date): string => d.toISOString().slice(0, 10);

async function readIfExists(path: string): Promise<string | undefined> {
  return existsSync(path) ? readFile(path, 'utf8') : undefined;
}

export async function release(options: ReleaseOptions = {}): Promise<ReleaseResult> {
  const cwd = resolve(options.cwd ?? process.cwd());
  const dryRun = options.dryRun ?? false;
  const logger = options.logger ?? createLogger();
  const exec = options.executor ?? createExecutor({ cwd, dryRun, logger });
  const now = options.now ?? (() => new Date());

  const config: ShipeasyConfig = resolveConfig(
    options.defaults ?? {},
    await loadConfig(resolve(options.configRoot ?? cwd), options.configPath),
    options.config ?? {},
  );

  // Go modules have no version file: the version is the latest git tag, and publishing is pushing the tag.
  const isGo = detectEcosystem(cwd, config.ecosystem) === 'go';
  let pkg: PackageInfo = isGo
    ? { name: await readModulePath(cwd), version: '0.0.0', private: false, raw: '' }
    : await readPackage(cwd);
  if (isGo && !config.git.tag) throw new ShipeasyError('Go releases are made by git tag; enable git.tag.');

  const pm = isGo ? 'npm' : detectPackageManager(cwd, config.packageManager, pkg.raw);
  if (!isGo && pkg.private && config.npm.publish) {
    logger.warn(`"${pkg.name}" is private; skipping publish.`);
    config.npm.publish = false;
  }

  // --- preflight ----------------------------------------------------------
  if (isGo) config.npm.publish = false;
  const gitWrites = config.git.commit || config.git.tag || config.git.push;
  const inRepo = await git.isGitRepo(exec);
  if (gitWrites && !inRepo) {
    throw new ShipeasyError('Not a git repository. Run `git init` or pass --no-git.');
  }

  // In a dry run, blocking problems are reported instead of aborting.
  const problem = (message: string): void => {
    if (!dryRun) throw new ShipeasyError(message);
    logger.warn(`${message} (ignored in dry-run)`);
  };

  const tagPattern = render(config.git.tagName, { name: pkg.name, version: '*' });
  let latestTag: string | undefined;
  let remote = false;
  if (inRepo) {
    if (gitWrites) {
      if (config.git.requireCleanDir && !(await git.isClean(exec))) {
        problem('Working directory is not clean. Commit or stash your changes first.');
      }
      if (config.git.requireBranch) {
        const branch = await git.currentBranch(exec);
        if (branch !== config.git.requireBranch) {
          problem(`Releases must be made from "${config.git.requireBranch}" (currently on "${branch}").`);
        }
      }
      remote = await git.hasRemote(exec);
      if (config.git.push && !remote) logger.warn('No git remote configured; skipping push.');
    }
    latestTag = await git.latestTag(exec, tagPattern);
  }
  if (isGo) {
    if (!inRepo) throw new ShipeasyError('Go releases need a git repository: the version is the git tag.');
    pkg = {
      ...pkg,
      version: (latestTag && versionFromTag(latestTag, config.git.tagName, pkg.name)) || '0.0.0',
    };
  }
  const doPush = config.git.push && remote && gitWrites;

  // GitHub release: needs a github.com repo and a token, so check before changing anything.
  let ghRepo: GithubRepo | undefined;
  let ghToken: string | undefined;
  if (config.github.release) {
    const source = config.github.repo || (inRepo ? await git.remoteUrl(exec) : undefined);
    ghRepo = (source && parseGithubRepo(source)) || undefined;
    if (!ghRepo) {
      problem(
        'GitHub release: could not determine the GitHub repository (set github.repo or add a github.com remote).',
      );
    }
    ghToken = await findGithubToken(options.env, config.github.tokenEnv, exec);
    if (!ghToken) {
      logger.warn(
        `GitHub release: no token found (${config.github.tokenEnv}, GH_TOKEN, gh CLI); the "new release" page will be opened in your browser instead.`,
      );
    }
    if (!config.git.tag || !doPush) {
      logger.warn('GitHub release needs the tag to be pushed; enable git.tag and git.push.');
    }
  }

  // --- decide the version -------------------------------------------------
  const commits = inRepo
    ? parseCommits(
        await git.commitsSince(exec, latestTag, options.scoped ? '.' : undefined, options.excludePaths),
      )
    : [];
  const { version, reason } = resolveVersion({
    current: pkg.version,
    increment: options.increment,
    preid: config.preid,
    commits,
  });
  const vars = { name: pkg.name, version, latestVersion: pkg.version };
  const tagName = render(config.git.tagName, vars);
  if (config.git.tag && inRepo && (await git.tagExists(exec, tagName))) {
    problem(`Tag ${tagName} already exists.`);
  }

  // Go: major version 2+ must be part of the module path (module example.com/app/v2).
  const goMod = isGo ? await readIfExists(join(cwd, 'go.mod')) : undefined;
  const moduleChange = goMod === undefined ? undefined : setModuleMajor(goMod, version);

  const prereleaseId = parse(version)?.prerelease[0];
  const distTag =
    config.npm.tag ||
    (typeof prereleaseId === 'string' ? prereleaseId : prereleaseId === undefined ? undefined : 'next');

  // --- plan ---------------------------------------------------------------
  const plan = [
    `${pkg.name}: ${pkg.version} → ${version} (${reason})`,
    config.changelog.enabled && `update ${config.changelog.file}`,
    moduleChange && `go.mod: module ${moduleChange.from} → ${moduleChange.to}`,
    config.git.commit && `git commit "${render(config.git.commitMessage, vars)}"`,
    config.git.tag && `git tag ${tagName}`,
    doPush && 'git push --follow-tags',
    config.github.release &&
      `GitHub release ${render(config.github.releaseName, { name: pkg.name, version })}${ghRepo ? ` (${ghRepo.owner}/${ghRepo.repo})` : ''}${ghToken ? '' : ' via browser'}`,
    config.npm.publish && `${pm} publish${distTag ? ` --tag ${distTag}` : ''}`,
    isGo && `Go modules are published by their tag: ${tagName}${doPush ? '' : ' (push it yourself)'}`,
    isGo &&
      doPush &&
      config.go.warmProxy &&
      `ask the Go proxy for ${moduleChange?.to ?? pkg.name}@v${version}`,
  ].filter((line): line is string => typeof line === 'string');
  logger.info('Release plan:');
  for (const line of plan) logger.info(`  • ${line}`);

  if (!dryRun && options.confirm && !(await options.confirm('Proceed with the release?'))) {
    throw new ShipeasyError('Release aborted.', 130);
  }

  // --- execute ------------------------------------------------------------
  const write = async (path: string, content: string): Promise<void> => {
    if (dryRun) logger.dry(`write ${path}`);
    else await writeFile(join(cwd, path), content);
  };
  const runHooks = async (hooks: readonly string[]): Promise<void> => {
    for (const hook of hooks) await exec.shell(render(hook, { ...vars, tagName }));
  };

  await runHooks(config.hooks.beforeBump);

  const changedFiles: string[] = [];
  if (isGo) {
    if (moduleChange) {
      changedFiles.push('go.mod');
      await write('go.mod', moduleChange.text);
      logger.warn(
        `The module path changed to ${moduleChange.to}: update the import paths in your code (and in modules that import this one).`,
      );
    }
  } else {
    changedFiles.push('package.json');
    await write(
      'package.json',
      setDependencyVersions(setVersion(pkg.raw, version), options.dependencyUpdates ?? {}),
    );

    const lock = await readIfExists(join(cwd, 'package-lock.json'));
    if (lock !== undefined) {
      changedFiles.push('package-lock.json');
      await write('package-lock.json', setLockVersion(lock, version));
    }
  }

  let changelog: string | undefined;
  if (config.changelog.enabled || config.github.release) {
    changelog = renderSection(
      {
        version,
        date: isoDate(now()),
        tagName,
        previousVersion: pkg.version,
        previousTag: latestTag ?? render(config.git.tagName, { name: pkg.name, version: pkg.version }),
      },
      commits,
      config.changelog,
    );
    if (config.changelog.enabled) {
      const file = config.changelog.file;
      changedFiles.push(file);
      await write(
        file,
        insertSection(await readIfExists(join(cwd, file)), changelog, config.changelog.header),
      );
    }
    if (dryRun) logger.info(`\n${changelog}\n`);
  }

  await runHooks(config.hooks.afterBump);

  let committed = false;
  let tagged = false;
  let pushed = false;
  let published = false;

  if (config.git.commit && changedFiles.length > 0) {
    await git.add(exec, changedFiles);
    await git.commit(exec, render(config.git.commitMessage, vars));
    committed = true;
  }
  if (config.git.tag) {
    await git.tag(exec, tagName, render(config.git.tagAnnotation, vars));
    tagged = true;
  }
  if (doPush) {
    await git.push(exec);
    pushed = true;
  }
  if (config.npm.publish) {
    const { file, args } = publishCommand(pm, { tag: distTag || undefined, access: config.npm.access });
    await exec.write(file, args);
    published = true;
  }
  if (isGo && pushed) {
    published = true; // pushing the tag is what publishes a Go module
    if (config.go.warmProxy) {
      // Best effort: the tag is already public, the proxy would fetch it on the first request anyway.
      try {
        await exec.write('go', ['list', '-m', `${moduleChange?.to ?? pkg.name}@v${version}`]);
      } catch (error) {
        logger.warn(`Could not warm the Go proxy: ${(error as Error).message.split('\n')[0]}`);
      }
    }
  }

  let githubRelease: string | undefined;
  let githubReleaseVia: 'api' | 'browser' | undefined;
  if (config.github.release) {
    const name = render(config.github.releaseName, vars);
    const body = render(config.github.notes, {
      ...vars,
      changelog: (changelog ?? '').split('\n').slice(1).join('\n').trim(),
      date: isoDate(now()),
      tagName,
      previousTag: latestTag ?? render(config.git.tagName, { name: pkg.name, version: pkg.version }),
      compareUrl: ghRepo
        ? `https://github.com/${ghRepo.owner}/${ghRepo.repo}/compare/${latestTag ?? render(config.git.tagName, { name: pkg.name, version: pkg.version })}...${tagName}`
        : '',
    }).trim();
    if (dryRun || !ghRepo) {
      logger.dry(`${ghToken ? 'create' : 'open in browser'} GitHub release "${name}" for tag ${tagName}`);
    } else if (!ghToken) {
      githubRelease = newReleaseUrl({
        ...ghRepo,
        tagName,
        name,
        body,
        prerelease: prereleaseId !== undefined,
      });
      githubReleaseVia = 'browser';
      const opened = await (options.openUrl ?? openUrl)(githubRelease);
      logger.step(`Finish the GitHub release in your browser: ${githubRelease}`);
      if (!opened) logger.warn('Could not launch a browser; open the link above manually.');
    } else {
      githubReleaseVia = 'api';
      githubRelease = await createGithubRelease({
        ...ghRepo,
        token: ghToken,
        tagName,
        name,
        body,
        draft: config.github.draft,
        prerelease: prereleaseId !== undefined,
        ...(options.fetch && { fetch: options.fetch }),
      });
      logger.step(`GitHub release: ${githubRelease}`);
    }
  }

  await runHooks(config.hooks.afterRelease);

  logger.step(dryRun ? `Dry run complete: would release ${version}.` : `Released ${pkg.name}@${version}`);
  return {
    name: pkg.name,
    previousVersion: pkg.version,
    version,
    tagName,
    dryRun,
    committed,
    tagged,
    pushed,
    published,
    changelog,
    githubRelease,
    githubReleaseVia,
  };
}

/** Token from the environment; only when no explicit env is given, fall back to the `gh` CLI. */
async function findGithubToken(
  explicitEnv: Readonly<Record<string, string | undefined>> | undefined,
  tokenEnv: string,
  exec: Executor,
): Promise<string | undefined> {
  const env = explicitEnv ?? process.env;
  const fromEnv = env[tokenEnv] || env['GH_TOKEN'];
  if (fromEnv) return fromEnv;
  if (explicitEnv) return undefined;
  try {
    return (await exec.read('gh', ['auth', 'token'])).trim() || undefined;
  } catch {
    return undefined; // gh not installed or not logged in
  }
}
