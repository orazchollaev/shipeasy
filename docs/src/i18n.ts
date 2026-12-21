export const LANGS = [
  { code: 'en', label: 'English' },
  { code: 'tr', label: 'Türkçe' },
  { code: 'ru', label: 'Русский' },
  { code: 'es', label: 'Español' },
  { code: 'de', label: 'Deutsch' },
] as const;

export type Lang = (typeof LANGS)[number]['code'];
export const DEFAULT_LANG: Lang = 'en';

export const isLang = (value: string | undefined): value is Lang => LANGS.some((l) => l.code === value);

export interface Feature {
  readonly title: string;
  readonly text: string;
}

export interface Strings {
  readonly previous: string;
  readonly next: string;
  readonly copy: string;
  readonly copied: string;
  readonly menu: string;
  readonly theme: string;
  readonly language: string;
  readonly docsSuffix: string;
  readonly search: string;
  readonly searchPlaceholder: string;
  readonly noResults: string;
  readonly onThisPage: string;
  readonly editPage: string;
  readonly groups: { readonly start: string; readonly guides: string; readonly reference: string };
  readonly hero: {
    readonly title: string;
    readonly text: string;
    readonly start: string;
    readonly features: readonly Feature[];
  };
}

export const STRINGS: Readonly<Record<Lang, Strings>> = {
  en: {
    previous: 'Previous',
    next: 'Next',
    copy: 'Copy',
    copied: 'Copied',
    menu: 'Menu',
    theme: 'Toggle theme',
    language: 'Language',
    docsSuffix: 'docs',
    search: 'Search',
    searchPlaceholder: 'Search the docs…',
    noResults: 'No results for',
    onThisPage: 'On this page',
    editPage: 'Edit this page on GitHub',
    groups: { start: 'Getting started', guides: 'Guides', reference: 'Reference' },
    hero: {
      title: 'Release in one command',
      text: 'Zero-dependency, type-safe release automation for npm, pnpm and Go: bump, changelog, git tag, push and publish.',
      start: 'Get started',
      features: [
        { title: 'Conventional commits', text: 'The next version and the changelog come straight from your commit history.' },
        { title: 'Dry run first', text: 'See every step and the changelog before anything changes.' },
        { title: 'Zero dependencies', text: 'Tiny, fast and type-safe. Nothing to audit but shipeasy itself.' },
        { title: 'Monorepo ready', text: 'Each workspace package gets its own version, tag and changelog.' },
      ],
    },
  },
  tr: {
    previous: 'Önceki',
    next: 'Sonraki',
    copy: 'Kopyala',
    copied: 'Kopyalandı',
    menu: 'Menü',
    theme: 'Temayı değiştir',
    language: 'Dil',
    docsSuffix: 'dokümantasyon',
    search: 'Ara',
    searchPlaceholder: 'Dokümanlarda ara…',
    noResults: 'Sonuç bulunamadı:',
    onThisPage: 'Bu sayfada',
    editPage: "Bu sayfayı GitHub'da düzenle",
    groups: { start: 'Başlarken', guides: 'Rehberler', reference: 'Referans' },
    hero: {
      title: 'Tek komutla release',
      text: "npm ve pnpm için sıfır bağımlılıklı, tip güvenli release otomasyonu: sürüm, changelog, git tag, push ve publish.",
      start: 'Başla',
      features: [
        { title: 'Conventional commit', text: 'Sonraki sürüm ve changelog doğrudan commit geçmişinden çıkar.' },
        { title: 'Önce dry run', text: 'Bir şey değişmeden önce tüm adımları ve changelog’u gör.' },
        { title: 'Sıfır bağımlılık', text: 'Küçük, hızlı ve tip güvenli. Denetlenecek tek şey shipeasy.' },
        { title: 'Monorepo desteği', text: 'Her workspace paketinin kendi sürümü, tag’i ve changelog’u olur.' },
      ],
    },
  },
  ru: {
    previous: 'Назад',
    next: 'Далее',
    copy: 'Копировать',
    copied: 'Скопировано',
    menu: 'Меню',
    theme: 'Сменить тему',
    language: 'Язык',
    docsSuffix: 'документация',
    search: 'Поиск',
    searchPlaceholder: 'Поиск по документации…',
    noResults: 'Ничего не найдено:',
    onThisPage: 'На этой странице',
    editPage: 'Изменить страницу на GitHub',
    groups: { start: 'Начало работы', guides: 'Руководства', reference: 'Справочник' },
    hero: {
      title: 'Релиз одной командой',
      text: 'Типобезопасная автоматизация релизов для npm и pnpm без зависимостей: версия, changelog, git-тег, push и публикация.',
      start: 'Начать',
      features: [
        { title: 'Conventional commits', text: 'Следующая версия и changelog берутся прямо из истории коммитов.' },
        { title: 'Сначала dry run', text: 'Посмотрите все шаги и changelog, пока ничего не изменилось.' },
        { title: 'Без зависимостей', text: 'Маленький, быстрый и типобезопасный. Проверять нужно только shipeasy.' },
        { title: 'Поддержка монорепо', text: 'У каждого пакета свои версия, тег и changelog.' },
      ],
    },
  },
  es: {
    previous: 'Anterior',
    next: 'Siguiente',
    copy: 'Copiar',
    copied: 'Copiado',
    menu: 'Menú',
    theme: 'Cambiar tema',
    language: 'Idioma',
    docsSuffix: 'documentación',
    search: 'Buscar',
    searchPlaceholder: 'Buscar en la documentación…',
    noResults: 'Sin resultados para',
    onThisPage: 'En esta página',
    editPage: 'Editar esta página en GitHub',
    groups: { start: 'Primeros pasos', guides: 'Guías', reference: 'Referencia' },
    hero: {
      title: 'Publica con un solo comando',
      text: 'Automatización de releases sin dependencias y con tipos para npm y pnpm: versión, changelog, etiqueta git, push y publicación.',
      start: 'Empezar',
      features: [
        { title: 'Conventional commits', text: 'La siguiente versión y el changelog salen directamente del historial de commits.' },
        { title: 'Primero un dry run', text: 'Mira cada paso y el changelog antes de que cambie nada.' },
        { title: 'Cero dependencias', text: 'Pequeño, rápido y con tipos. Solo hay que auditar shipeasy.' },
        { title: 'Listo para monorepos', text: 'Cada paquete tiene su propia versión, etiqueta y changelog.' },
      ],
    },
  },
  de: {
    previous: 'Zurück',
    next: 'Weiter',
    copy: 'Kopieren',
    copied: 'Kopiert',
    menu: 'Menü',
    theme: 'Design wechseln',
    language: 'Sprache',
    docsSuffix: 'Dokumentation',
    search: 'Suchen',
    searchPlaceholder: 'Dokumentation durchsuchen…',
    noResults: 'Keine Ergebnisse für',
    onThisPage: 'Auf dieser Seite',
    editPage: 'Diese Seite auf GitHub bearbeiten',
    groups: { start: 'Erste Schritte', guides: 'Anleitungen', reference: 'Referenz' },
    hero: {
      title: 'Release mit einem Befehl',
      text: 'Typsichere Release-Automatisierung für npm und pnpm ohne Abhängigkeiten: Version, Changelog, Git-Tag, Push und Veröffentlichung.',
      start: 'Loslegen',
      features: [
        { title: 'Conventional Commits', text: 'Die nächste Version und das Changelog ergeben sich aus der Commit-Historie.' },
        { title: 'Erst ein Dry Run', text: 'Sieh jeden Schritt und das Changelog, bevor sich etwas ändert.' },
        { title: 'Keine Abhängigkeiten', text: 'Klein, schnell und typsicher. Nur shipeasy selbst muss geprüft werden.' },
        { title: 'Monorepo-fähig', text: 'Jedes Workspace-Paket bekommt eigene Version, eigenen Tag und eigenes Changelog.' },
      ],
    },
  },
};

/** Sidebar groups: which page slugs belong to which section. */
export const GROUPS: readonly { readonly key: keyof Strings['groups']; readonly slugs: readonly string[] }[] = [
  { key: 'start', slugs: ['index', 'how-it-works', 'init'] },
  { key: 'guides', slugs: ['changelog', 'github-releases', 'monorepos', 'go', 'package-managers', 'hooks'] },
  { key: 'reference', slugs: ['cli', 'configuration', 'api'] },
];

/** Stored choice, else the browser language, else English. */
export function initialLang(): Lang {
  const stored = localStorage.getItem('lang') ?? undefined;
  if (isLang(stored)) return stored;
  for (const tag of navigator.languages ?? [navigator.language]) {
    const code = tag.slice(0, 2).toLowerCase();
    if (isLang(code)) return code;
  }
  return DEFAULT_LANG;
}
