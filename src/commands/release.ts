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
import { PLAIN } from '../system/style.ts';
import { detectPackageManager, publishCommand } from '../package/pm.ts';
import { parse } from '../core/semver.ts';
import { planImportPaths, readModulePath, setModuleMajor, versionFromTag } from '../package/go.ts';
import { detectEcosystem, readProject, type Command, type Project } from '../package/project.ts';
import {
  readPackage,
  type PackageInfo,
  setDependencyVersions,
  setLockVersion,
  setVersion,
} from '../package/pkg.ts';
import { planNativeVersions, type NativeChange } from '../package/native.ts';
import { render } from '../core/template.ts';
import { breakingChoice, resolveVersion, type BreakingBump, type BreakingChoice } from '../core/version.ts';
import { journalPath, readJournal, STEPS, writeJournal, type Journal, type Step } from '../vcs/journal.ts';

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
  /**
   * `auto` found breaking changes: major or minor? Not asked in a dry run.
   * Omit to use the default: minor in 0.x, major from 1.0.0 on.
   */
  chooseBump?: (choice: BreakingChoice & { name: string }) => Promise<BreakingBump>;
  now?: () => Date;
  /** Environment used to find the GitHub token. Defaults to process.env. */
  env?: Readonly<Record<string, string | undefined>>;
  /** HTTP client for the GitHub API. Defaults to the global fetch. */
  fetch?: typeof fetch;
  /** Opens a URL in the browser (used when there is no GitHub token). Defaults to the OS opener. */
  openUrl?: (url: string) => Promise<boolean>;
  /** Monorepo: only commits that touched `cwd` count (used by the workspaces release). */
  /** Continue the release that was interrupted (see `shipeasy undo` to roll it back instead). */
  resume?: boolean;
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
  const style = logger.style ?? PLAIN;
  const did = (message: string): void => {
    if (!dryRun) logger.info(`${style.green('✔')} ${message}`);
  };
  const now = options.now ?? (() => new Date());

  const config: ShipeasyConfig = resolveConfig(
    options.defaults ?? {},
    await loadConfig(resolve(options.configRoot ?? cwd), options.configPath),
    options.config ?? {},
  );

  // Go modules have no version file: the version is the latest git tag, and publishing is pushing the tag.
  const ecosystem = detectEcosystem(cwd, config.ecosystem);
  const isGo = ecosystem === 'go';
  const isNpm = ecosystem === 'npm';
  // Rust, Python and Java: the version lives in their own project file.
  const project: Project | undefined =
    ecosystem === 'npm' || ecosystem === 'go' ? undefined : await readProject(cwd, ecosystem);
  let pkg: PackageInfo = project
    ? { name: project.name, version: project.version, private: project.private, raw: '' }
    : isGo
      ? { name: await readModulePath(cwd), version: '0.0.0', private: false, raw: '' }
      : await readPackage(cwd);
  if (isGo && !config.git.tag) throw new ShipeasyError('Go releases are made by git tag; enable git.tag.');

  const pm = isNpm ? detectPackageManager(cwd, config.packageManager, pkg.raw) : 'npm';
  let doPublish = !isGo && config[ecosystem].publish;
  if (pkg.private && doPublish) {
    logger.warn(`"${pkg.name}" is private; skipping publish.`);
    doPublish = false;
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

  // Publishing comes after the push, so find out now when its tool is missing.
  if (project && doPublish) {
    const { file, args } = project.check;
    await exec
      .read(file, args)
      .catch((error: unknown) =>
        problem(`Cannot publish: ${(error as Error).message}\nInstall the tool or pass --no-publish.`),
      );
  }

  // A release that did not finish must be resumed or undone first (state lives in .git/shipeasy).
  const jPath = inRepo && gitWrites ? await journalPath(exec) : undefined;
  const previous = jPath ? await readJournal(jPath) : undefined;
  let resumeState: Journal | undefined;
  if (options.resume) {
    if (!previous || previous.completed) {
      throw new ShipeasyError('Nothing to resume: there is no unfinished release in this directory.');
    }
    resumeState = previous;
  } else if (previous && !previous.completed) {
    problem(
      `The release of ${previous.name}@${previous.version} did not finish (last step done: ${previous.done.at(-1) ?? 'none'}). Run \`shipeasy --resume\` to continue or \`shipeasy undo\` to roll it back.`,
    );
  }

  const tagPattern = render(config.git.tagName, { name: pkg.name, version: '*' });
  let latestTag: string | undefined;
  let remote = false;
  if (inRepo) {
    if (gitWrites) {
      if (config.git.requireCleanDir && !options.resume && !(await git.isClean(exec))) {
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
  if (resumeState) {
    // Resuming: the release already moved HEAD, the tag and the version file; trust the journal.
    latestTag = resumeState.previousTag;
    pkg = { ...pkg, version: resumeState.previousVersion };
  }
  const commits =
    resumeState || !inRepo
      ? []
      : parseCommits(
          await git.commitsSince(exec, latestTag, options.scoped ? '.' : undefined, options.excludePaths),
        );
  const versionInput = { current: pkg.version, increment: options.increment, preid: config.preid, commits };
  const choice = resumeState || dryRun ? undefined : breakingChoice(versionInput);
  const { version, reason } = resumeState
    ? { version: resumeState.version, reason: 'resuming an unfinished release' }
    : resolveVersion({
        ...versionInput,
        breakingBump: choice && (await options.chooseBump?.({ ...choice, name: pkg.name })),
      });
  const vars = { name: pkg.name, version, latestVersion: pkg.version };
  const tagName = resumeState ? resumeState.tagName : render(config.git.tagName, vars);
  if (!resumeState && config.git.tag && inRepo && (await git.tagExists(exec, tagName))) {
    problem(`Tag ${tagName} already exists.`);
  }

  // Go: major version 2+ must be part of the module path (module example.com/app/v2).
  const goMod = isGo ? await readIfExists(join(cwd, 'go.mod')) : undefined;
  const moduleChange = goMod === undefined ? undefined : setModuleMajor(goMod, version);

  const prereleaseId = parse(version)?.prerelease[0];
  const distTag =
    config.npm.tag ||
    (typeof prereleaseId === 'string' ? prereleaseId : prereleaseId === undefined ? undefined : 'next');

  // Files this release changes (recorded in the journal, so `undo` can restore them).
  const lockText = isNpm ? await readIfExists(join(cwd, 'package-lock.json')) : undefined;
  // Rust, Python, Java: the project files. Go: imports of a new major version.
  // Capacitor / React Native: the app's version name and build number follow the package version.
  // On a resume the planned contents come from the journal: the files may be half written already.
  const native: readonly NativeChange[] = resumeState
    ? (resumeState.native ?? [])
    : project
      ? await withoutIgnored(await project.plan(version), inRepo ? exec : undefined)
      : moduleChange
        ? await planImportPaths(cwd, await git.listFiles(exec, ['*.go', '*go.mod']), moduleChange)
        : isNpm
          ? await planNativeVersions(cwd, config.mobile, version)
          : [];
  const publishCommands: readonly Command[] = !doPublish
    ? []
    : project
      ? project.publish(version, !config.git.commit)
      : [publishCommand(pm, { tag: distTag || undefined, access: config.npm.access })];
  const bumpDone = resumeState?.done.includes('bump') ?? false;
  const plannedFiles = [
    ...(moduleChange ? ['go.mod'] : []),
    ...(isNpm ? ['package.json', ...(lockText === undefined ? [] : ['package-lock.json'])] : []),
    ...native.map((n) => n.file),
    ...(config.changelog.enabled ? [config.changelog.file] : []),
  ];
  const changedFiles = resumeState ? [...resumeState.changedFiles] : plannedFiles;

  // --- plan ---------------------------------------------------------------
  const plan = [
    `${style.bold(pkg.name)}: ${pkg.version} → ${style.bold(style.green(version))} ${style.dim(`(${reason})`)}`,
    config.changelog.enabled && `update ${config.changelog.file}`,
    moduleChange && `go.mod: module ${moduleChange.from} → ${moduleChange.to}`,
    moduleChange && native.length > 0 && `update the imports in ${native.length} Go files`,
    ...(bumpDone ? [] : native.flatMap((n) => (n.summary ? [`update ${n.summary}`] : []))),
    config.git.commit && `git commit "${render(config.git.commitMessage, vars)}"`,
    config.git.tag && `git tag ${tagName}`,
    doPush && 'git push --follow-tags',
    config.github.release &&
      `GitHub release ${render(config.github.releaseName, { name: pkg.name, version })}${ghRepo ? ` (${ghRepo.owner}/${ghRepo.repo})` : ''}${ghToken ? '' : ' via browser'}`,
    isNpm && doPublish && `${pm === 'yarn' ? 'yarn npm' : pm} publish${distTag ? ` --tag ${distTag}` : ''}`,
    ...(project ? publishCommands.map(({ file, args }) => [file, ...args].join(' ')) : []),
    isGo && `Go modules are published by their tag: ${tagName}${doPush ? '' : ' (push it yourself)'}`,
    isGo &&
      doPush &&
      config.go.warmProxy &&
      `ask the Go proxy for ${moduleChange?.to ?? pkg.name}@v${version}`,
  ].filter((line): line is string => typeof line === 'string');
  logger.info(style.bold(resumeState ? 'Resuming the release:' : 'Release plan:'));
  for (const line of plan) logger.info(`  ${style.cyan('•')} ${line}`);
  if (resumeState && resumeState.done.length > 0) {
    logger.info(`  already done: ${resumeState.done.join(', ')}`);
  }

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

  // beforeBump hooks change nothing, so a failure here leaves no journal and nothing to resume.
  if (!resumeState) await runHooks(config.hooks.beforeBump);

  // Rendered once, before the first file is written, and kept in the journal (see `native`).
  let changelog = resumeState?.changelog;
  if (!resumeState && (config.changelog.enabled || config.github.release)) {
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
  }

  const state: Journal = resumeState ?? {
    v: 1,
    name: pkg.name,
    ecosystem,
    previousVersion: pkg.version,
    version,
    tagName,
    previousTag: latestTag,
    distTag: distTag || undefined,
    headBefore: inRepo ? await git.headSha(exec) : undefined,
    changedFiles,
    createdFiles: plannedFiles.filter((f) => !existsSync(join(cwd, f))),
    done: [],
    changelog,
    native,
    commitSha: undefined,
    pushed: false,
    published: false,
    githubRelease: undefined,
    completed: false,
  };
  const done = new Set<Step>(state.done);
  let current: Step | undefined;
  const save = async (): Promise<void> => {
    if (jPath && !dryRun) await writeJournal(jPath, state);
  };
  const step = async (name: Step, run: () => Promise<void>): Promise<void> => {
    if (done.has(name)) return;
    current = name;
    await run();
    done.add(name);
    state.done = STEPS.filter((s) => done.has(s));
    await save();
    current = undefined;
  };
  await save();

  let githubRelease = resumeState?.githubRelease;
  let githubReleaseVia: 'api' | 'browser' | undefined;

  try {
    await step('bump', async () => {
      if (isGo) {
        if (moduleChange) {
          await write('go.mod', moduleChange.text);
          logger.warn(
            `The module path changed to ${moduleChange.to}: other modules that use this one must update the import paths.`,
          );
        }
      } else if (isNpm) {
        await write(
          'package.json',
          setDependencyVersions(setVersion(pkg.raw, version), options.dependencyUpdates ?? {}),
        );
        if (lockText !== undefined) await write('package-lock.json', setLockVersion(lockText, version));
      }
      for (const change of native) await write(change.file, change.text);

      if (changelog !== undefined) {
        if (config.changelog.enabled) {
          const file = config.changelog.file;
          const existing = await readIfExists(join(cwd, file));
          // A resumed bump may find the section written already.
          if (!existing?.includes(changelog)) {
            await write(file, insertSection(existing, changelog, config.changelog.header));
          }
        }
        if (dryRun) logger.info(`\n${changelog}\n`);
      }
      if (changedFiles.length > 0)
        did(`Updated ${changedFiles.length === 1 ? changedFiles[0] : `${changedFiles.length} files`}`);
    });

    await step('afterBump', () => runHooks(config.hooks.afterBump));

    await step('commit', async () => {
      if (config.git.commit && changedFiles.length > 0) {
        await git.add(exec, changedFiles);
        await git.commit(exec, render(config.git.commitMessage, vars));
        state.commitSha = await git.headSha(exec);
        did(`Committed "${render(config.git.commitMessage, vars)}"`);
      }
    });
    await step('tag', async () => {
      if (config.git.tag) {
        await git.tag(exec, tagName, render(config.git.tagAnnotation, vars));
        did(`Tagged ${tagName}`);
      }
    });
    await step('push', async () => {
      if (doPush) {
        await git.push(exec);
        state.pushed = true;
        did('Pushed');
      }
    });

    await step('publish', async () => {
      for (const { file, args } of publishCommands) await exec.write(file, args);
      if (doPublish) {
        state.published = true;
        did(`Published ${pkg.name}@${version}`);
      }
      if (isGo && doPush && config.go.warmProxy) {
        // Best effort: the tag is already public, the proxy would fetch it on the first request anyway.
        try {
          await exec.write('go', ['list', '-m', `${moduleChange?.to ?? pkg.name}@v${version}`]);
        } catch (error) {
          logger.warn(`Could not warm the Go proxy: ${(error as Error).message.split('\n')[0]}`);
        }
      }
    });

    await step('github', async () => {
      if (!config.github.release) return;
      const name = render(config.github.releaseName, vars);
      const previousTag = latestTag ?? render(config.git.tagName, { name: pkg.name, version: pkg.version });
      const body = render(config.github.notes, {
        ...vars,
        changelog: (changelog ?? '').split('\n').slice(1).join('\n').trim(),
        date: isoDate(now()),
        tagName,
        previousTag,
        compareUrl: ghRepo
          ? `https://github.com/${ghRepo.owner}/${ghRepo.repo}/compare/${previousTag}...${tagName}`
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
      state.githubRelease = githubRelease;
    });

    await step('afterRelease', () => runHooks(config.hooks.afterRelease));
  } catch (error) {
    if (jPath && !dryRun) {
      logger.warn(
        `The release stopped at "${current ?? 'start'}". Continue with \`shipeasy --resume\`, or roll it back with \`shipeasy undo\`.`,
      );
    }
    throw error;
  }

  state.completed = true;
  await save();

  logger.step(
    style.bold(
      dryRun ? `Dry run complete: would release ${version}.` : style.green(`Released ${pkg.name}@${version}`),
    ),
  );
  const committed = config.git.commit && changedFiles.length > 0;
  return {
    name: pkg.name,
    previousVersion: pkg.version,
    version,
    tagName,
    dryRun,
    committed,
    tagged: config.git.tag,
    pushed: doPush,
    published: doPublish || (isGo && doPush),
    changelog,
    githubRelease,
    githubReleaseVia,
  };
}

/** Lockfiles of libraries are often git-ignored; `git add` would refuse them. */
async function withoutIgnored(
  changes: readonly NativeChange[],
  exec: Executor | undefined,
): Promise<readonly NativeChange[]> {
  if (!exec) return changes;
  const files = new Set(
    await git.listFiles(
      exec,
      changes.map((c) => c.file),
    ),
  );
  return changes.filter((c) => files.has(c.file));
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
