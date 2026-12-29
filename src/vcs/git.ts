import type { RawCommit } from '../core/conventional.ts';
import type { Executor } from '../system/exec.ts';

const git = (exec: Executor, ...args: string[]): Promise<string> => exec.read('git', args);

export async function isGitRepo(exec: Executor): Promise<boolean> {
  try {
    return (await git(exec, 'rev-parse', '--is-inside-work-tree')).trim() === 'true';
  } catch {
    return false;
  }
}

export async function isClean(exec: Executor): Promise<boolean> {
  return (await git(exec, 'status', '--porcelain')).trim() === '';
}

export async function currentBranch(exec: Executor): Promise<string> {
  return (await git(exec, 'symbolic-ref', '--short', 'HEAD')).trim();
}

export async function hasRemote(exec: Executor): Promise<boolean> {
  return (await git(exec, 'remote')).trim() !== '';
}

/** URL of "origin" (or the first remote), if any. */
export async function remoteUrl(exec: Executor): Promise<string | undefined> {
  const remotes = (await git(exec, 'remote')).split(/\s+/).filter(Boolean);
  const name = remotes.includes('origin') ? 'origin' : remotes[0];
  if (!name) return undefined;
  return (await git(exec, 'remote', 'get-url', name)).trim() || undefined;
}

export async function tagExists(exec: Executor, name: string): Promise<boolean> {
  return (await git(exec, 'tag', '--list', name)).trim() === name;
}

/** Most recent tag reachable from HEAD that matches the glob, or undefined. */
export async function latestTag(exec: Executor, pattern: string): Promise<string | undefined> {
  try {
    const tag = (await git(exec, 'describe', '--tags', '--abbrev=0', '--match', pattern)).trim();
    return tag || undefined;
  } catch {
    return undefined; // no tags yet
  }
}

const FIELD = '\u001f';
const RECORD = '\u001e';

/**
 * Commits in `since..HEAD` (or the whole history when `since` is undefined), newest first.
 * With `path`, only commits that touched that path (relative to the executor's cwd).
 */
export async function commitsSince(
  exec: Executor,
  since: string | undefined,
  path?: string,
  exclude: readonly string[] = [],
): Promise<RawCommit[]> {
  const range = [
    ...(since ? [`${since}..HEAD`] : []),
    ...(path ? ['--', path, ...exclude.map((e) => `:(exclude)${e}`)] : []),
  ];
  let out: string;
  try {
    out = await git(exec, 'log', '--format=%H%x1f%s%x1f%b%x1e', ...range);
  } catch {
    return []; // repository without commits
  }
  return out
    .split(RECORD)
    .map((chunk) => chunk.trim())
    .filter(Boolean)
    .map((chunk) => {
      const [hash = '', subject = '', ...body] = chunk.split(FIELD);
      return { hash, subject, body: body.join(FIELD).trim() };
    });
}

/** Stages files, in batches: a long list would not fit in one command line on Windows. */
export async function add(exec: Executor, files: readonly string[]): Promise<void> {
  for (let i = 0; i < files.length; i += 200) {
    await exec.write('git', ['add', '--', ...files.slice(i, i + 200)]);
  }
}

/** Tracked and new files matching the pathspecs, relative to the working directory; ignored ones are left out. */
export async function listFiles(exec: Executor, patterns: readonly string[]): Promise<string[]> {
  const out = await exec.read('git', [
    'ls-files',
    '-z',
    '--cached',
    '--others',
    '--exclude-standard',
    '--',
    ...patterns,
  ]);
  return out.split('\0').filter(Boolean);
}

export const commit = (exec: Executor, message: string): Promise<string> =>
  exec.write('git', ['commit', '-m', message]);

export const tag = (exec: Executor, name: string, annotation: string): Promise<string> =>
  exec.write('git', ['tag', '-a', name, '-m', annotation]);

async function hasUpstream(exec: Executor): Promise<boolean> {
  try {
    await git(exec, 'rev-parse', '--abbrev-ref', '--symbolic-full-name', '@{u}');
    return true;
  } catch {
    return false;
  }
}

/** Pushes the branch and its tags; sets the upstream on the first push (prefers "origin"). */
export async function push(exec: Executor): Promise<string> {
  if (await hasUpstream(exec)) return exec.write('git', ['push', '--follow-tags']);
  const remotes = (await git(exec, 'remote')).split(/\s+/).filter(Boolean);
  const remote = remotes.includes('origin') ? 'origin' : remotes[0];
  if (!remote) return '';
  const branch = await currentBranch(exec);
  return exec.write('git', ['push', '--follow-tags', '--set-upstream', remote, branch]);
}

/** Commit HEAD points to, or undefined in a repository without commits. */
export async function headSha(exec: Executor): Promise<string | undefined> {
  try {
    return (await git(exec, 'rev-parse', 'HEAD')).trim() || undefined;
  } catch {
    return undefined;
  }
}

/** Absolute path of the .git directory. */
export async function gitDir(exec: Executor): Promise<string> {
  return (await git(exec, 'rev-parse', '--absolute-git-dir')).trim();
}

/** Path of the working directory relative to the repository root, with a trailing slash ("" at the root). */
export async function repoPrefix(exec: Executor): Promise<string> {
  return (await git(exec, 'rev-parse', '--show-prefix')).trim();
}

/** "origin", else the first remote. */
export async function defaultRemote(exec: Executor): Promise<string | undefined> {
  const remotes = (await git(exec, 'remote')).split(/\s+/).filter(Boolean);
  return remotes.includes('origin') ? 'origin' : remotes[0];
}

export const deleteTag = (exec: Executor, name: string): Promise<string> =>
  exec.write('git', ['tag', '-d', name]);

export const deleteRemoteTag = (exec: Executor, remote: string, name: string): Promise<string> =>
  exec.write('git', ['push', remote, '--delete', name]);

export const resetHard = (exec: Executor, sha: string): Promise<string> =>
  exec.write('git', ['reset', '--hard', sha]);

export const revertCommit = (exec: Executor, sha: string): Promise<string> =>
  exec.write('git', ['revert', '--no-edit', sha]);

export const restoreFiles = (exec: Executor, files: readonly string[]): Promise<string> =>
  exec.write('git', ['checkout', 'HEAD', '--', ...files]);

export const unstage = (exec: Executor, files: readonly string[]): Promise<string> =>
  exec.write('git', ['reset', '-q', '--', ...files]);

/** Plain `git push` of the current branch (used after a revert). */
export const pushBranch = (exec: Executor): Promise<string> => exec.write('git', ['push']);
