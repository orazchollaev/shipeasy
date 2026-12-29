import { existsSync } from 'node:fs';
import { mkdir, readFile, rm, writeFile } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import type { NativeChange } from '../package/native.ts';
import type { Ecosystem } from '../package/project.ts';
import type { Executor } from '../system/exec.ts';
import * as git from './git.ts';

/** Steps of a release, in the order they run. */
export const STEPS = [
  'bump',
  'afterBump',
  'commit',
  'tag',
  'push',
  'publish',
  'github',
  'afterRelease',
] as const;
export type Step = (typeof STEPS)[number];

/**
 * What a release did so far. Kept in `.git/shipeasy/` (never tracked), so an interrupted release
 * can be resumed or rolled back, and the last finished release can be undone.
 */
export interface Journal {
  readonly v: 1;
  readonly name: string;
  readonly ecosystem: Ecosystem;
  readonly previousVersion: string;
  readonly version: string;
  readonly tagName: string;
  readonly previousTag: string | undefined;
  readonly distTag: string | undefined;
  /** HEAD before the release started; undefined in a repository without commits. */
  readonly headBefore: string | undefined;
  /** Files the release changes, relative to the package directory. */
  readonly changedFiles: readonly string[];
  /** Subset of `changedFiles` that did not exist before the release. */
  readonly createdFiles: readonly string[];
  /** Steps that finished. */
  done: Step[];
  /** The changelog section, rendered before any file is written so a resume writes the same text. */
  changelog: string | undefined;
  /** New content of the version files (Cargo.toml, build.gradle, ...), for the same reason. */
  readonly native?: readonly NativeChange[];
  commitSha: string | undefined;
  /** The branch and tag were really pushed (a finished `push` step may also mean "nothing to push"). */
  pushed: boolean;
  /** The package was really published to a registry (npm, crates.io, ...). */
  published: boolean;
  githubRelease: string | undefined;
  /** True once every step finished. */
  completed: boolean;
}

/** One journal file per package directory, so monorepo packages do not overwrite each other. */
export async function journalPath(exec: Executor): Promise<string> {
  const prefix = (await git.repoPrefix(exec)).replace(/[\\/]+$/, '');
  const key = prefix === '' ? 'root' : prefix.replace(/[\\/]/g, '__');
  return join(await git.gitDir(exec), 'shipeasy', `${key}.json`);
}

export async function readJournal(path: string): Promise<Journal | undefined> {
  if (!existsSync(path)) return undefined;
  try {
    const data = JSON.parse(await readFile(path, 'utf8')) as Journal;
    return data.v === 1 ? data : undefined;
  } catch {
    return undefined; // unreadable: treat as no record
  }
}

export async function writeJournal(path: string, journal: Journal): Promise<void> {
  await mkdir(dirname(path), { recursive: true });
  await writeFile(path, JSON.stringify(journal, null, 2) + '\n');
}

export const removeJournal = (path: string): Promise<void> => rm(path, { force: true });
