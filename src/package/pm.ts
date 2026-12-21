import { existsSync } from 'node:fs';
import { join } from 'node:path';

export type PackageManager = 'npm' | 'pnpm';

/** `auto` picks from package.json "packageManager", then lockfiles, then falls back to npm. */
export function detectPackageManager(
  cwd: string,
  configured: PackageManager | 'auto',
  packageJsonRaw: string,
): PackageManager {
  if (configured !== 'auto') return configured;
  const field = (JSON.parse(packageJsonRaw) as { packageManager?: unknown }).packageManager;
  if (typeof field === 'string') {
    if (field.startsWith('pnpm@')) return 'pnpm';
    if (field.startsWith('npm@')) return 'npm';
  }
  if (existsSync(join(cwd, 'pnpm-lock.yaml'))) return 'pnpm';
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
  const args = pm === 'pnpm' ? ['publish', '--no-git-checks'] : ['publish'];
  if (tag) args.push('--tag', tag);
  if (access) args.push('--access', access);
  return { file: pm, args };
}
