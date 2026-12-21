import './styles.css';
import { initAnalytics } from './analytics.ts';
import { DEFAULT_LANG, LANGS, STRINGS, initialLang, isLang, type Lang } from './i18n.ts';
import { render } from './markdown.ts';
import { headingToPage, pagesFor } from './pages.ts';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app not found');

/** `#/<lang>/<slug>/<heading-id>`; lang and heading are optional. */
function parseRoute(): { lang: Lang; slug: string | undefined; anchor: string | undefined } {
  const [first, second, third] = location.hash.replace(/^#\/?/, '').split('/');
  if (isLang(first)) return { lang: first, slug: second, anchor: third };
  return { lang: initialLang(), slug: first, anchor: second };
}

const href = (lang: Lang, slug: string): string => `#/${lang}/${slug}`;

const ICON = {
  sun: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>',
};

const isDark = (): boolean => document.documentElement.dataset['theme'] === 'dark';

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

  document.documentElement.lang = lang;
  document.title = index === 0 ? `shipeasy ${t.docsSuffix}` : `${page.title} · shipeasy`;

  app!.innerHTML = `
    <header class="top">
      <button class="menu" type="button" aria-label="${t.menu}">${t.menu}</button>
      <a class="brand" href="${href(lang, pages[0]?.slug ?? '')}">shipeasy</a>
      <span class="spacer"></span>
      <select class="lang" aria-label="${t.language}">
        ${LANGS.map((l) => `<option value="${l.code}"${l.code === lang ? ' selected' : ''}>${l.label}</option>`).join('')}
      </select>
      <button class="theme" type="button" aria-label="${t.theme}" title="${t.theme}">${isDark() ? ICON.sun : ICON.moon}</button>
      <a class="ext" href="https://github.com/shiftfndev-stack/shipeasy" target="_blank" rel="noopener noreferrer">GitHub</a>
    </header>
    <div class="layout">
      <nav class="side">
        ${pages.map((p) => `<a href="${href(lang, p.slug)}"${p.slug === page.slug ? ' aria-current="page"' : ''}>${p.title}</a>`).join('')}
      </nav>
      <main>
        <article>${html}</article>
        <footer class="pager">
          ${prev ? `<a href="${href(lang, prev.slug)}">← ${prev.title}</a>` : '<span></span>'}
          ${next ? `<a href="${href(lang, next.slug)}">${next.title} →</a>` : '<span></span>'}
        </footer>
      </main>
    </div>`;

  document.body.classList.remove('nav-open');
  const target = anchor ? document.getElementById(anchor) : null;
  if (target) target.scrollIntoView();
  else window.scrollTo(0, 0);
}

app.addEventListener('click', (event) => {
  const el = event.target as HTMLElement;
  if (el.closest('.menu')) {
    document.body.classList.toggle('nav-open');
  } else if (el.closest('.theme')) {
    const next = isDark() ? 'light' : 'dark';
    document.documentElement.dataset['theme'] = next;
    localStorage.setItem('theme', next);
    const button = el.closest('.theme');
    if (button) button.innerHTML = next === 'dark' ? ICON.sun : ICON.moon;
  } else if (el.closest('.copy')) {
    const button = el.closest<HTMLButtonElement>('.copy');
    const code = button?.parentElement?.querySelector('code')?.textContent ?? '';
    const t = STRINGS[parseRoute().lang];
    void navigator.clipboard.writeText(code).then(() => {
      if (!button) return;
      button.textContent = t.copied;
      setTimeout(() => (button.textContent = t.copy), 1500);
    });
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
