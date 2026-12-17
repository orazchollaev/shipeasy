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

export interface Strings {
  readonly previous: string;
  readonly next: string;
  readonly copy: string;
  readonly copied: string;
  readonly menu: string;
  readonly theme: string;
  readonly language: string;
  readonly docsSuffix: string;
}

export const STRINGS: Readonly<Record<Lang, Strings>> = {
  en: { previous: 'Previous', next: 'Next', copy: 'Copy', copied: 'Copied', menu: 'Menu', theme: 'Toggle theme', language: 'Language', docsSuffix: 'docs' },
  tr: { previous: 'Önceki', next: 'Sonraki', copy: 'Kopyala', copied: 'Kopyalandı', menu: 'Menü', theme: 'Temayı değiştir', language: 'Dil', docsSuffix: 'dokümantasyon' },
  ru: { previous: 'Назад', next: 'Далее', copy: 'Копировать', copied: 'Скопировано', menu: 'Меню', theme: 'Сменить тему', language: 'Язык', docsSuffix: 'документация' },
  es: { previous: 'Anterior', next: 'Siguiente', copy: 'Copiar', copied: 'Copiado', menu: 'Menú', theme: 'Cambiar tema', language: 'Idioma', docsSuffix: 'documentación' },
  de: { previous: 'Zurück', next: 'Weiter', copy: 'Kopieren', copied: 'Kopiert', menu: 'Menü', theme: 'Design wechseln', language: 'Sprache', docsSuffix: 'Dokumentation' },
};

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
