---
title: "Changelog"
description: "Varsayılan olarak her release, CHANGELOG.md dosyasının en üstüne yeni bir bölüm ekler; bölüm bir önceki tag'den beri yapılan commit'lerden üretilir. Dosya…"
---

**Varsayılan olarak her release, `CHANGELOG.md` dosyasının en üstüne yeni bir bölüm ekler**; bölüm bir önceki tag'den beri yapılan commit'lerden üretilir. Dosya yoksa oluşturulur, eski bölümlere asla dokunulmaz. Changelog, sürüm değişikliğiyle aynı commit'e dahil edilir.

Örnek çıktı:

```md
# Changelog

## 1.1.0 (2026-03-04)

### BREAKING CHANGES

- **config:** rename `foo` to `bar` (a1b2c3d)

### Features

- **core:** add widgets (e4f5a6b)

### Bug Fixes

- handle nulls (c7d8e9f)

## 1.0.0 (2026-01-02)
...
```

Neler yer alır: önce breaking change'ler, sonra `changelog.sections` içinde listelenen her tip, ardından conventional olmayan commit'ler için "Other Changes" (merge commit'leri atlanır). Listelenmeyen tipler (varsayılan olarak `chore`, `test`, `ci`, `build`, `style`) dışarıda kalır.

Her şey `changelog` altından ayarlanabilir:

```jsonc
{
  "changelog": {
    "enabled": true,                  // false = changelog'a hiç dokunma
    "file": "CHANGELOG.md",           // ör. "docs/HISTORY.md"
    "header": "# Changelog",          // dosya oluşturulurken kullanılır
    "heading": "## [${version}](https://github.com/me/repo/compare/${previousTag}...${tagName}) (${date})",
    "sections": [                     // sıra = dosyadaki sıra; listelenmeyen tipler gizlenir
      { "type": "feat",     "title": "✨ Features" },
      { "type": "fix",      "title": "🐛 Fixes" },
      { "type": "perf",     "title": "Performance" },
      { "type": "chore",    "title": "Maintenance" }
    ],
    "breakingTitle": "⚠ BREAKING CHANGES",
    "otherTitle": false,              // false = conventional olmayan commit'leri alma
    "showHash": true,
    "commitUrl": "https://github.com/me/repo/commit/${hash}"   // hash'leri link yapar
  }
}
```

`heading` içinde kullanılabilen değişkenler: `${version}`, `${date}` (YYYY-MM-DD), `${tagName}`, `${previousVersion}`, `${previousTag}`. `commitUrl` içinde: `${hash}`, `${shortHash}`.

Tek bir çalıştırma için kapatmak istersen: `shipeasy --no-changelog`.
