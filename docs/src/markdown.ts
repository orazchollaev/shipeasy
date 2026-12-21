import hljs from 'highlight.js/lib/core';
import bash from 'highlight.js/lib/languages/bash';
import json from 'highlight.js/lib/languages/json';
import markdown from 'highlight.js/lib/languages/markdown';
import typescript from 'highlight.js/lib/languages/typescript';
import yaml from 'highlight.js/lib/languages/yaml';
import { Marked } from 'marked';

hljs.registerLanguage('bash', bash);
hljs.registerLanguage('json', json);
hljs.registerLanguage('markdown', markdown);
hljs.registerLanguage('typescript', typescript);
hljs.registerLanguage('yaml', yaml);
const ALIASES: Readonly<Record<string, string>> = { sh: 'bash', shell: 'bash', jsonc: 'json', ts: 'typescript', md: 'markdown' };

export const slugify = (text: string): string =>
  text
    .toLowerCase()
    .replace(/[`*_]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');

const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

export interface Heading {
  readonly depth: number;
  readonly text: string;
}

/** The h1–h3 headings, in order, ignoring code fences. */
export function headings(markdown: string): Heading[] {
  const out: Heading[] = [];
  let fence = false;
  for (const line of markdown.split('\n')) {
    if (line.startsWith('```')) fence = !fence;
    const m = fence ? null : /^(#{1,3}) (.+)$/.exec(line);
    if (m?.[1] && m[2]) out.push({ depth: m[1].length, text: m[2] });
  }
  return out;
}

export const headingTexts = (markdown: string): string[] => headings(markdown).map((h) => h.text);

/** Markdown → plain text, for the search index. */
export function plainText(markdown: string): string {
  return markdown
    .replace(/```[\s\S]*?```/g, (block) => block.replace(/^```.*$/gm, ''))
    .replace(/!?\[([^\]]*)\]\([^)]*\)/g, '$1')
    .replace(/[`*_>|#]/g, '')
    .replace(/-{3,}/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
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

function highlight(text: string, lang: string | undefined): string {
  const name = lang ? (ALIASES[lang] ?? lang) : undefined;
  if (name && hljs.getLanguage(name)) return hljs.highlight(text, { language: name, ignoreIllegals: true }).value;
  return escapeHtml(text);
}

export function render(markdown: string, ctx: RenderContext): string {
  let position = 0;
  const marked = new Marked({ gfm: true });
  marked.use({
    renderer: {
      heading({ tokens, depth, text }) {
        const id = depth <= 3 ? (ctx.ids[position++] ?? slugify(text)) : slugify(text);
        const anchor =
          depth >= 2 && depth <= 3
            ? `<a class="anchor" href="#/${ctx.lang}/${ctx.slug}/${id}" aria-label="#">#</a>`
            : '';
        return `<h${depth} id="${id}">${this.parser.parseInline(tokens)}${anchor}</h${depth}>\n`;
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
      code({ text, lang }) {
        const label = lang ? `<span class="lang-tag">${escapeHtml(lang)}</span>` : '';
        return `<div class="code">${label}<button class="copy" type="button">${escapeHtml(ctx.copyLabel)}</button><pre><code class="hljs">${highlight(text, lang)}</code></pre></div>\n`;
      },
      blockquote({ tokens }) {
        const inner = this.parser.parse(tokens);
        // "> **Note:** ..." becomes a callout with the bold label as its title.
        const m = /^<p><strong>([^<]+?):?<\/strong>:?\s*/.exec(inner);
        if (!m?.[1]) return `<blockquote>${inner}</blockquote>\n`;
        return `<aside class="callout"><p class="callout-title">${m[1]}</p>${inner.replace(m[0], '<p>')}</aside>\n`;
      },
    },
  });
  return marked.parse(markdown) as string;
}
