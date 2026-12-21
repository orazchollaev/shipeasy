import type { ChangelogConfig } from '../config/config.ts';
import type { Commit } from './conventional.ts';
import { render } from './template.ts';

export interface SectionContext {
  readonly version: string;
  /** Already formatted date (YYYY-MM-DD). */
  readonly date: string;
  readonly tagName: string;
  readonly previousVersion: string;
  readonly previousTag: string;
}

type RenderOptions = Pick<
  ChangelogConfig,
  'heading' | 'sections' | 'breakingTitle' | 'otherTitle' | 'commitUrl' | 'showHash'
>;

function describeCommit(c: Commit, options: RenderOptions): string {
  const scope = c.scope ? `**${c.scope}:** ` : '';
  let hash = '';
  if (options.showHash) {
    const short = c.hash.slice(0, 7);
    hash = options.commitUrl
      ? ` ([${short}](${render(options.commitUrl, { hash: c.hash, shortHash: short })}))`
      : ` (${short})`;
  }
  return `- ${scope}${c.description}${hash}`;
}

/**
 * Renders one release section. Only the configured `sections` types are listed
 * (anything else, e.g. chore/test/ci, stays out); non-conventional commits go
 * under `otherTitle` unless it is `false`.
 */
export function renderSection(
  context: SectionContext,
  commits: readonly Commit[],
  options: RenderOptions,
): string {
  const out: string[] = [render(options.heading, { ...context })];
  const add = (title: string, items: readonly Commit[]): void => {
    if (items.length > 0) out.push('', `### ${title}`, '', ...items.map((c) => describeCommit(c, options)));
  };

  add(
    options.breakingTitle,
    commits.filter((c) => c.breaking),
  );
  for (const { type, title } of options.sections)
    add(
      title,
      commits.filter((c) => c.type === type),
    );
  if (options.otherTitle !== false) {
    add(
      options.otherTitle,
      commits.filter((c) => c.type === null && !c.description.startsWith('Merge ')),
    );
  }
  return out.join('\n');
}

/** Inserts a section below the top-level heading of an existing changelog (or creates one). */
export function insertSection(existing: string | undefined, section: string, header = '# Changelog'): string {
  const top = `${header}\n\n`;
  if (existing === undefined || existing.trim() === '') return `${top}${section}\n`;
  const m = /^# [^\n]*\r?\n+/.exec(existing);
  if (!m) return `${top}${section}\n\n${existing.trimStart()}`;
  const head = m[0].replace(/\s*$/, '\n\n');
  const rest = existing.slice(m[0].length).trimEnd();
  return rest ? `${head}${section}\n\n${rest}\n` : `${head}${section}\n`;
}
