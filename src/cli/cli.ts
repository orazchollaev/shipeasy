import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import type { ConfigInput } from '../config/config.ts';
import { ShipeasyError } from '../core/errors.ts';
import { createLogger, type Logger } from '../system/logger.ts';
import { init } from '../commands/init.ts';
import { release } from '../commands/release.ts';
import { undo } from '../commands/undo.ts';
import { releaseWorkspaces } from '../commands/release-workspaces.ts';

const HELP = `shipeasy - release automation for npm, Go, Rust, Python and Java

Usage
  shipeasy [increment] [options]
  shipeasy init [--force]     Create .shipeasy.json for this project
  shipeasy --resume           Continue the release that was interrupted
  shipeasy undo [--deprecate] Roll back the last release (tag, commit; deprecate on npm)

  increment   major | minor | patch | premajor | preminor | prepatch | prerelease
              | an explicit version (1.2.3) | auto (default: from conventional commits)

Options
  -d, --dry-run        Show what would happen without changing anything
  -y, --yes, --ci      Do not ask for confirmation
      --preid <id>     Prerelease identifier (default: beta)
      --tag <tag>      npm dist-tag to publish under
  -c, --config <file>  Config file (default: .shipeasy.json or package.json "shipeasy")
      -w, --workspaces     Monorepo: release every changed workspace package on its own
      --filter <name>  (--workspaces) only this package; repeat for several
      --resume         Continue an interrupted release from the step it stopped at
      --deprecate      (undo) also npm deprecate a version that is already published
      --no-git         Skip git commit, tag and push
      --no-push        Skip git push
      --no-publish     Do not publish to a registry (npm, crates.io, PyPI, Maven)
      --no-npm         Skip npm publish
      --no-changelog   Do not update the changelog
      --github-release Create a GitHub release (--no-github-release to skip)
      --verbose        Print every command that is run
  -v, --version        Print the shipeasy version
      --force          (init) overwrite an existing .shipeasy.json
  -h, --help           Show this help
`;

function ownVersion(): string {
  const url = new URL('../../package.json', import.meta.url);
  return (JSON.parse(readFileSync(url, 'utf8')) as { version: string }).version;
}

async function askYesNo(question: string): Promise<boolean> {
  if (!process.stdin.isTTY) {
    throw new ShipeasyError('Not an interactive terminal; pass --yes to release without confirmation.');
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  try {
    return /^y(es)?$/i.test((await rl.question(`${question} (y/N) `)).trim());
  } finally {
    rl.close();
  }
}

export interface CliIo {
  logger?: Logger;
  confirm?: (question: string) => Promise<boolean>;
  cwd?: string;
}

/** Runs the CLI and returns the process exit code. */
export async function run(argv: readonly string[], io: CliIo = {}): Promise<number> {
  let logger = io.logger ?? createLogger();
  try {
    const { values, positionals } = parseArgs({
      args: [...argv],
      allowPositionals: true,
      allowNegative: true,
      options: {
        help: { type: 'boolean', short: 'h' },
        version: { type: 'boolean', short: 'v' },
        'dry-run': { type: 'boolean', short: 'd' },
        yes: { type: 'boolean', short: 'y' },
        ci: { type: 'boolean' },
        preid: { type: 'string' },
        tag: { type: 'string' },
        config: { type: 'string', short: 'c' },
        git: { type: 'boolean' },
        push: { type: 'boolean' },
        npm: { type: 'boolean' },
        publish: { type: 'boolean' },
        changelog: { type: 'boolean' },
        'github-release': { type: 'boolean' },
        workspaces: { type: 'boolean', short: 'w' },
        filter: { type: 'string', multiple: true },
        resume: { type: 'boolean' },
        deprecate: { type: 'boolean' },
        verbose: { type: 'boolean' },
        force: { type: 'boolean', short: 'f' },
      },
    });

    if (values.help) {
      logger.info(HELP);
      return 0;
    }
    if (values.version) {
      logger.info(ownVersion());
      return 0;
    }
    if (positionals.length > 1) {
      throw new ShipeasyError(`Expected at most one increment, got: ${positionals.join(' ')}`);
    }
    if (values.verbose && !io.logger) logger = createLogger({ verbose: true });

    if (positionals[0] === 'init') {
      if (positionals.length > 1) throw new ShipeasyError('`init` takes no arguments.');
      await init({ cwd: io.cwd ?? process.cwd(), logger, ...(values.force && { force: true }) });
      return 0;
    }

    if (positionals[0] === 'undo') {
      if (positionals.length > 1) throw new ShipeasyError('`undo` takes no arguments.');
      const skip = values['dry-run'] === true || values.yes === true || values.ci === true;
      await undo({
        cwd: io.cwd ?? process.cwd(),
        logger,
        ...(values['dry-run'] && { dryRun: true }),
        ...(values.deprecate && { deprecate: true }),
        ...(!skip && { confirm: io.confirm ?? askYesNo }),
      });
      return 0;
    }
    if (values.resume && values.workspaces) {
      throw new ShipeasyError(
        '--resume works on one package: run it inside the package directory, without --workspaces.',
      );
    }

    const overrides: ConfigInput = {
      ...(values.preid !== undefined && { preid: values.preid }),
      git: {
        ...(values.git === false && { commit: false, tag: false, push: false }),
        ...(values.push === false && { push: false }),
      },
      npm: {
        ...((values.npm === false || values.publish === false) && { publish: false }),
        ...(values.tag !== undefined && { tag: values.tag }),
      },
      ...(values.publish === false && {
        rust: { publish: false },
        python: { publish: false },
        java: { publish: false },
      }),
      ...(values.changelog === false && { changelog: { enabled: false } }),
      ...(values['github-release'] !== undefined && { github: { release: values['github-release'] } }),
    };
    const dryRun = values['dry-run'] ?? false;
    const skipConfirm = dryRun || values.yes === true || values.ci === true;

    if (values.filter?.length && !values.workspaces) {
      throw new ShipeasyError('--filter only works together with --workspaces.');
    }
    const run = values.workspaces ? releaseWorkspaces : release;
    await run({
      cwd: io.cwd ?? process.cwd(),
      ...(values.filter?.length && { filter: values.filter }),
      dryRun,
      logger,
      config: overrides,
      ...(positionals[0] !== undefined && { increment: positionals[0] }),
      ...(values.config !== undefined && { configPath: values.config }),
      ...(values.resume && { resume: true }),
      ...(!skipConfirm && { confirm: io.confirm ?? askYesNo }),
    });
    return 0;
  } catch (error) {
    if (error instanceof ShipeasyError) {
      logger.error(error.message);
      return error.exitCode;
    }
    logger.error(error instanceof Error ? (error.stack ?? error.message) : String(error));
    return 1;
  }
}
