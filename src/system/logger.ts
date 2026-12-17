export interface Logger {
  info(message: string): void;
  step(message: string): void;
  warn(message: string): void;
  error(message: string): void;
  /** A side effect that was skipped because of --dry-run. */
  dry(message: string): void;
  debug(message: string): void;
}

export interface LoggerOptions {
  /** Line sink. Defaults to stdout (stderr for warnings and errors). */
  write?: (line: string, level: 'out' | 'err') => void;
  color?: boolean;
  verbose?: boolean;
}

const paint = (enabled: boolean, code: number, text: string): string =>
  enabled ? `\u001b[${code}m${text}\u001b[0m` : text;

export function createLogger(options: LoggerOptions = {}): Logger {
  const color = options.color ?? (process.stdout.isTTY === true && !process.env['NO_COLOR']);
  const write =
    options.write ??
    ((line: string, level: 'out' | 'err'): void => {
      (level === 'out' ? process.stdout : process.stderr).write(`${line}\n`);
    });

  return {
    info: (m) => write(m, 'out'),
    step: (m) => write(`${paint(color, 36, '›')} ${m}`, 'out'),
    warn: (m) => write(`${paint(color, 33, 'warn')} ${m}`, 'err'),
    error: (m) => write(`${paint(color, 31, 'error')} ${m}`, 'err'),
    dry: (m) => write(`${paint(color, 35, '[dry-run]')} ${m}`, 'out'),
    debug: (m) => {
      if (options.verbose) write(paint(color, 90, m), 'out');
    },
  };
}
