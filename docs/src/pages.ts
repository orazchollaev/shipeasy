import { DEFAULT_LANG, type Lang } from './i18n.ts';
import { headingTexts, slugify } from './markdown.ts';

export interface Page {
  readonly slug: string;
  /** Source file name, e.g. `06-monorepos.md`. */
  readonly file: string;
  readonly title: string;
  readonly markdown: string;
  /** Language-independent heading ids (from the English page). */
  readonly ids: readonly string[];
}

const files = import.meta.glob<string>('../content/*/*.md', { query: '?raw', import: 'default', eager: true });

const byLang = new Map<string, Map<string, string>>(); // lang -> slug -> markdown
const fileOf = new Map<string, string>(); // slug -> file name
const order: string[] = []; // slugs in file-name order (taken from English)

for (const [path, markdown] of Object.entries(files).sort(([a], [b]) => a.localeCompare(b))) {
  const m = /\/content\/([^/]+)\/\d+-([^/]+)\.md$/.exec(path);
  const file = /([^/]+\.md)$/.exec(path)?.[1] ?? '';
  if (!m?.[1] || !m[2]) continue;
  const [, lang, slug] = m;
  if (!byLang.has(lang)) byLang.set(lang, new Map());
  byLang.get(lang)?.set(slug, markdown);
  if (lang === DEFAULT_LANG) {
    order.push(slug);
    fileOf.set(slug, file);
  }
}

const english = byLang.get(DEFAULT_LANG) ?? new Map<string, string>();

/** Pages of a language; anything not translated yet falls back to English. */
export function pagesFor(lang: Lang): readonly Page[] {
  return order.map((slug) => {
    const en = english.get(slug) ?? '';
    const markdown = byLang.get(lang)?.get(slug) ?? en;
    return {
      slug,
      file: fileOf.get(slug) ?? '',
      title: /^# (.+)$/m.exec(markdown)?.[1] ?? slug,
      markdown,
      ids: headingTexts(en).map(slugify),
    };
  });
}

/** English heading id → page slug. */
export const headingToPage: ReadonlyMap<string, string> = (() => {
  const index = new Map<string, string>();
  for (const slug of order) {
    for (const id of headingTexts(english.get(slug) ?? '').map(slugify)) if (!index.has(id)) index.set(id, slug);
  }
  return index;
})();
