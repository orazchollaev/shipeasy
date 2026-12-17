import { ShipeasyError } from './errors.ts';

export const RELEASE_TYPES = [
  'major',
  'minor',
  'patch',
  'premajor',
  'preminor',
  'prepatch',
  'prerelease',
] as const;

export type ReleaseType = (typeof RELEASE_TYPES)[number];

export function isReleaseType(value: string): value is ReleaseType {
  return (RELEASE_TYPES as readonly string[]).includes(value);
}

export interface SemVer {
  readonly major: number;
  readonly minor: number;
  readonly patch: number;
  readonly prerelease: readonly (string | number)[];
}

const NUM = '0|[1-9]\\d*';
const PRE_ID = `(?:${NUM}|\\d*[a-zA-Z-][0-9a-zA-Z-]*)`;
const SEMVER_RE = new RegExp(
  `^v?(${NUM})\\.(${NUM})\\.(${NUM})(?:-(${PRE_ID}(?:\\.${PRE_ID})*))?(?:\\+[0-9a-zA-Z-]+(?:\\.[0-9a-zA-Z-]+)*)?$`,
);

/** Parses a semver string (leading "v" and build metadata are tolerated). */
export function parse(version: string): SemVer | null {
  const m = SEMVER_RE.exec(version.trim());
  if (!m) return null;
  const [, major, minor, patch, pre] = m;
  return {
    major: Number(major),
    minor: Number(minor),
    patch: Number(patch),
    prerelease: pre ? pre.split('.').map((id) => (/^\d+$/.test(id) ? Number(id) : id)) : [],
  };
}

export const isValid = (version: string): boolean => parse(version) !== null;

export function format(v: SemVer): string {
  const base = `${v.major}.${v.minor}.${v.patch}`;
  return v.prerelease.length > 0 ? `${base}-${v.prerelease.join('.')}` : base;
}

function parseOrThrow(version: string): SemVer {
  const parsed = parse(version);
  if (!parsed) throw new ShipeasyError(`Invalid semver version: "${version}"`);
  return parsed;
}

function compareIdentifiers(a: string | number, b: string | number): number {
  if (typeof a === 'number' && typeof b === 'number') return Math.sign(a - b);
  if (typeof a === 'number') return -1; // numeric ids sort before alphanumeric ones
  if (typeof b === 'number') return 1;
  return a < b ? -1 : a > b ? 1 : 0;
}

/** Returns -1, 0 or 1 following semver precedence rules. */
export function compare(a: string, b: string): -1 | 0 | 1 {
  const x = parseOrThrow(a);
  const y = parseOrThrow(b);
  for (const key of ['major', 'minor', 'patch'] as const) {
    if (x[key] !== y[key]) return x[key] < y[key] ? -1 : 1;
  }
  if (x.prerelease.length === 0 && y.prerelease.length === 0) return 0;
  if (x.prerelease.length === 0) return 1;
  if (y.prerelease.length === 0) return -1;
  const len = Math.max(x.prerelease.length, y.prerelease.length);
  for (let i = 0; i < len; i++) {
    const l = x.prerelease[i];
    const r = y.prerelease[i];
    if (l === undefined) return -1;
    if (r === undefined) return 1;
    const c = compareIdentifiers(l, r);
    if (c !== 0) return c < 0 ? -1 : 1;
  }
  return 0;
}

export const gt = (a: string, b: string): boolean => compare(a, b) === 1;

function startPrerelease(preid: string | undefined): (string | number)[] {
  return preid ? [preid, 0] : [0];
}

function bumpPrerelease(pre: readonly (string | number)[], preid: string | undefined) {
  if (preid && pre[0] !== preid) return startPrerelease(preid);
  const next = [...pre];
  for (let i = next.length - 1; i >= 0; i--) {
    const id = next[i];
    if (typeof id === 'number') {
      next[i] = id + 1;
      return next;
    }
  }
  return [...next, 0];
}

/** Computes the next version. Mirrors `semver.inc` semantics. */
export function increment(version: string, type: ReleaseType, preid?: string): string {
  if (preid !== undefined && !/^[0-9A-Za-z-]+$/.test(preid)) {
    throw new ShipeasyError(`Invalid prerelease identifier: "${preid}"`);
  }
  const v = parseOrThrow(version);
  let { major, minor, patch } = v;
  let pre: readonly (string | number)[] = v.prerelease;
  const stable = pre.length === 0;

  switch (type) {
    case 'major':
      if (minor !== 0 || patch !== 0 || stable) major++;
      minor = 0;
      patch = 0;
      pre = [];
      break;
    case 'minor':
      if (patch !== 0 || stable) minor++;
      patch = 0;
      pre = [];
      break;
    case 'patch':
      if (stable) patch++;
      pre = [];
      break;
    case 'premajor':
      major++;
      minor = 0;
      patch = 0;
      pre = startPrerelease(preid);
      break;
    case 'preminor':
      minor++;
      patch = 0;
      pre = startPrerelease(preid);
      break;
    case 'prepatch':
      patch++;
      pre = startPrerelease(preid);
      break;
    case 'prerelease':
      if (stable) {
        patch++;
        pre = startPrerelease(preid);
      } else {
        pre = bumpPrerelease(pre, preid);
      }
      break;
  }
  return format({ major, minor, patch, prerelease: pre });
}
