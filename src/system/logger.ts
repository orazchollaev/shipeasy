import { createStyle, type Style } from './style.ts';

export interface Logger {
  info(message: string): void;
  step(message: string): void;
  warn(message: string): void;
  error(message: string): void;
  /** A side effect that was skipped because of --dry-run. */
  dry(message: string): void;
  debug(message: string): void;
  /** Colors for messages sent to this logger. Leave it out for plain text. */
  readonly style?: Style;
}

export interface LoggerOptions {
  /** Line sink. Defaults to stdout (stderr for warnings and errors). */
  write?: (line: string, level: 'out' | 'err') => void;
  color?: boolean;
  verbose?: boolean;
}

export function createLogger(options: LoggerOptions = {}): Logger {
  const color = options.color ?? (process.stdout.isTTY === true && !process.env['NO_COLOR']);
  const style = createStyle(color, process.stdout.isTTY === true && process.stdout.getColorDepth() >= 24);
  const write =
    options.write ??
    ((line: string, level: 'out' | 'err'): void => {
      (level === 'out' ? process.stdout : process.stderr).write(`${line}\n`);
    });

  return {
    style,
    info: (m) => write(m, 'out'),
    step: (m) => write(`${style.cyan('›')} ${m}`, 'out'),
    warn: (m) => write(`${style.bold(style.yellow('warn'))} ${m}`, 'err'),
    error: (m) => write(`${style.bold(style.red('error'))} ${m}`, 'err'),
    dry: (m) => write(`${style.magenta('[dry-run]')} ${m}`, 'out'),
    debug: (m) => {
      if (options.verbose) write(style.dim(m), 'out');
    },
  };
}
