import { recommendBump, type Commit } from './conventional.ts';
import { ShipeasyError } from './errors.ts';
import { gt, increment, isReleaseType, parse } from './semver.ts';

export interface ResolveInput {
  current: string;
  /** Explicit version, a release type, `auto`, or undefined (= auto). */
  increment: string | undefined;
  preid: string;
  commits: readonly Commit[];
}

export interface ResolvedVersion {
  version: string;
  /** Human-readable explanation, shown in the release plan. */
  reason: string;
}

export function resolveVersion(input: ResolveInput): ResolvedVersion {
  const { current, increment: inc, preid, commits } = input;

  if (inc !== undefined && inc !== 'auto') {
    if (isReleaseType(inc)) {
      return { version: increment(current, inc, preid), reason: `${inc} bump` };
    }
    const explicit = parse(inc);
    if (!explicit) {
      throw new ShipeasyError(
        `"${inc}" is neither a semver version nor one of: major, minor, patch, premajor, preminor, prepatch, prerelease, auto.`,
      );
    }
    const version = inc.replace(/^v/, '');
    if (!gt(version, current)) {
      throw new ShipeasyError(`Version ${version} must be greater than the current version ${current}.`);
    }
    return { version, reason: 'explicit version' };
  }

  if (commits.length === 0) {
    throw new ShipeasyError(
      'Nothing to release: no commits since the last release. Pass an explicit increment to force one.',
    );
  }
  // Java: 1.2.0-SNAPSHOT is the work towards 1.2.0, not a prerelease to continue.
  const [preId] = parse(current)?.prerelease ?? [];
  if (preId !== undefined && preId !== 'SNAPSHOT') {
    return { version: increment(current, 'prerelease', preid), reason: 'continuing prerelease' };
  }
  const bump = recommendBump(commits) ?? 'patch';
  return {
    version: increment(current, bump),
    reason: `${bump} bump from ${commits.length} commit${commits.length === 1 ? '' : 's'}`,
  };
}
