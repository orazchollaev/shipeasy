// @ts-check
import { defineConfig } from 'astro/config';
import starlight from '@astrojs/starlight';

const site = 'https://shipeasy.web.app';
const repo = 'https://github.com/orazchollaev/shipeasy';

/**
 * Group labels in every language.
 * @param {string} en @param {string} tr @param {string} ru @param {string} es @param {string} de
 */
const group = (en, tr, ru, es, de) => ({ label: en, translations: { tr, ru, es, de } });

export default defineConfig({
  site,
  trailingSlash: 'always',
  vite: {
    // Firebase web config lives in docs/.env.production as VITE_FIREBASE_* (public by design).
    envPrefix: ['PUBLIC_', 'VITE_FIREBASE_'],
  },
  integrations: [
    starlight({
      title: 'shipeasy',
      description:
        'Zero-dependency, type-safe release automation for npm, Go, Rust, Python and Java: bump, changelog, git tag, push and publish in one command.',
      logo: {
        light: './src/assets/logo.svg',
        dark: './src/assets/logo-reversed.svg',
        alt: 'shipeasy',
        replacesTitle: true,
      },
      favicon: '/favicon.svg',
      social: [{ icon: 'github', label: 'GitHub', href: repo }],
      editLink: { baseUrl: `${repo}/edit/main/docs/` },
      lastUpdated: true,
      defaultLocale: 'root',
      locales: {
        root: { label: 'English', lang: 'en' },
        tr: { label: 'Türkçe', lang: 'tr' },
        ru: { label: 'Русский', lang: 'ru' },
        es: { label: 'Español', lang: 'es' },
        de: { label: 'Deutsch', lang: 'de' },
      },
      sidebar: [
        {
          ...group('Getting started', 'Başlarken', 'Начало работы', 'Primeros pasos', 'Erste Schritte'),
          items: ['getting-started', 'how-it-works', 'init', 'comparison', 'migrate-from-release-it'],
        },
        {
          ...group('Guides', 'Rehberler', 'Руководства', 'Guías', 'Anleitungen'),
          items: ['changelog', 'github-releases', 'monorepos', 'mobile', 'go', 'languages', 'recovery', 'package-managers', 'hooks'],
        },
        {
          ...group('Reference', 'Referans', 'Справочник', 'Referencia', 'Referenz'),
          items: ['cli', 'configuration', 'api', 'releases'],
        },
      ],
      customCss: ['@fontsource-variable/onest', './src/styles/custom.css'],
      components: { Head: './src/components/Head.astro', SiteTitle: './src/components/SiteTitle.astro' },
      head: [
        { tag: 'meta', attrs: { property: 'og:image', content: `${site}/og.png` } },
        { tag: 'meta', attrs: { property: 'og:image:width', content: '1200' } },
        { tag: 'meta', attrs: { property: 'og:image:height', content: '630' } },
        { tag: 'meta', attrs: { property: 'og:site_name', content: 'shipeasy' } },
        { tag: 'meta', attrs: { name: 'twitter:image', content: `${site}/og.png` } },
        { tag: 'meta', attrs: { property: 'og:image:alt', content: 'shipeasy: release in one command' } },
        { tag: 'meta', attrs: { name: 'theme-color', content: '#0b1538' } },
        { tag: 'link', attrs: { rel: 'icon', href: '/favicon-32.png', type: 'image/png', sizes: '32x32' } },
        { tag: 'link', attrs: { rel: 'apple-touch-icon', href: '/apple-touch-icon.png' } },
        {
          tag: 'script',
          attrs: { type: 'application/ld+json' },
          content: JSON.stringify({
            '@context': 'https://schema.org',
            '@type': 'SoftwareApplication',
            name: 'shipeasy',
            url: site,
            applicationCategory: 'DeveloperApplication',
            operatingSystem: 'Windows, macOS, Linux',
            description:
              'Zero-dependency, type-safe release automation for npm, Go, Rust, Python and Java: bump, changelog, git tag, push and publish in one command.',
            codeRepository: repo,
            offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
          }),
        },
      ],
    }),
  ],
});
