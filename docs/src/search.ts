import { plainText, slugify } from './markdown.ts';
import { pagesFor, type Page } from './pages.ts';
import type { Lang } from './i18n.ts';

export interface Hit {
  readonly slug: string;
  readonly page: string;
  readonly heading: string;
  /** Heading id (language independent), when the hit is below the page title. */
  readonly anchor: string | undefined;
  readonly snippet: string;
}

interface Entry extends Hit {
  readonly hay: string;
}

const cache = new Map<Lang, Entry[]>();

function sections(lang: Lang): Entry[] {
  const hit = cache.get(lang);
  if (hit) return hit;
  const entries: Entry[] = [];
  const add = (page: Page, heading: string, anchor: string | undefined, body: string): void => {
    const text = plainText(body);
    entries.push({ slug: page.slug, page: page.title, heading, anchor, snippet: text, hay: `${heading} ${text}`.toLowerCase() });
  };
  for (const page of pagesFor(lang)) {
    let heading = page.title;
    let anchor: string | undefined;
    let buffer: string[] = [];
    let position = 0;
    let fence = false;
    for (const line of page.markdown.split('\n')) {
      if (line.startsWith('```')) fence = !fence;
      const m = fence ? null : /^(#{1,3}) (.+)$/.exec(line);
      if (m?.[2]) {
        add(page, heading, anchor, buffer.join('\n'));
        buffer = [];
        heading = m[2].replace(/[`*]/g, '');
        anchor = m[1] === '#' ? undefined : (page.ids[position] ?? slugify(m[2]));
        position++;
      } else buffer.push(line);
    }
    add(page, heading, anchor, buffer.join('\n'));
  }
  cache.set(lang, entries);
  return entries;
}

/** Sections matching every word of the query; heading matches rank first. */
export function search(lang: Lang, query: string, limit = 8): Hit[] {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  const scored: { entry: Entry; score: number }[] = [];
  for (const entry of sections(lang)) {
    if (!words.every((w) => entry.hay.includes(w))) continue;
    const head = `${entry.heading} ${entry.page}`.toLowerCase();
    const score = words.reduce((sum, w) => sum + (head.includes(w) ? 10 : 0) + (entry.hay.split(w).length - 1), 0);
    scored.push({ entry, score });
  }
  return scored
    .sort((a, b) => b.score - a.score)
    .slice(0, limit)
    .map(({ entry }) => ({ ...entry, snippet: snippet(entry.snippet, words) }));
}

function snippet(text: string, words: readonly string[]): string {
  const lower = text.toLowerCase();
  const at = Math.max(0, Math.min(...words.map((w) => (lower.indexOf(w) < 0 ? Infinity : lower.indexOf(w)))));
  const start = Math.max(0, at - 30);
  return (start > 0 ? '…' : '') + text.slice(start, start + 110) + (start + 110 < text.length ? '…' : '');
}
