---
title: "Changelog"
description: "Standardmäßig fügt jedes Release oben in CHANGELOG.md einen neuen Abschnitt hinzu, erstellt aus den Commits seit dem vorherigen Tag. Die Datei wird angelegt…"
---

**Standardmäßig fügt jedes Release oben in `CHANGELOG.md` einen neuen Abschnitt hinzu**, erstellt aus den Commits seit dem vorherigen Tag. Die Datei wird angelegt, falls sie nicht existiert; ältere Abschnitte bleiben unangetastet. Der Changelog wird zusammen mit der Versionserhöhung committet.

Beispielausgabe:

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

Was aufgenommen wird: zuerst Breaking Changes, dann jeder in `changelog.sections` aufgeführte Typ, danach „Other Changes“ für Commits, die nicht dem Conventional-Format folgen (Merge-Commits werden übersprungen). Nicht aufgeführte Typen (standardmäßig `chore`, `test`, `ci`, `build`, `style`) bleiben draußen.

Alles lässt sich unter `changelog` konfigurieren:

```jsonc
{
  "changelog": {
    "enabled": true,                  // false = Changelog nie anfassen
    "file": "CHANGELOG.md",           // z. B. "docs/HISTORY.md"
    "header": "# Changelog",          // wird beim Anlegen der Datei verwendet
    "heading": "## [${version}](https://github.com/me/repo/compare/${previousTag}...${tagName}) (${date})",
    "sections": [                     // Reihenfolge = Reihenfolge in der Datei; nicht aufgeführte Typen werden ausgeblendet
      { "type": "feat",     "title": "✨ Features" },
      { "type": "fix",      "title": "🐛 Fixes" },
      { "type": "perf",     "title": "Performance" },
      { "type": "chore",    "title": "Maintenance" }
    ],
    "breakingTitle": "⚠ BREAKING CHANGES",
    "otherTitle": false,              // false = Commits ohne Conventional-Format auslassen
    "showHash": true,
    "commitUrl": "https://github.com/me/repo/commit/${hash}"   // macht Hashes zu Links
  }
}
```

Verfügbare Variablen in `heading`: `${version}`, `${date}` (YYYY-MM-DD), `${tagName}`, `${previousVersion}`, `${previousTag}`. In `commitUrl`: `${hash}`, `${shortHash}`.

Oder für einen einzelnen Lauf abschalten: `shipeasy --no-changelog`.
