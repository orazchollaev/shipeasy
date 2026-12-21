import { existsSync } from 'node:fs';
import { readdir, readFile } from 'node:fs/promises';
import { join, relative, resolve } from 'node:path';
import { ShipeasyError } from '../core/errors.ts';
import { parseGoWork, readModulePath } from './go.ts';
import { dependencyNames, parsePackage } from './pkg.ts';

export interface WorkspacePackage {
  readonly name: string;
  readonly version: string;
  readonly private: boolean;
  /** Absolute directory. */
  readonly dir: string;
  /** Names of the other workspace packages this one depends on. */
  readonly dependencies: readonly string[];
}

/** Workspace globs from pnpm-workspace.yaml or the package.json "workspaces" field. */
export async function workspacePatterns(root: string): Promise<string[]> {
  const yamlPath = join(root, 'pnpm-workspace.yaml');
  if (existsSync(yamlPath)) {
    const patterns: string[] = [];
    let inPackages = false;
    for (const line of (await readFile(yamlPath, 'utf8')).split(/\r?\n/)) {
      if (/^packages\s*:/.test(line)) inPackages = true;
      else if (/^\S/.test(line) && !line.startsWith('#')) inPackages = false;
      else if (inPackages) {
        const item = /^\s*-\s*['"]?([^'"#]+?)['"]?\s*(?:#.*)?$/.exec(line);
        if (item?.[1]) patterns.push(item[1]);
      }
    }
    if (patterns.length > 0) return patterns;
  }
  const pkgPath = join(root, 'package.json');
  if (existsSync(pkgPath)) {
    const data = JSON.parse(await readFile(pkgPath, 'utf8')) as { workspaces?: unknown };
    const ws = data.workspaces;
    const list = Array.isArray(ws)
      ? ws
      : typeof ws === 'object' && ws !== null && Array.isArray((ws as { packages?: unknown }).packages)
        ? (ws as { packages: unknown[] }).packages
        : [];
    return list.filter((p): p is string => typeof p === 'string');
  }
  return [];
}

const SKIP = new Set(['node_modules', '.git']);

async function subdirs(dir: string): Promise<string[]> {
  try {
    const entries = await readdir(dir, { withFileTypes: true });
    return entries
      .filter((e) => e.isDirectory() && !SKIP.has(e.name) && !e.name.startsWith('.'))
      .map((e) => join(dir, e.name));
  } catch {
    return [];
  }
}

async function expand(base: string, segments: readonly string[]): Promise<string[]> {
  const [head, ...rest] = segments;
  if (head === undefined) return [base];
  if (head === '**') {
    const found = await expand(base, rest);
    for (const child of await subdirs(base)) found.push(...(await expand(child, segments)));
    return found;
  }
  if (head.includes('*')) {
    const re = new RegExp(`^${head.replace(/[.+?^${}()|[\]\\]/g, '\\$&').replace(/\*/g, '.*')}$`);
    const found: string[] = [];
    for (const child of await subdirs(base)) {
      if (re.test(child.slice(base.length + 1))) found.push(...(await expand(child, rest)));
    }
    return found;
  }
  return expand(join(base, head), rest);
}

const segmentsOf = (pattern: string): string[] =>
  pattern
    .replace(/^\.\//, '')
    .replace(/\/+$/, '')
    .split('/')
    .filter((s) => s !== '' && s !== '.');

/** Every package directory matched by the workspace globs (negated `!globs` are excluded). */
export async function findWorkspaceDirs(root: string, patterns: readonly string[]): Promise<string[]> {
  const include = patterns.filter((p) => !p.startsWith('!'));
  const exclude = new Set<string>();
  for (const p of patterns.filter((p) => p.startsWith('!'))) {
    for (const dir of await expand(root, segmentsOf(p.slice(1)))) exclude.add(resolve(dir));
  }
  const dirs = new Set<string>();
  for (const p of include) {
    for (const dir of await expand(root, segmentsOf(p))) {
      if (!exclude.has(resolve(dir)) && existsSync(join(dir, 'package.json'))) dirs.add(resolve(dir));
    }
  }
  return [...dirs].sort();
}

/** Reads the workspace packages of a monorepo, with the dependencies between them. */
export async function discoverWorkspaces(root: string): Promise<WorkspacePackage[]> {
  const patterns = await workspacePatterns(root);
  if (patterns.length === 0) {
    throw new ShipeasyError(
      'No workspaces found. Add "workspaces" to package.json or a pnpm-workspace.yaml, or run without --workspaces.',
    );
  }
  const loaded = await Promise.all(
    (await findWorkspaceDirs(root, patterns)).map(async (dir) => {
      const raw = await readFile(join(dir, 'package.json'), 'utf8');
      try {
        return { dir, raw, info: parsePackage(raw) };
      } catch (error) {
        throw new ShipeasyError(`${relative(root, dir) || '.'}: ${(error as Error).message}`);
      }
    }),
  );
  const names = new Set(loaded.map((p) => p.info.name));
  return loaded.map(({ dir, raw, info }) => ({
    name: info.name,
    version: info.version,
    private: info.private,
    dir,
    dependencies: dependencyNames(raw).filter((n) => names.has(n) && n !== info.name),
  }));
}

/** Dependencies first. Throws on a dependency cycle. */
export function sortByDependencies<T extends { name: string; dependencies: readonly string[] }>(
  packages: readonly T[],
): T[] {
  const byName = new Map(packages.map((p) => [p.name, p]));
  const sorted: T[] = [];
  const state = new Map<string, 'visiting' | 'done'>();
  const visit = (pkg: T, trail: readonly string[]): void => {
    const s = state.get(pkg.name);
    if (s === 'done') return;
    if (s === 'visiting') {
      throw new ShipeasyError(
        `Dependency cycle between workspace packages: ${[...trail, pkg.name].join(' → ')}`,
      );
    }
    state.set(pkg.name, 'visiting');
    for (const dep of pkg.dependencies) {
      const next = byName.get(dep);
      if (next) visit(next, [...trail, pkg.name]);
    }
    state.set(pkg.name, 'done');
    sorted.push(pkg);
  };
  for (const pkg of packages) visit(pkg, []);
  return sorted;
}

/** The modules of a Go workspace (`use` lines of go.work). Go modules do not depend on each other here. */
export async function discoverGoModules(root: string): Promise<WorkspacePackage[]> {
  const path = join(root, 'go.work');
  if (!existsSync(path)) {
    throw new ShipeasyError('No go.work found. Add one (`go work init`) or run without --workspaces.');
  }
  const dirs = parseGoWork(await readFile(path, 'utf8')).map((d) => resolve(root, d));
  const modules = await Promise.all(
    dirs.map(async (dir) => ({
      name: await readModulePath(dir),
      version: '0.0.0',
      private: false,
      dir,
      dependencies: [] as string[],
    })),
  );
  if (modules.length === 0) throw new ShipeasyError('go.work has no `use` entries.');
  return modules;
}
