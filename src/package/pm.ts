import { existsSync, readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';

/** `yarn` is Yarn 2 or newer. Yarn 1 projects publish with npm, which reads the same files. */
export type PackageManager = 'npm' | 'pnpm' | 'yarn' | 'bun';

const LOCKFILES: readonly (readonly [string, PackageManager])[] = [
  ['pnpm-lock.yaml', 'pnpm'],
  ['bun.lock', 'bun'],
  ['bun.lockb', 'bun'],
  ['.yarnrc.yml', 'yarn'],
  ['yarn.lock', 'npm'],
  ['package-lock.json', 'npm'],
];

function fromField(packageJson: string): PackageManager | undefined {
  const field = (JSON.parse(packageJson) as { packageManager?: unknown }).packageManager;
  const m = typeof field === 'string' ? /^(npm|pnpm|yarn|bun)@(\d+)/.exec(field) : null;
  if (!m) return undefined;
  return m[1] === 'yarn' && Number(m[2]) < 2 ? 'npm' : (m[1] as PackageManager);
}

/** `cwd` and its parents up to the repository root; only `cwd` outside a repository. */
function upToRepoRoot(cwd: string): string[] {
  const dirs = [cwd];
  while (!existsSync(join(dirs.at(-1)!, '.git'))) {
    const parent = dirname(dirs.at(-1)!);
    if (parent === dirs.at(-1)) return [cwd];
    dirs.push(parent);
  }
  return dirs;
}

/**
 * `auto` picks from package.json "packageManager", then lockfiles, then falls back to npm. In a
 * monorepo both are at the root, so the directories above the package are searched too.
 */
export function detectPackageManager(
  cwd: string,
  configured: PackageManager | 'auto',
  packageJsonRaw: string,
): PackageManager {
  if (configured !== 'auto') return configured;
  for (const dir of upToRepoRoot(cwd)) {
    const path = join(dir, 'package.json');
    const raw = dir === cwd ? packageJsonRaw : existsSync(path) ? readFileSync(path, 'utf8') : '{}';
    const found = fromField(raw) ?? LOCKFILES.find(([file]) => existsSync(join(dir, file)))?.[1];
    if (found) return found;
  }
  return 'npm';
}

export interface PublishOptions {
  tag: string | undefined;
  access: 'public' | 'restricted' | false;
}

/** The command that publishes the package with the given package manager. */
export function publishCommand(
  pm: PackageManager,
  { tag, access }: PublishOptions,
): { file: string; args: string[] } {
  // pnpm refuses to publish from a branch that is not up to date with the remote
  // unless told otherwise; shipeasy already did its own preflight checks.
  const args =
    pm === 'pnpm' ? ['publish', '--no-git-checks'] : pm === 'yarn' ? ['npm', 'publish'] : ['publish'];
  if (tag) args.push('--tag', tag);
  if (access) args.push('--access', access);
  return { file: pm, args };
}
