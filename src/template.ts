/** Replaces `${name}` placeholders. Unknown placeholders are left untouched. */
export function render(template: string, vars: Readonly<Record<string, string>>): string {
  return template.replace(/\$\{(\w+)\}/g, (match, key: string) => vars[key] ?? match);
}
