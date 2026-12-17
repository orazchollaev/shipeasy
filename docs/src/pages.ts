export interface Page {
  readonly slug: string;
  readonly title: string;
  readonly markdown: string;
}

const files = import.meta.glob<string>('../content/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Pages in file-name order (`01-index.md`, `02-...`); the slug is the name without the number. */
export const pages: readonly Page[] = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([path, markdown]) => {
    const slug = /\/\d+-([^/]+)\.md$/.exec(path)?.[1] ?? path;
    const title = /^# (.+)$/m.exec(markdown)?.[1] ?? slug;
    return { slug, title, markdown };
  });

export const home: Page = pages[0] ?? { slug: 'index', title: 'shipeasy', markdown: '# shipeasy' };
