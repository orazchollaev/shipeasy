import { Marked } from 'marked';
import type { Page } from './pages.ts';

export const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[`*_]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Maps every heading id to the page that contains it, so `#some-heading` links work across pages. */
export function indexHeadings(pages: readonly Page[]): Map<string, string> {
  const index = new Map<string, string>();
  for (const page of pages) {
    let fence = false;
    for (const line of page.markdown.split('\n')) {
      if (line.startsWith('```')) fence = !fence;
      const text = fence ? undefined : /^#{1,3} (.+)$/.exec(line)?.[1];
      if (text) {
        const id = slugify(text);
        if (!index.has(id)) index.set(id, page.slug);
      }
    }
  }
  return index;
}

export function createRenderer(headingToPage: ReadonlyMap<string, string>, currentSlug: string): Marked {
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading({ tokens, depth, text }) {
        const id = slugify(text);
        const inner = this.parser.parseInline(tokens);
        return `<h${depth} id="${id}"><a class="anchor" href="#/${currentSlug}/${id}" aria-hidden="true">#</a>${inner}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const inner = this.parser.parseInline(tokens);
        const t = title ? ` title="${escapeHtml(title)}"` : '';
        if (href.startsWith('#')) {
          const id = href.slice(1);
          const slug = headingToPage.get(id) ?? currentSlug;
          return `<a href="#/${slug}/${id}"${t}>${inner}</a>`;
        }
        const external = /^https?:\/\//.test(href);
        return `<a href="${escapeHtml(href)}"${t}${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${inner}</a>`;
      },
      code({ text, lang }) {
        const label = lang ? `<span class="lang">${escapeHtml(lang)}</span>` : '';
        return `<div class="code">${label}<button class="copy" type="button" aria-label="Copy code">Copy</button><pre><code>${escapeHtml(text)}</code></pre></div>\n`;
      },
    },
  });
  return marked;
}
