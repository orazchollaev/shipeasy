import { readFileSync } from 'node:fs';
import { createInterface } from 'node:readline/promises';
import { parseArgs } from 'node:util';
import type { ConfigInput } from '../config/config.ts';
import { ShipeasyError } from '../core/errors.ts';
import type { BreakingBump } from '../core/version.ts';
import { createLogger, type Logger } from '../system/logger.ts';
import { PLAIN, type Style } from '../system/style.ts';
import { init } from '../commands/init.ts';
import { release, type ReleaseOptions } from '../commands/release.ts';
import { undo } from '../commands/undo.ts';
import { releaseWorkspaces } from '../commands/release-workspaces.ts';

const TAGLINE = 'release automation for npm, Go, Rust, Python and Java';

const HELP = `Usage
  shipeasy [increment] [options]
  shipeasy init [--force]     Create .shipeasy.json for this project
  shipeasy --resume           Continue the release that was interrupted
  shipeasy undo [--deprecate] Roll back the last release (tag, commit; deprecate on npm)

  increment   major | minor | patch | premajor | preminor | prepatch | prerelease
              | an explicit version (1.2.3) | auto (default: from conventional commits)
              auto asks "major or minor?" when a commit has a breaking change (feat!:);
              with --yes it takes minor in 0.x and major from 1.0.0 on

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

function help(style: Style): string {
  if (!style.enabled) return `shipeasy - ${TAGLINE}\n\n${HELP}`;
  const body = HELP.replace(/^\w+$/gm, (title) => style.bold(title)).replace(
    /(?<=[\s[(])--?[a-z][\w-]*/g,
    (flag) => style.cyan(flag),
  );
  return `${style.badge('⚑ shipeasy')} ${TAGLINE}\n\n${body}`;
}

/** Asks on the terminal. Ctrl+C or a closed input aborts; nothing has been changed at that point. */
async function ask(question: string): Promise<string> {
  if (!process.stdin.isTTY) {
    throw new ShipeasyError('Not an interactive terminal; pass --yes to release without confirmation.');
  }
  const rl = createInterface({ input: process.stdin, output: process.stdout });
  const closed = new AbortController();
  rl.once('close', () => closed.abort());
  try {
    return (await rl.question(question, { signal: closed.signal })).trim();
  } catch (error) {
    if (!closed.signal.aborted) throw error;
    process.stdout.write('\n');
    throw new ShipeasyError('Aborted.', 130);
  } finally {
    rl.close();
  }
}

const askYesNo =
  (style: Style) =>
  async (question: string): Promise<boolean> =>
    /^y(es)?$/i.test(await ask(`${style.cyan('?')} ${style.bold(question)} ${style.dim('(y/N)')} `));

type ChooseBump = NonNullable<ReleaseOptions['chooseBump']>;

/** Reads the answer to "major or minor?"; undefined when it is neither. */
export function parseBumpAnswer(answer: string, recommended: BreakingBump): BreakingBump | undefined {
  const text = answer.trim().toLowerCase();
  if (text === '') return recommended;
  if (text === '1' || text === 'minor') return 'minor';
  if (text === '2' || text === 'major') return 'major';
  return undefined;
}

const askBump =
  (logger: Logger, style: Style): ChooseBump =>
  async ({ name, current, commits, recommended, versions }) => {
    logger.info(
      style.bold(
        style.yellow(`${name} has ${commits.length} breaking change${commits.length === 1 ? '' : 's'}:`),
      ),
    );
    for (const c of commits) {
      logger.info(`  ${style.cyan('•')} ${c.scope ? `${style.bold(`${c.scope}:`)} ` : ''}${c.description}`);
    }
    logger.info('');
    for (const [i, bump] of (['minor', 'major'] as const).entries()) {
      logger.info(
        `  ${style.cyan(`${i + 1})`)} ${bump}  ${current} → ${style.bold(style.green(versions[bump]))}${bump === recommended ? style.dim('  (recommended)') : ''}`,
      );
    }
    const question = `${style.cyan('?')} ${style.bold('Release as minor or major?')} ${style.dim(`(1/2, Enter = ${recommended})`)} `;
    for (;;) {
      const bump = parseBumpAnswer(await ask(question), recommended);
      if (bump) return bump;
      logger.warn('Please answer 1 (minor) or 2 (major).');
    }
  };

export interface CliIo {
  logger?: Logger;
  confirm?: (question: string) => Promise<boolean>;
  chooseBump?: ChooseBump;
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
      logger.info(help(logger.style ?? PLAIN));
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
    const style = logger.style ?? PLAIN;
    if (style.enabled) logger.info(`${style.badge('⚑ shipeasy')} ${style.dim(`v${ownVersion()}`)}\n`);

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
        ...(!skip && { confirm: io.confirm ?? askYesNo(style) }),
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
      ...(!skipConfirm && {
        confirm: io.confirm ?? askYesNo(style),
        chooseBump: io.chooseBump ?? askBump(logger, style),
      }),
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
