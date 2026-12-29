import { existsSync } from 'node:fs';
import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { SCHEMA_URL, type ConfigInput } from '../config/config.ts';
import { ShipeasyError } from '../core/errors.ts';
import { createExecutor, type Executor } from '../system/exec.ts';
import { currentBranch, isGitRepo, remoteUrl } from '../vcs/git.ts';
import { parseGithubRepo } from '../vcs/github.ts';
import { createLogger, type Logger } from '../system/logger.ts';
import { detectPackageManager, type PackageManager } from '../package/pm.ts';
import { readPackage } from '../package/pkg.ts';
import { readModulePath } from '../package/go.ts';
import { detectEcosystem, readProject, type Ecosystem } from '../package/project.ts';

export const CONFIG_FILE = '.shipeasy.json';

export interface InitFacts {
  name: string;
  scripts: Readonly<Record<string, string>>;
  packageManager: PackageManager;
  /** Default: npm. */
  ecosystem?: Ecosystem;
  /** Remote URL of origin, if any. */
  remote: string | undefined;
  branch: string | undefined;
}

/** Pure: derives a sensible starting config from what the project looks like. */
export function buildInitConfig(facts: InitFacts): ConfigInput {
  const { scripts, packageManager: pm } = facts;
  const config: ConfigInput = {};

  if (facts.branch === 'main' || facts.branch === 'master') config.git = { requireBranch: facts.branch };
  if (facts.name.startsWith('@')) config.npm = { access: 'public' }; // scoped packages are private by default
  if (facts.remote && parseGithubRepo(facts.remote)) config.github = { release: true };

  const before: string[] = [];
  if (scripts['typecheck']) before.push(`${pm} run typecheck`);
  if (scripts['test'] && !/no test specified/.test(scripts['test'])) before.push(`${pm} test`);
  if (facts.ecosystem === 'go') before.push('go test ./...');
  if (facts.ecosystem === 'rust') before.push('cargo test');
  const after = scripts['build'] ? [`${pm} run build`] : [];
  if (before.length > 0 || after.length > 0) {
    config.hooks = {
      ...(before.length > 0 && { beforeBump: before }),
      ...(after.length > 0 && { afterBump: after }),
    };
  }
  return config;
}

export interface InitOptions {
  cwd: string;
  /** Overwrite an existing config file. */
  force?: boolean;
  logger?: Logger;
  executor?: Executor;
}

/** Creates `.shipeasy.json` from the detected project setup. Returns the written config. */
export async function init(options: InitOptions): Promise<ConfigInput> {
  const { cwd } = options;
  const logger = options.logger ?? createLogger();
  const path = join(cwd, CONFIG_FILE);
  if (existsSync(path) && !options.force) {
    throw new ShipeasyError(`${CONFIG_FILE} already exists. Use --force to overwrite it.`);
  }

  const ecosystem = detectEcosystem(cwd, 'auto');
  const pkg =
    ecosystem === 'npm'
      ? await readPackage(cwd)
      : {
          name: ecosystem === 'go' ? await readModulePath(cwd) : (await readProject(cwd, ecosystem)).name,
          raw: '{}',
        };
  const scripts = (JSON.parse(pkg.raw) as { scripts?: Record<string, string> }).scripts ?? {};
  const exec = options.executor ?? createExecutor({ cwd, dryRun: false, logger });
  let remote: string | undefined;
  let branch: string | undefined;
  if (await isGitRepo(exec)) {
    remote = await remoteUrl(exec).catch(() => undefined);
    branch = await currentBranch(exec).catch(() => undefined);
  }

  const config = buildInitConfig({
    name: pkg.name,
    scripts,
    ecosystem,
    packageManager: detectPackageManager(cwd, 'auto', pkg.raw),
    remote,
    branch,
  });
  const file = { $schema: SCHEMA_URL, ...config };
  await writeFile(path, `${JSON.stringify(file, null, 2)}\n`);

  logger.step(`Created ${CONFIG_FILE}`);
  logger.info(JSON.stringify(config, null, 2));
  logger.info('\nNext: `shipeasy --dry-run` to preview your first release.');
  return config;
}
