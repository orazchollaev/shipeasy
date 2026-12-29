/** Terminal styling. Every function returns the text unchanged when colors are off. */
export interface Style {
  readonly enabled: boolean;
  /** The shipeasy name in the brand colors: signal yellow on signal blue. */
  badge(text: string): string;
  bold(text: string): string;
  dim(text: string): string;
  red(text: string): string;
  green(text: string): string;
  yellow(text: string): string;
  magenta(text: string): string;
  cyan(text: string): string;
}

export function createStyle(enabled: boolean, trueColor = false): Style {
  const paint =
    (open: string, close: number) =>
    (text: string): string =>
      enabled ? `\u001b[${open}m${text}\u001b[${close}m` : text;
  // Only the badge uses the exact brand colors: it brings its own background, so it is readable on
  // light and dark terminals. The rest follows the colors of the user's theme.
  const badge = paint(trueColor ? '1;38;2;255;194;26;48;2;18;56;214' : '1;93;44', 0);
  return {
    enabled,
    badge: (text) => (enabled ? badge(` ${text} `) : text),
    bold: paint('1', 22),
    dim: paint('2', 22),
    red: paint('31', 39),
    green: paint('32', 39),
    yellow: paint('33', 39),
    magenta: paint('35', 39),
    cyan: paint('36', 39),
  };
}

export const PLAIN = createStyle(false);
