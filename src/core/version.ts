import { recommendBump, type Commit } from './conventional.ts';
import { ShipeasyError } from './errors.ts';
import { gt, increment, isReleaseType, parse } from './semver.ts';

export interface ResolveInput {
  current: string;
  /** Explicit version, a release type, `auto`, or undefined (= auto). */
  increment: string | undefined;
  preid: string;
  commits: readonly Commit[];
  /** What a breaking change means under `auto`. Default: minor in 0.x, major from 1.0.0 on. */
  breakingBump?: BreakingBump | undefined;
}

export type BreakingBump = 'major' | 'minor';

/** The two ways to release breaking changes, for the user to choose from. */
export interface BreakingChoice {
  current: string;
  recommended: BreakingBump;
  /** The version each choice leads to. */
  versions: Readonly<Record<BreakingBump, string>>;
  /** The commits with breaking changes. */
  commits: readonly Commit[];
}

export interface ResolvedVersion {
  version: string;
  /** Human-readable explanation, shown in the release plan. */
  reason: string;
}

// Java: 1.2.0-SNAPSHOT is the work towards 1.2.0, not a prerelease to continue.
function continuesPrerelease(current: string): boolean {
  const [id] = parse(current)?.prerelease ?? [];
  return id !== undefined && id !== 'SNAPSHOT';
}

/** semver leaves 0.x free to break; the convention is that a breaking change bumps the minor there. */
const defaultBreakingBump = (current: string): BreakingBump =>
  parse(current)?.major === 0 ? 'minor' : 'major';

/** The choice to offer before an `auto` release, or undefined when there is nothing to choose. */
export function breakingChoice(
  input: Pick<ResolveInput, 'current' | 'increment' | 'commits'>,
): BreakingChoice | undefined {
  const { current, increment: inc } = input;
  if ((inc !== undefined && inc !== 'auto') || continuesPrerelease(current)) return undefined;
  const commits = input.commits.filter((c) => c.breaking);
  if (commits.length === 0) return undefined;
  const versions = { major: increment(current, 'major'), minor: increment(current, 'minor') };
  if (versions.major === versions.minor) return undefined;
  return { current, recommended: defaultBreakingBump(current), versions, commits };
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
  if (continuesPrerelease(current)) {
    return { version: increment(current, 'prerelease', preid), reason: 'continuing prerelease' };
  }
  const recommended = recommendBump(commits) ?? 'patch';
  const breaking = recommended === 'major';
  const bump = breaking ? (input.breakingBump ?? defaultBreakingBump(current)) : recommended;
  return {
    version: increment(current, bump),
    reason: `${bump} bump from ${commits.length} commit${commits.length === 1 ? '' : 's'}${breaking ? ', with breaking changes' : ''}`,
  };
}
