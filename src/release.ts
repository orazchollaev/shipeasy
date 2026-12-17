import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { insertSection, renderSection } from './changelog.ts';
import { loadConfig, resolveConfig, type ConfigInput, type ShipeasyConfig } from './config.ts';
import { parseCommits } from './conventional.ts';
import { ShipeasyError } from './errors.ts';
import { createExecutor, type Executor } from './exec.ts';
import * as git from './git.ts';
import { createLogger, type Logger } from './logger.ts';
import { detectPackageManager, publishCommand } from './pm.ts';
import { parse } from './semver.ts';
import { readPackage, setLockVersion, setVersion } from './pkg.ts';
import { render } from './template.ts';
import { resolveVersion } from './version.ts';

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
  /** The generated changelog section (when the changelog is enabled). */
  changelog: string | undefined;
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

  const pkg = await readPackage(cwd);
  const config: ShipeasyConfig = resolveConfig(
    await loadConfig(cwd, options.configPath),
    options.config ?? {},
  );

  const pm = detectPackageManager(cwd, config.packageManager, pkg.raw);
  if (pkg.private && config.npm.publish) {
    logger.warn(`"${pkg.name}" is private; skipping publish.`);
    config.npm.publish = false;
  }

  // --- preflight ----------------------------------------------------------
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

  const tagPattern = render(config.git.tagName, { version: '*' });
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
  const doPush = config.git.push && remote && gitWrites;

  // --- decide the version -------------------------------------------------
  const commits = inRepo ? parseCommits(await git.commitsSince(exec, latestTag)) : [];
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

  const prereleaseId = parse(version)?.prerelease[0];
  const distTag =
    config.npm.tag || (typeof prereleaseId === 'string' ? prereleaseId : prereleaseId === undefined ? undefined : 'next');

  // --- plan ---------------------------------------------------------------
  const plan = [
    `${pkg.name}: ${pkg.version} → ${version} (${reason})`,
    config.changelog.enabled && `update ${config.changelog.file}`,
    config.git.commit && `git commit "${render(config.git.commitMessage, vars)}"`,
    config.git.tag && `git tag ${tagName}`,
    doPush && 'git push --follow-tags',
    config.npm.publish && `${pm} publish${distTag ? ` --tag ${distTag}` : ''}`,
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

  const changedFiles = ['package.json'];
  await write('package.json', setVersion(pkg.raw, version));

  const lock = await readIfExists(join(cwd, 'package-lock.json'));
  if (lock !== undefined) {
    changedFiles.push('package-lock.json');
    await write('package-lock.json', setLockVersion(lock, version));
  }

  let changelog: string | undefined;
  if (config.changelog.enabled) {
    changelog = renderSection(
      {
        version,
        date: isoDate(now()),
        tagName,
        previousVersion: pkg.version,
        previousTag: latestTag ?? render(config.git.tagName, { version: pkg.version }),
      },
      commits,
      config.changelog,
    );
    const file = config.changelog.file;
    changedFiles.push(file);
    await write(file, insertSection(await readIfExists(join(cwd, file)), changelog, config.changelog.header));
    if (dryRun) logger.info(`\n${changelog}\n`);
  }

  await runHooks(config.hooks.afterBump);

  let committed = false;
  let tagged = false;
  let pushed = false;
  let published = false;

  if (config.git.commit) {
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
  };
}
