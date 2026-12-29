import { execFile, spawn } from 'node:child_process';
import { ShipeasyError } from '../core/errors.ts';
import type { Logger } from './logger.ts';

/**
 * Process runner. `read` is side-effect free and always runs; `write` and `shell`
 * change the world and are skipped (but logged) in dry-run mode.
 */
export interface Executor {
  read(file: string, args: readonly string[]): Promise<string>;
  write(file: string, args: readonly string[]): Promise<string>;
  /** Runs a user-supplied shell command (hooks) with inherited stdio. */
  shell(command: string): Promise<void>;
}

export interface ExecutorOptions {
  cwd: string;
  dryRun: boolean;
  logger: Logger;
}

// These are .cmd or .bat scripts on Windows and cannot be spawned without a shell.
const needsShell = (file: string): boolean =>
  process.platform === 'win32' && /^(?:npm|npx|pnpm|yarn|bun|mvn|gradle|.*\.(?:cmd|bat))$/.test(file);

const quote = (arg: string): string => (/^[\w./:@=-]+$/.test(arg) ? arg : `"${arg.replace(/"/g, '\\"')}"`);

export function createExecutor({ cwd, dryRun, logger }: ExecutorOptions): Executor {
  const run = (file: string, args: readonly string[]): Promise<string> =>
    new Promise((resolve, reject) => {
      const shell = needsShell(file);
      const display = [file, ...args].join(' ');
      logger.debug(`$ ${display}`);
      execFile(
        file,
        shell ? args.map(quote) : [...args],
        { cwd, shell, windowsHide: true, maxBuffer: 64 * 1024 * 1024 },
        (error, stdout, stderr) => {
          if (error) {
            const detail = String(stderr).trim() || error.message;
            reject(new ShipeasyError(`Command failed: ${display}\n${detail}`, 1, { cause: error }));
          } else {
            resolve(String(stdout));
          }
        },
      );
    });

  return {
    read: run,
    async write(file, args) {
      if (dryRun) {
        logger.dry([file, ...args].join(' '));
        return '';
      }
      return run(file, args);
    },
    shell(command) {
      if (dryRun) {
        logger.dry(command);
        return Promise.resolve();
      }
      logger.step(command);
      return new Promise((resolve, reject) => {
        const child = spawn(command, { cwd, shell: true, stdio: 'inherit' });
        child.on('error', reject);
        child.on('close', (code) => {
          if (code === 0) resolve();
          else reject(new ShipeasyError(`Hook failed (exit ${code ?? 'null'}): ${command}`));
        });
      });
    },
  };
}
