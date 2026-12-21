import type { ReleaseType } from './semver.ts';

/** A commit as read from `git log`. */
export interface RawCommit {
  readonly hash: string;
  readonly subject: string;
  readonly body: string;
}

export interface Commit {
  readonly hash: string;
  /** Conventional-commit type, or null when the subject is not conventional. */
  readonly type: string | null;
  readonly scope: string | null;
  readonly description: string;
  readonly breaking: boolean;
}

const HEADER_RE = /^(\w+)(?:\(([^)]*)\))?(!)?:\s+(.+)$/;
const BREAKING_RE = /^BREAKING[ -]CHANGE:/m;

export function parseCommit(raw: RawCommit): Commit {
  const m = HEADER_RE.exec(raw.subject.trim());
  const breakingFooter = BREAKING_RE.test(raw.body);
  if (!m) {
    return {
      hash: raw.hash,
      type: null,
      scope: null,
      description: raw.subject.trim(),
      breaking: breakingFooter,
    };
  }
  const [, type, scope, bang, description] = m;
  return {
    hash: raw.hash,
    type: (type ?? '').toLowerCase(),
    scope: scope ? scope : null,
    description: description ?? '',
    breaking: bang === '!' || breakingFooter,
  };
}

export const parseCommits = (raw: readonly RawCommit[]): Commit[] => raw.map(parseCommit);

/** The bump implied by the commits: breaking → major, feat → minor, anything else → patch. */
export function recommendBump(
  commits: readonly Commit[],
): Extract<ReleaseType, 'major' | 'minor' | 'patch'> | undefined {
  if (commits.length === 0) return undefined;
  if (commits.some((c) => c.breaking)) return 'major';
  if (commits.some((c) => c.type === 'feat')) return 'minor';
  return 'patch';
}
