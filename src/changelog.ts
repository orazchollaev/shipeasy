import type { Commit } from './conventional.ts';

/** Only these types are listed; chore/test/ci/build/style stay out of the changelog. */
const SECTIONS: readonly { readonly type: string; readonly title: string }[] = [
  { type: 'feat', title: 'Features' },
  { type: 'fix', title: 'Bug Fixes' },
  { type: 'perf', title: 'Performance' },
  { type: 'refactor', title: 'Refactoring' },
  { type: 'docs', title: 'Documentation' },
  { type: 'revert', title: 'Reverts' },
];

const line = (c: Commit): string => {
  const scope = c.scope ? `**${c.scope}:** ` : '';
  return `- ${scope}${c.description} (${c.hash.slice(0, 7)})`;
};

export function renderSection(version: string, date: string, commits: readonly Commit[]): string {
  const out: string[] = [`## ${version} (${date})`];
  const add = (title: string, items: readonly Commit[]): void => {
    if (items.length > 0) out.push('', `### ${title}`, '', ...items.map(line));
  };

  add('BREAKING CHANGES', commits.filter((c) => c.breaking));
  for (const { type, title } of SECTIONS) add(title, commits.filter((c) => c.type === type));
  add(
    'Other Changes',
    commits.filter((c) => c.type === null && !c.description.startsWith('Merge ')),
  );
  return out.join('\n');
}

/** Inserts a section below the top-level heading of an existing changelog (or creates one). */
export function insertSection(existing: string | undefined, section: string): string {
  const header = '# Changelog\n\n';
  if (existing === undefined || existing.trim() === '') return `${header}${section}\n`;
  const m = /^# [^\n]*\r?\n+/.exec(existing);
  if (!m) return `${header}${section}\n\n${existing.trimStart()}`;
  const head = m[0].replace(/\s*$/, '\n\n');
  const rest = existing.slice(m[0].length).trimEnd();
  return rest ? `${head}${section}\n\n${rest}\n` : `${head}${section}\n`;
}
