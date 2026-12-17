import { Marked } from 'marked';

export const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[`*_]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/** Texts of the h1–h3 headings, in order, ignoring code fences. */
export function headingTexts(markdown: string): string[] {
  const out: string[] = [];
  let fence = false;
  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) fence = !fence;
    const text = fence ? undefined : /^#{1,3} (.+)$/.exec(line)?.[1];
    if (text) out.push(text);
  }
  return out;
}

export interface RenderContext {
  readonly lang: string;
  readonly slug: string;
  /**
   * Stable (English) id of every h1–h3 heading, by position. Translations keep the same
   * heading structure, so links such as `#changelog` work in every language.
   */
  readonly ids: readonly string[];
  /** English heading id → page slug, for links between pages. */
  readonly headingToPage: ReadonlyMap<string, string>;
  readonly copyLabel: string;
}

export function render(markdown: string, ctx: RenderContext): string {
  let position = 0;
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading({ tokens, depth, text }) {
        const id = depth <= 3 ? (ctx.ids[position++] ?? slugify(text)) : slugify(text);
        return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}</h${depth}>\n`;
      },
      link({ href, title, tokens }) {
        const inner = this.parser.parseInline(tokens);
        const t = title ? ` title="${escapeHtml(title)}"` : '';
        if (href.startsWith('#')) {
          const id = href.slice(1);
          return `<a href="#/${ctx.lang}/${ctx.headingToPage.get(id) ?? ctx.slug}/${id}"${t}>${inner}</a>`;
        }
        const external = /^https?:\/\//.test(href);
        return `<a href="${escapeHtml(href)}"${t}${external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${inner}</a>`;
      },
      code({ text }) {
        return `<div class="code"><button class="copy" type="button">${escapeHtml(ctx.copyLabel)}</button><pre><code>${escapeHtml(text)}</code></pre></div>\n`;
      },
    },
  });
  return marked.parse(markdown) as string;
}
