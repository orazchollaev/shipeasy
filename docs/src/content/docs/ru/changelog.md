---
title: "Changelog"
description: "По умолчанию каждый релиз добавляет новый раздел в начало CHANGELOG.md; он формируется из коммитов с момента предыдущего тега. Если файла нет, он создаётся…"
---

**По умолчанию каждый релиз добавляет новый раздел в начало `CHANGELOG.md`**; он формируется из коммитов с момента предыдущего тега. Если файла нет, он создаётся; старые разделы никогда не изменяются. Changelog попадает в тот же коммит, что и повышение версии.

Пример результата:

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

Что попадает в раздел: сначала breaking changes, затем каждый тип из `changelog.sections`, затем «Other Changes» для коммитов не в формате conventional (merge-коммиты пропускаются). Типы, которых нет в списке (по умолчанию `chore`, `test`, `ci`, `build`, `style`), не включаются.

Всё настраивается в разделе `changelog`:

```jsonc
{
  "changelog": {
    "enabled": true,                  // false = вообще не трогать changelog
    "file": "CHANGELOG.md",           // например, "docs/HISTORY.md"
    "header": "# Changelog",          // используется при создании файла
    "heading": "## [${version}](https://github.com/me/repo/compare/${previousTag}...${tagName}) (${date})",
    "sections": [                     // порядок = порядок в файле; типы вне списка скрыты
      { "type": "feat",     "title": "✨ Features" },
      { "type": "fix",      "title": "🐛 Fixes" },
      { "type": "perf",     "title": "Performance" },
      { "type": "chore",    "title": "Maintenance" }
    ],
    "breakingTitle": "⚠ BREAKING CHANGES",
    "otherTitle": false,              // false = не включать коммиты не в формате conventional
    "showHash": true,
    "commitUrl": "https://github.com/me/repo/commit/${hash}"   // превращает хеши в ссылки
  }
}
```

Переменные в `heading`: `${version}`, `${date}` (YYYY-MM-DD), `${tagName}`, `${previousVersion}`, `${previousTag}`. В `commitUrl`: `${hash}`, `${shortHash}`.

Чтобы отключить для одного запуска: `shipeasy --no-changelog`.
