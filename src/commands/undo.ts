import { existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { ShipeasyError } from '../core/errors.ts';
import { createExecutor, type Executor } from '../system/exec.ts';
import { createLogger, type Logger } from '../system/logger.ts';
import { PLAIN } from '../system/style.ts';
import * as git from '../vcs/git.ts';
import { journalPath, readJournal, removeJournal } from '../vcs/journal.ts';

export interface UndoOptions {
  cwd?: string;
  dryRun?: boolean;
  logger?: Logger;
  executor?: Executor;
  /** Asked once, before anything is undone. Omit to proceed without asking. */
  confirm?: (question: string) => Promise<boolean>;
  /** A version that is already on npm cannot be removed: mark it deprecated (true = default message). */
  deprecate?: boolean | string;
}

export interface UndoResult {
  name: string;
  version: string;
  tagName: string;
  dryRun: boolean;
  /** What was (or, in a dry run, would be) done. */
  actions: string[];
  /** Things shipeasy cannot undo for you. */
  notes: string[];
}

/** Registries where a published version cannot be taken back by shipeasy. */
const PUBLISHED_NOTES: Readonly<
  Record<'rust' | 'python' | 'java', (name: string, version: string) => string>
> = {
  rust: (name, version) =>
    `crates.io keeps published versions. To stop new projects from using it: cargo yank ${name}@${version}`,
  python: (name, version) =>
    `PyPI does not accept ${version} again. Yank it on https://pypi.org/manage/project/${name}/releases/`,
  java: (name, version) =>
    `${name} ${version} stays in the repository it was published to; remove it there if that is allowed.`,
};

interface Action {
  readonly text: string;
  readonly run: () => Promise<void>;
}

/**
 * Rolls back the last release of this directory: an unfinished one (interrupted, see `--resume`)
 * or the last finished one. Tags are deleted, an unpushed release commit is dropped, a pushed one is
 * reverted with a new commit (history is never rewritten on the remote).
 */
export async function undo(options: UndoOptions = {}): Promise<UndoResult> {
  const cwd = resolve(options.cwd ?? process.cwd());
  const dryRun = options.dryRun ?? false;
  const logger = options.logger ?? createLogger();
  const style = logger.style ?? PLAIN;
  const exec = options.executor ?? createExecutor({ cwd, dryRun, logger });

  if (!(await git.isGitRepo(exec))) throw new ShipeasyError('Not a git repository.');
  const path = await journalPath(exec);
  const journal = await readJournal(path);
  if (!journal) throw new ShipeasyError('Nothing to undo: no release has been recorded in this directory.');

  const { name, version, tagName } = journal;
  const done = new Set(journal.done);
  const pushed = journal.pushed;
  const actions: Action[] = [];
  const notes: string[] = [];

  const remote = await git.defaultRemote(exec);
  const localTag = await git.tagExists(exec, tagName);

  // Newest effects first.
  if (done.has('github') && journal.githubRelease) {
    notes.push(`Delete the GitHub release yourself: ${journal.githubRelease}`);
  }
  if (journal.published || (journal.ecosystem === 'go' && pushed)) {
    if (journal.ecosystem === 'go') {
      notes.push(
        'The Go module proxy keeps versions it has served. To warn users, release a newer version with a `retract` directive in go.mod.',
      );
    } else if (journal.ecosystem !== 'npm') {
      notes.push(PUBLISHED_NOTES[journal.ecosystem](name, version));
    } else if (options.deprecate) {
      const message =
        typeof options.deprecate === 'string'
          ? options.deprecate
          : `${version} was released by mistake, please use another version`;
      actions.push({
        text: `npm deprecate ${name}@${version}`,
        run: async () => void (await exec.write('npm', ['deprecate', `${name}@${version}`, message])),
      });
    } else {
      notes.push(
        `${name}@${version} is already on npm and cannot be unpublished after 72 hours. Run \`shipeasy undo --deprecate\` to mark it deprecated.`,
      );
    }
  }
  if (pushed && remote) {
    actions.push({
      text: `delete tag ${tagName} on ${remote}`,
      run: async () => void (await git.deleteRemoteTag(exec, remote, tagName)),
    });
  }
  if (localTag) {
    actions.push({
      text: `delete tag ${tagName}`,
      run: async () => void (await git.deleteTag(exec, tagName)),
    });
  }

  if (journal.commitSha) {
    const sha = journal.commitSha;
    if (pushed) {
      actions.push({
        text: `revert the release commit ${sha.slice(0, 7)} and push the revert`,
        run: async () => {
          await git.revertCommit(exec, sha);
          await git.pushBranch(exec);
        },
      });
    } else if (journal.headBefore) {
      const before = journal.headBefore;
      actions.push({
        text: `drop the release commit ${sha.slice(0, 7)} (reset to ${before.slice(0, 7)})`,
        run: async () => void (await git.resetHard(exec, before)),
      });
    } else {
      notes.push('The release commit is the first commit of the repository; remove it yourself.');
    }
    if (!dryRun) {
      if (!(await git.isClean(exec))) {
        throw new ShipeasyError(
          'Working directory is not clean. Commit or stash your changes before undoing.',
        );
      }
      if (!pushed && (await git.headSha(exec)) !== sha) {
        throw new ShipeasyError(
          `HEAD is not the release commit (${sha.slice(0, 7)}): other commits were made since. Undo them first or revert by hand.`,
        );
      }
    }
  } else if (journal.changedFiles.length > 0) {
    // Interrupted before the commit: put the files back.
    const created = journal.createdFiles;
    const tracked = journal.changedFiles.filter((f) => !created.includes(f));
    if (tracked.length > 0) {
      actions.push({
        text: `restore ${tracked.join(', ')}`,
        run: async () => void (await git.restoreFiles(exec, tracked)),
      });
    }
    const existing = created.filter((f) => existsSync(join(cwd, f)));
    if (existing.length > 0) {
      actions.push({
        text: `remove ${existing.join(', ')}`,
        run: async () => {
          await git.unstage(exec, existing);
          for (const file of existing) await rm(join(cwd, file), { force: true });
        },
      });
    }
  }

  logger.info(
    `${style.bold(`Undo ${name}@${version}`)} ${style.dim(`(${done.size === 0 ? 'nothing was done yet' : `done: ${[...done].join(', ')}`})`)}:`,
  );
  for (const action of actions) logger.info(`  ${style.cyan('•')} ${action.text}`);
  for (const note of notes) logger.warn(note);

  if (!dryRun && actions.length > 0 && options.confirm && !(await options.confirm('Undo this release?'))) {
    throw new ShipeasyError('Undo aborted.', 130);
  }

  for (const action of actions) {
    if (dryRun) logger.dry(action.text);
    else {
      await action.run();
      logger.info(`${style.green('✔')} ${action.text}`);
    }
  }
  if (!dryRun) await removeJournal(path);

  logger.step(
    dryRun
      ? `Dry run complete: would undo ${name}@${version}.`
      : style.bold(style.green(`Undid ${name}@${version}`)),
  );
  return { name, version, tagName, dryRun, actions: actions.map((a) => a.text), notes };
}
