import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ShipeasyError } from '../core/errors.ts';
import { parse } from '../core/semver.ts';
import type { NativeChange } from './native.ts';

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

/**
 * Points the imports of a Go file at the new module path. Imports of `nested` modules (they have
 * their own go.mod and version) are left alone.
 */
export function setImportPaths(
  source: string,
  from: string,
  to: string,
  nested: readonly string[] = [],
): string {
  const within = (path: string, module: string): boolean => path === module || path.startsWith(`${module}/`);
  return source.replace(/^import\s*(?:\([\s\S]*?^\s*\)|[^\n]*)/gm, (block) =>
    block.replace(/(["`])([^"`\n]+)\1/g, (all, quote: string, path: string) =>
      within(path, from) && !nested.some((n) => within(path, n))
        ? quote + to + path.slice(from.length) + quote
        : all,
    ),
  );
}

/** The Go files whose imports change with the module path. `files`: the .go and go.mod files of the module. */
export async function planImportPaths(
  cwd: string,
  files: readonly string[],
  { from, to }: ModuleMajorChange,
): Promise<NativeChange[]> {
  const present = files.filter((f) => !/(?:^|\/)vendor\//.test(f) && existsSync(join(cwd, f)));
  const nested: string[] = [];
  for (const file of present.filter((f) => f.endsWith('/go.mod'))) {
    const module = parseModulePath(await readFile(join(cwd, file), 'utf8'));
    if (module) nested.push(module);
  }
  const changes: NativeChange[] = [];
  for (const file of present.filter((f) => f.endsWith('.go'))) {
    const source = await readFile(join(cwd, file), 'utf8');
    const text = setImportPaths(source, from, to, nested);
    if (text !== source) changes.push({ file, text });
  }
  return changes;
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
