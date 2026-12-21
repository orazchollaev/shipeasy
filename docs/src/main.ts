import './styles.css';
import { initAnalytics } from './analytics.ts';
import { DEFAULT_LANG, GROUPS, LANGS, STRINGS, initialLang, isLang, type Lang } from './i18n.ts';
import { headings, render } from './markdown.ts';
import { headingToPage, pagesFor } from './pages.ts';
import { search } from './search.ts';

const REPO = 'https://github.com/shiftfndev-stack/shipeasy';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app not found');

/** `#/<lang>/<slug>/<heading-id>`; lang and heading are optional. */
function parseRoute(): { lang: Lang; slug: string | undefined; anchor: string | undefined } {
  const [first, second, third] = location.hash.replace(/^#\/?/, '').split('/');
  if (isLang(first)) return { lang: first, slug: second, anchor: third };
  return { lang: initialLang(), slug: first, anchor: second };
}

const href = (lang: Lang, slug: string, anchor?: string): string => `#/${lang}/${slug}${anchor ? `/${anchor}` : ''}`;
const escapeHtml = (s: string): string =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const svg = (body: string, size = 18): string =>
  `<svg viewBox="0 0 24 24" width="${size}" height="${size}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`;
const ICON = {
  sun: svg('<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>'),
  moon: svg('<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>'),
  search: svg('<circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/>', 16),
  menu: svg('<path d="M4 6h16M4 12h16M4 18h16"/>', 20),
  github: svg('<path d="M9 19c-4.3 1.4-4.3-2.5-6-3m12 5v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12.3 12.3 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>'),
  arrow: svg('<path d="M5 12h14M13 6l6 6-6 6"/>', 16),
};
const LOGO =
  '<svg class="logo" viewBox="0 0 32 32" width="24" height="24" aria-hidden="true"><defs><linearGradient id="lg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#818cf8"/><stop offset="1" stop-color="#4f46e5"/></linearGradient></defs><rect width="32" height="32" rx="8" fill="url(#lg)"/><path d="M9 21l7-12 7 12h-4.2L16 15.8 13.2 21z" fill="#fff"/></svg>';

const isDark = (): boolean => document.documentElement.dataset['theme'] === 'dark';
const isMac = /Mac|iPhone|iPad/.test(navigator.platform);

let spy: IntersectionObserver | undefined;

function hero(lang: Lang): string {
  const t = STRINGS[lang].hero;
  const first = pagesFor(lang)[1]?.slug ?? '';
  return `
    <section class="hero">
      <p class="hero-title">${t.title}</p>
      <p>${t.text}</p>
      <div class="install">
        <code>npm i -D shipeasy</code>
        <button class="copy-inline" type="button" data-copy="npm i -D shipeasy">${STRINGS[lang].copy}</button>
      </div>
      <div class="cta">
        <a class="btn primary" href="#/${lang}/index/install" data-jump="install">${t.start} ${ICON.arrow}</a>
        <a class="btn" href="${REPO}" target="_blank" rel="noopener noreferrer">${ICON.github} GitHub</a>
        <a class="btn ghost" href="${href(lang, first)}">${STRINGS[lang].groups.start} →</a>
      </div>
      <div class="features">
        ${t.features.map((f) => `<div class="feature"><h3>${f.title}</h3><p>${f.text}</p></div>`).join('')}
      </div>
    </section>`;
}

function view(): void {
  const { lang, slug, anchor } = parseRoute();
  const t = STRINGS[lang];
  const pages = pagesFor(lang);
  const index = Math.max(0, pages.findIndex((p) => p.slug === slug));
  const page = pages[index];
  if (!page) return;
  const prev = pages[index - 1];
  const next = pages[index + 1];
  const html = render(page.markdown, { lang, slug: page.slug, ids: page.ids, headingToPage, copyLabel: t.copy });
  const toc = headings(page.markdown)
    .map((h, i) => ({ ...h, id: page.ids[i] ?? '' }))
    .filter((h) => h.depth >= 2 && h.id !== '');

  document.documentElement.lang = lang;
  document.title = index === 0 ? `shipeasy ${t.docsSuffix}` : `${page.title} · shipeasy`;

  const nav = GROUPS.map((g) => {
    const items = g.slugs.flatMap((s) => pages.filter((p) => p.slug === s));
    if (items.length === 0) return '';
    return `<div class="group"><p class="group-title">${t.groups[g.key]}</p>${items
      .map((p) => `<a href="${href(lang, p.slug)}"${p.slug === page.slug ? ' aria-current="page"' : ''}>${p.title}</a>`)
      .join('')}</div>`;
  }).join('');

  app!.innerHTML = `
    <header class="top">
      <button class="icon menu" type="button" aria-label="${t.menu}">${ICON.menu}</button>
      <a class="brand" href="${href(lang, pages[0]?.slug ?? '')}">${LOGO}<span>shipeasy</span></a>
      <span class="spacer"></span>
      <button class="search-btn" type="button" aria-label="${t.search}">
        ${ICON.search}<span class="label">${t.search}</span><kbd>${isMac ? '⌘' : 'Ctrl'} K</kbd>
      </button>
      <select class="lang" aria-label="${t.language}">
        ${LANGS.map((l) => `<option value="${l.code}"${l.code === lang ? ' selected' : ''}>${l.label}</option>`).join('')}
      </select>
      <button class="icon theme" type="button" aria-label="${t.theme}" title="${t.theme}">${isDark() ? ICON.sun : ICON.moon}</button>
      <a class="icon gh" href="${REPO}" target="_blank" rel="noopener noreferrer" aria-label="GitHub">${ICON.github}</a>
    </header>
    <div class="backdrop"></div>
    <div class="layout">
      <nav class="side" aria-label="Docs">${nav}</nav>
      <main>
        <article>
          ${index === 0 ? hero(lang) : ''}
          <div class="content">${html}</div>
          <a class="edit" href="${REPO}/edit/main/docs/content/${lang}/${page.file}" target="_blank" rel="noopener noreferrer">${t.editPage} →</a>
        </article>
        <footer class="pager">
          ${prev ? `<a class="prev" href="${href(lang, prev.slug)}"><small>${t.previous}</small><span>← ${prev.title}</span></a>` : '<span></span>'}
          ${next ? `<a class="next" href="${href(lang, next.slug)}"><small>${t.next}</small><span>${next.title} →</span></a>` : '<span></span>'}
        </footer>
      </main>
      ${
        toc.length > 1
          ? `<aside class="toc"><p class="group-title">${t.onThisPage}</p>${toc
              .map((h) => `<a class="d${h.depth}" href="${href(lang, page.slug, h.id)}" data-id="${h.id}">${escapeHtml(h.text.replace(/[`*]/g, ''))}</a>`)
              .join('')}</aside>`
          : ''
      }
    </div>`;

  document.body.classList.remove('nav-open');
  const target = anchor ? document.getElementById(anchor) : null;
  if (target) target.scrollIntoView();
  else window.scrollTo(0, 0);
  watchHeadings();
}

/** Highlights the table-of-contents entry of the section being read. */
function watchHeadings(): void {
  spy?.disconnect();
  const links = new Map(Array.from(document.querySelectorAll<HTMLAnchorElement>('.toc a')).map((a) => [a.dataset['id'] ?? '', a]));
  if (links.size === 0) return;
  const visible = new Set<string>();
  const order = Array.from(links.keys());
  spy = new IntersectionObserver(
    (entries) => {
      for (const e of entries) (e.isIntersecting ? visible.add(e.target.id) : visible.delete(e.target.id));
      const current = order.find((id) => visible.has(id));
      if (current) for (const [id, a] of links) a.classList.toggle('active', id === current);
    },
    { rootMargin: '-64px 0px -70% 0px' },
  );
  for (const id of order) {
    const el = document.getElementById(id);
    if (el) spy.observe(el);
  }
}

// --- search dialog ---------------------------------------------------------

const dialog = document.createElement('dialog');
dialog.className = 'search';
document.body.append(dialog);
let results: ReturnType<typeof search> = [];
let active = 0;

function paintResults(): void {
  const { lang } = parseRoute();
  const t = STRINGS[lang];
  const input = dialog.querySelector<HTMLInputElement>('input');
  const query = input?.value.trim() ?? '';
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const mark = (text: string): string =>
    words.reduce(
      (html, w) => html.replace(new RegExp(`(${w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi'), '<mark>$1</mark>'),
      escapeHtml(text),
    );
  const list = dialog.querySelector('.results');
  if (!list) return;
  list.innerHTML =
    query === ''
      ? ''
      : results.length === 0
        ? `<p class="empty">${t.noResults} “${escapeHtml(query)}”</p>`
        : results
            .map(
              (r, i) => `<a class="hit${i === active ? ' active' : ''}" href="${href(lang, r.slug, r.anchor)}" data-i="${i}">
                <span class="where">${escapeHtml(r.page)}${r.heading !== r.page ? ` › ${escapeHtml(r.heading)}` : ''}</span>
                <span class="snip">${mark(r.snippet)}</span></a>`,
            )
            .join('');
  list.querySelector('.active')?.scrollIntoView({ block: 'nearest' });
}

function openSearch(): void {
  const t = STRINGS[parseRoute().lang];
  dialog.innerHTML = `<div class="box"><div class="field">${ICON.search}<input type="search" autocomplete="off" spellcheck="false" placeholder="${t.searchPlaceholder}" aria-label="${t.search}" /><kbd>Esc</kbd></div><div class="results"></div></div>`;
  results = [];
  active = 0;
  if (!dialog.open) dialog.showModal();
  dialog.querySelector('input')?.focus();
}

dialog.addEventListener('input', () => {
  results = search(parseRoute().lang, dialog.querySelector('input')?.value ?? '');
  active = 0;
  paintResults();
});
dialog.addEventListener('keydown', (event) => {
  if (event.key === 'ArrowDown' || event.key === 'ArrowUp') {
    event.preventDefault();
    if (results.length === 0) return;
    active = (active + (event.key === 'ArrowDown' ? 1 : results.length - 1)) % results.length;
    paintResults();
  } else if (event.key === 'Enter') {
    const hit = results[active];
    if (!hit) return;
    event.preventDefault();
    dialog.close();
    location.hash = href(parseRoute().lang, hit.slug, hit.anchor);
  }
});
dialog.addEventListener('click', (event) => {
  const el = event.target as HTMLElement;
  if (el === dialog || el.closest('.hit')) dialog.close(); // backdrop or a result
});
document.addEventListener('keydown', (event) => {
  const typing = /^(INPUT|TEXTAREA|SELECT)$/.test((event.target as HTMLElement).tagName);
  if (((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') || (event.key === '/' && !typing)) {
    event.preventDefault();
    openSearch();
  }
});

// --- interactions ----------------------------------------------------------

function copy(text: string, button: HTMLElement, label: string, done: string): void {
  void navigator.clipboard.writeText(text).then(() => {
    button.textContent = done;
    setTimeout(() => (button.textContent = label), 1500);
  });
}

app.addEventListener('click', (event) => {
  const el = event.target as HTMLElement;
  const lang = parseRoute().lang;
  const t = STRINGS[lang];
  if (el.closest('.menu') || el.closest('.backdrop')) {
    document.body.classList.toggle('nav-open');
  } else if (el.closest('.search-btn')) {
    openSearch();
  } else if (el.closest('.theme')) {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.dataset['theme'] = next;
    localStorage.setItem('theme', next);
    const button = el.closest('.theme');
    if (button) button.innerHTML = next === 'dark' ? ICON.sun : ICON.moon;
  } else if (el.closest('.copy')) {
    const button = el.closest<HTMLButtonElement>('.copy');
    const code = button?.parentElement?.querySelector('code')?.textContent ?? '';
    if (button) copy(code, button, t.copy, t.copied);
  } else if (el.closest('.copy-inline')) {
    const button = el.closest<HTMLButtonElement>('.copy-inline');
    if (button) copy(button.dataset['copy'] ?? '', button, t.copy, t.copied);
  } else if (el.closest('[data-jump]')) {
    event.preventDefault();
    document.getElementById('install')?.scrollIntoView({ behavior: 'smooth' });
  } else if (el.closest('.side a')) {
    document.body.classList.remove('nav-open');
  }
});

app.addEventListener('change', (event) => {
  const select = (event.target as HTMLElement).closest<HTMLSelectElement>('.lang');
  if (!select || !isLang(select.value)) return;
  localStorage.setItem('lang', select.value);
  const { slug } = parseRoute();
  location.hash = `#/${select.value}/${slug ?? ''}`;
});

window.addEventListener('hashchange', view);
if (!location.hash) history.replaceState(null, '', `#/${initialLang() ?? DEFAULT_LANG}/`);
view();
initAnalytics();
