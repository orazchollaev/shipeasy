---
title: "Changelog"
description: "De forma predeterminada, cada release añade una sección nueva al principio de CHANGELOG.md, creada a partir de los commits desde el tag anterior. El archivo…"
---

**De forma predeterminada, cada release añade una sección nueva al principio de `CHANGELOG.md`**, creada a partir de los commits desde el tag anterior. El archivo se crea si no existe; las secciones anteriores nunca se tocan. El changelog se incluye en el mismo commit que el cambio de versión.

Ejemplo de salida:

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

Qué se incluye: primero los breaking changes, luego cada tipo indicado en `changelog.sections` y, por último, "Other Changes" para los commits que no siguen conventional commits (los merge commits se omiten). Los tipos que no aparecen en la lista (`chore`, `test`, `ci`, `build` y `style` por defecto) quedan fuera.

Todo se configura en `changelog`:

```jsonc
{
  "changelog": {
    "enabled": true,                  // false = no tocar nunca el changelog
    "file": "CHANGELOG.md",           // p. ej. "docs/HISTORY.md"
    "header": "# Changelog",          // se usa al crear el archivo
    "heading": "## [${version}](https://github.com/me/repo/compare/${previousTag}...${tagName}) (${date})",
    "sections": [                     // orden = orden en el archivo; los tipos no listados se ocultan
      { "type": "feat",     "title": "✨ Features" },
      { "type": "fix",      "title": "🐛 Fixes" },
      { "type": "perf",     "title": "Performance" },
      { "type": "chore",    "title": "Maintenance" }
    ],
    "breakingTitle": "⚠ BREAKING CHANGES",
    "otherTitle": false,              // false = excluir los commits que no son conventional
    "showHash": true,
    "commitUrl": "https://github.com/me/repo/commit/${hash}"   // convierte los hashes en enlaces
  }
}
```

Variables disponibles en `heading`: `${version}`, `${date}` (YYYY-MM-DD), `${tagName}`, `${previousVersion}`, `${previousTag}`. En `commitUrl`: `${hash}`, `${shortHash}`.

O desactívalo para una sola ejecución: `shipeasy --no-changelog`.
