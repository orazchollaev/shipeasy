import './styles.css';
import { createRenderer, indexHeadings } from './markdown.ts';
import { home, pages } from './pages.ts';

const app = document.querySelector<HTMLDivElement>('#app');
if (!app) throw new Error('#app not found');

const headingToPage = indexHeadings(pages);

/** `#/slug` or `#/slug/heading-id` */
function parseRoute(hash: string): { slug: string; anchor: string | undefined } {
  const [, slug, anchor] = /^#\/([^/]+)(?:\/(.+))?$/.exec(hash) ?? [];
  return { slug: pages.some((p) => p.slug === slug) ? (slug as string) : home.slug, anchor };
}

function render(): void {
  const { slug, anchor } = parseRoute(location.hash);
  const index = Math.max(0, pages.findIndex((p) => p.slug === slug));
  const page = pages[index] ?? home;
  const prev = pages[index - 1];
  const next = pages[index + 1];
  const html = createRenderer(headingToPage, page.slug).parse(page.markdown) as string;

  app!.innerHTML = `
    <header class="top">
      <button class="menu" type="button" aria-label="Toggle navigation">☰</button>
      <a class="brand" href="#/${home.slug}"><span class="logo"></span>shipeasy</a>
      <a class="gh" href="https://github.com/shiftfndev-stack/shipeasy" target="_blank" rel="noopener noreferrer">GitHub</a>
      <a class="gh" href="https://www.npmjs.com/package/shipeasy" target="_blank" rel="noopener noreferrer">npm</a>
    </header>
    <nav class="side" aria-label="Documentation">
      ${pages
        .map((p) => `<a href="#/${p.slug}"${p.slug === page.slug ? ' aria-current="page"' : ''}>${p.title}</a>`)
        .join('')}
    </nav>
    <main class="content">
      <article>${html}</article>
      <footer class="pager">
        ${prev ? `<a class="prev" href="#/${prev.slug}"><small>Previous</small>${prev.title}</a>` : '<span></span>'}
        ${next ? `<a class="next" href="#/${next.slug}"><small>Next</small>${next.title}</a>` : '<span></span>'}
      </footer>
    </main>`;

  document.title = page.slug === home.slug ? 'shipeasy docs' : `${page.title} · shipeasy docs`;
  document.body.classList.remove('nav-open');
  const target = anchor ? document.getElementById(anchor) : null;
  if (target) target.scrollIntoView();
  else window.scrollTo(0, 0);
}

app.addEventListener('click', (event) => {
  const el = event.target as HTMLElement;
  if (el.closest('.menu')) {
    document.body.classList.toggle('nav-open');
    return;
  }
  const copy = el.closest<HTMLButtonElement>('.copy');
  if (copy) {
    const code = copy.parentElement?.querySelector('code')?.textContent ?? '';
    void navigator.clipboard.writeText(code).then(() => {
      copy.textContent = 'Copied';
      setTimeout(() => (copy.textContent = 'Copy'), 1500);
    });
  }
});

window.addEventListener('hashchange', render);
render();
