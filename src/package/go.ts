import { existsSync, readFileSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ShipeasyError } from '../core/errors.ts';
import { parse } from '../core/semver.ts';
import { parsePackage } from './pkg.ts';

export type Ecosystem = 'npm' | 'go';

/** The module path declared by a go.mod, e.g. `github.com/me/app/v2`. */
export function parseModulePath(goMod: string): string | undefined {
  return /^module\s+("?)([^\s"]+)\1/m.exec(goMod)?.[2];
}

export async function readModulePath(cwd: string): Promise<string> {
  const path = join(cwd, 'go.mod');
  if (!existsSync(path)) throw new ShipeasyError(`No go.mod found in ${cwd}`);
  const module = parseModulePath(await readFile(path, 'utf8'));
  if (!module) throw new ShipeasyError('go.mod has no "module" line.');
  return module;
}

/** `auto` picks npm when there is a versioned package.json, else Go when there is a go.mod. */
export function detectEcosystem(cwd: string, configured: Ecosystem | 'auto'): Ecosystem {
  if (configured !== 'auto') return configured;
  const pkgPath = join(cwd, 'package.json');
  if (existsSync(pkgPath)) {
    try {
      parsePackage(readFileSync(pkgPath, 'utf8'));
      return 'npm';
    } catch {
      // a tooling-only package.json (no name/version) does not make this an npm package
    }
  }
  return existsSync(join(cwd, 'go.mod')) ? 'go' : 'npm';
}

const escapeRe = (s: string): string => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** The version inside a tag, given the tag template (`v${version}`, `api/v${version}`, ...). */
export function versionFromTag(tag: string, template: string, name: string): string | undefined {
  const pattern = template
    .split(/(\$\{version\}|\$\{name\})/)
    .map((part) => (part === '${version}' ? '(.+)' : part === '${name}' ? escapeRe(name) : escapeRe(part)))
    .join('');
  const version = new RegExp(`^${pattern}$`).exec(tag)?.[1];
  return version !== undefined && parse(version) ? version : undefined;
}

export interface ModuleMajorChange {
  readonly text: string;
  readonly from: string;
  readonly to: string;
}

/**
 * Go requires the module path of major version 2+ to end in `/vN`. Returns the updated go.mod
 * (and the old and new path) when the path has to change for `version`, otherwise undefined.
 */
export function setModuleMajor(goMod: string, version: string): ModuleMajorChange | undefined {
  const from = parseModulePath(goMod);
  const major = parse(version)?.major;
  if (!from || major === undefined) return undefined;
  const base = from.replace(/\/v\d+$/, '');
  const to = major >= 2 ? `${base}/v${major}` : base;
  if (to === from) return undefined;
  return { text: goMod.replace(/^(module\s+"?)[^\s"]+/m, `$1${to}`), from, to };
}

/** Directories listed by `use` in a go.work file, relative to it. */
export function parseGoWork(text: string): string[] {
  const dirs: string[] = [];
  let block = false;
  for (const raw of text.split(/\r?\n/)) {
    const line = raw.replace(/\/\/.*$/, '').trim();
    if (line === '') continue;
    if (block) {
      if (line === ')') block = false;
      else dirs.push(unquote(line));
    } else if (/^use\s*\(\s*$/.test(line)) block = true;
    else {
      const m = /^use\s+(.+)$/.exec(line);
      if (m?.[1]) dirs.push(unquote(m[1].trim()));
    }
  }
  return dirs.map((d) => d.replace(/^\.\//, '').replace(/\/+$/, '') || '.');
}

const unquote = (s: string): string => s.replace(/^["`]|["`]$/g, '');
