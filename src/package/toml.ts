/** Just enough TOML to read and replace a string in a table, keeping the rest of the file as it is. */

/** Start and end offsets of the lines below `[table]`. */
function tableBody(text: string, table: string): [number, number] | undefined {
  const header = new RegExp(`^\\[${table.replaceAll('.', '\\.')}\\][^\\n]*(?:\\n|$)`, 'm').exec(text);
  if (!header) return undefined;
  const start = header.index + header[0].length;
  const next = text.slice(start).search(/^\[/m);
  return [start, next === -1 ? text.length : start + next];
}

export const hasTable = (text: string, table: string): boolean => tableBody(text, table) !== undefined;

const entry = (key: string): RegExp => new RegExp(`^(${key}[ \\t]*=[ \\t]*)(["'])([^"'\\n]*)\\2`, 'm');

export function getString(text: string, table: string, key: string): string | undefined {
  const body = tableBody(text, table);
  return body && entry(key).exec(text.slice(...body))?.[3];
}

export function setString(text: string, table: string, key: string, value: string): string {
  const body = tableBody(text, table);
  if (!body) return text;
  const [start, end] = body;
  return (
    text.slice(0, start) +
    text.slice(start, end).replace(entry(key), (_all, before: string, q: string) => before + q + value + q) +
    text.slice(end)
  );
}

/** Replaces the version of one `[[package]]` in Cargo.lock or uv.lock. */
export function setLockedVersion(lock: string, name: string, from: string, to: string): string {
  return lock.replace(/^\[\[package\]\]\r?\nname = "([^"]+)"\r?\nversion = "([^"]+)"/gm, (all, n, v) =>
    n === name && v === from ? all.slice(0, -from.length - 1) + `${to}"` : all,
  );
}
