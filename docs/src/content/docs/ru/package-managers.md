---
title: "pnpm и npm"
description: "shipeasy определяет, чем публиковать пакет (опция packageManager, по умолчанию auto):"
---

shipeasy определяет, чем публиковать пакет (опция `packageManager`, по умолчанию `auto`):

1. поле `"packageManager"` в `package.json` (`pnpm@9.1.0`),
2. иначе файл `pnpm-lock.yaml` рядом с ним,
3. иначе npm.

Принудительно задать можно через `"packageManager": "pnpm"` в конфиге.

| | npm | pnpm |
| --- | --- | --- |
| Команда публикации | `npm publish` | `pnpm publish --no-git-checks` |
| Обновление версии в lock-файле | `package-lock.json` | не требуется (в lock-файле pnpm нет версии пакета) |

`--no-git-checks` добавляется потому, что иначе pnpm откажется публиковать, если ветка не синхронизирована с remote; shipeasy уже выполнил собственные предварительные проверки и сделал пуш.

dist-tag (`--tag`) и `npm.access` (`public`/`restricted`, нужен при первой публикации пакета со scope) работают с обоими менеджерами. Хуки — это обычные shell-команды, так что используйте любой удобный вариант: `"beforeBump": ["pnpm test"]`.
