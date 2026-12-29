---
title: "Менеджеры пакетов JavaScript"
description: "shipeasy определяет, чем публиковать пакет: npm, pnpm, Yarn или Bun (опция packageManager, по умолчанию auto)."
---

shipeasy определяет, чем публиковать пакет (опция `packageManager`, по умолчанию `auto`):

1. поле `"packageManager"` в `package.json` (`pnpm@9.1.0`),
2. иначе lock-файл: `pnpm-lock.yaml`, `bun.lock` или `.yarnrc.yml`,
3. иначе то же самое в папках выше, до корня репозитория (монорепозитории),
4. иначе npm.

Принудительно задать можно через `"packageManager": "pnpm"` в конфиге.

| | npm | pnpm |
| --- | --- | --- |
| Команда публикации | `npm publish` | `pnpm publish --no-git-checks` |
| Обновление версии в lock-файле | `package-lock.json` | не требуется (в lock-файле pnpm нет версии пакета) |

**Yarn** 2 и новее публикует через `yarn npm publish`, **Bun** — через `bun publish`. Проекты на Yarn 1 публикуются через `npm publish`.

`--no-git-checks` добавляется потому, что иначе pnpm откажется публиковать, если ветка не синхронизирована с remote; shipeasy уже выполнил собственные предварительные проверки и сделал пуш.

dist-tag (`--tag`) и `npm.access` (`public`/`restricted`, нужен при первой публикации пакета со scope) работают со всеми менеджерами. Хуки — это обычные shell-команды, так что используйте любой удобный вариант: `"beforeBump": ["pnpm test"]`.
