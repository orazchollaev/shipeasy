import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ShipeasyError } from '../core/errors.ts';
import { isValid } from '../core/semver.ts';

export interface PackageInfo {
  readonly name: string;
  readonly version: string;
  readonly private: boolean;
  /** Original file text, kept so edits preserve formatting. */
  readonly raw: string;
}

export function parsePackage(raw: string): PackageInfo {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch (error) {
    throw new ShipeasyError(`package.json is not valid JSON: ${(error as Error).message}`);
  }
  const obj = (typeof data === 'object' && data !== null ? data : {}) as Record<string, unknown>;
  const { name, version } = obj;
  if (typeof name !== 'string' || name === '') {
    throw new ShipeasyError('package.json must have a "name".');
  }
  if (typeof version !== 'string' || !isValid(version)) {
    throw new ShipeasyError(`package.json "version" is missing or not valid semver: ${String(version)}`);
  }
  return { name, version, private: obj['private'] === true, raw };
}

export async function readPackage(cwd: string): Promise<PackageInfo> {
  const path = join(cwd, 'package.json');
  try {
    return parsePackage(await readFile(path, 'utf8'));
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      throw new ShipeasyError(`No package.json found in ${cwd}`);
    }
    throw error;
  }
}

function reserialize(raw: string, data: unknown): string {
  const indent = /^([ \t]+)"/m.exec(raw)?.[1] ?? 2;
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const text = JSON.stringify(data, null, indent).replace(/\n/g, eol);
  return /\r?\n$/.test(raw) ? text + eol : text;
}

/** Returns package.json text with `version` replaced; indentation and EOLs are preserved. */
export function setVersion(raw: string, version: string): string {
  const data = JSON.parse(raw) as Record<string, unknown>;
  data['version'] = version;
  return reserialize(raw, data);
}

/** Same for package-lock.json (root `version` and `packages[""].version`). */
export function setLockVersion(raw: string, version: string): string {
  const data = JSON.parse(raw) as Record<string, unknown>;
  data['version'] = version;
  const packages = data['packages'];
  if (typeof packages === 'object' && packages !== null) {
    const root = (packages as Record<string, unknown>)[''];
    if (typeof root === 'object' && root !== null) {
      (root as Record<string, unknown>)['version'] = version;
    }
  }
  return reserialize(raw, data);
}

const DEP_FIELDS = ['dependencies', 'devDependencies', 'peerDependencies', 'optionalDependencies'] as const;

/** Names of every package this package.json depends on. */
export function dependencyNames(raw: string): string[] {
  const data = JSON.parse(raw) as Record<string, unknown>;
  const names = new Set<string>();
  for (const field of DEP_FIELDS) {
    const deps = data[field];
    if (typeof deps === 'object' && deps !== null) for (const name of Object.keys(deps)) names.add(name);
  }
  return [...names];
}

/**
 * Points dependency ranges at new versions, keeping a `^` / `~` prefix. Ranges that are not a
 * plain version (`workspace:*`, `*`, `>=1 <2`, urls, ...) are left alone.
 */
export function setDependencyVersions(raw: string, versions: Readonly<Record<string, string>>): string {
  const data = JSON.parse(raw) as Record<string, unknown>;
  let changed = false;
  for (const field of DEP_FIELDS) {
    const deps = data[field];
    if (typeof deps !== 'object' || deps === null) continue;
    const table = deps as Record<string, unknown>;
    for (const [name, range] of Object.entries(table)) {
      const next = versions[name];
      if (next === undefined || typeof range !== 'string') continue;
      const match = /^([\^~]?)\d+\.\d+\.\d+(?:[-+][\w.+-]*)?$/.exec(range);
      if (!match) continue;
      table[name] = `${match[1]}${next}`;
      changed = true;
    }
  }
  return changed ? reserialize(raw, data) : raw;
}
