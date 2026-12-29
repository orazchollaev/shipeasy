---
title: "Переход с release-it"
description: "Как перевести проект с release-it на shipeasy: соответствие опций, хуков и команд, сохранение имён тегов и отличия в работе."
---

Для большинства npm-пакетов переход сводится к одному файлу конфигурации. Ваши теги и `CHANGELOG.md` остаются как есть; shipeasy добавляет новые разделы сверху. К тому же устанавливается [1 пакет вместо 151](/ru/comparison/#размер-установки).

## Сначала проверьте

Оставайтесь на release-it, если вам нужно что-то из этого списка: в shipeasy замены нет.

- релизы в GitLab
- плагины release-it, кроме `@release-it/conventional-changelog`
- файлы, прикреплённые к релизу на GitHub (`github.assets`)
- публикация из подпапки (`npm.publishPath`) или дополнительные аргументы (`npm.publishArgs`), кроме `--access`
- публикация через Yarn или Bun

## Шаги

1. Замените пакеты:

   ```sh
   npm uninstall release-it @release-it/conventional-changelog
   npm install --save-dev shipeasy
   ```

2. Создайте конфигурацию. `init` определит ваши скрипты, ветку и remote на GitHub:

   ```sh
   npx shipeasy init
   ```

3. Посмотрите теги командой `git tag`. **Если они без `v` (`1.4.0`, а не `v1.4.0`), задайте имя тега**:

   ```json
   { "git": { "tagName": "${version}" } }
   ```

   Иначе shipeasy будет искать теги `v*`, не найдёт их и внесёт всю историю в следующий раздел changelog.

4. Перенесите остальные настройки по таблицам ниже, затем удалите `.release-it.json` (или ключ `release-it` в `package.json`).

5. Измените скрипт на `"release": "shipeasy"`, сделайте коммит и посмотрите предварительный вывод:

   ```sh
   npm run release -- --dry-run
   ```

   Перед первым настоящим релизом проверьте версию, имя тега и список коммитов.

## Пример

Было, `.release-it.json`:

```json
{
  "git": {
    "commitMessage": "chore: release v${version}",
    "requireBranch": "main"
  },
  "github": { "release": true },
  "hooks": { "before:init": ["npm test"], "after:bump": "npm run build" },
  "plugins": {
    "@release-it/conventional-changelog": {
      "preset": "conventionalcommits",
      "infile": "CHANGELOG.md"
    }
  }
}
```

Стало, `.shipeasy.json`:

```json
{
  "$schema": "https://shipeasy.web.app/schema.json",
  "git": {
    "commitMessage": "chore: release v${version}",
    "requireBranch": "main"
  },
  "github": { "release": true },
  "hooks": { "beforeBump": ["npm test"], "afterBump": ["npm run build"] }
}
```

Для changelog плагин не нужен, он включён по умолчанию.

## Опции

| release-it | shipeasy |
| --- | --- |
| `git.commitMessage`, `git.tagName`, `git.tagAnnotation` | те же имена |
| `git.commit`, `git.tag`, `git.push`, `git.requireBranch` | те же имена; `requireBranch` принимает одну ветку |
| `git.requireCleanWorkingDir` | `git.requireCleanDir` |
| `npm.publish`, `npm.tag` | те же имена |
| `npm.publishArgs: ["--access public"]` | `npm.access: "public"` |
| `npm.publishPackageManager` | `packageManager` (`npm`, `pnpm`, `yarn`, `bun`, по умолчанию определяется сам) |
| `github.release`, `github.draft`, `github.releaseName` | те же имена |
| `github.releaseNotes` | `github.notes`, текстовый шаблон вместо команды |
| `github.tokenRef` | `github.tokenEnv` |
| `github.web` | не нужно: без токена браузер откроется сам |
| conventional-changelog `infile`, `header` | `changelog.file`, `changelog.header` |
| conventional-changelog `preset.types` | `changelog.sections` |

Тексты по умолчанию отличаются. Чтобы сохранить тексты release-it, задайте для `git.commitMessage` и `github.releaseName` значение `"Release ${version}"`. Для заголовков со ссылкой на diff используйте [`changelog.heading`](/ru/changelog/).

## Хуки

| release-it | shipeasy |
| --- | --- |
| `before:init`, `before:bump` | `hooks.beforeBump` |
| `after:bump`, `before:release` | `hooks.afterBump` |
| `after:release` | `hooks.afterRelease` |
| хуки вокруг отдельного плагина, например `after:git:release` | нет |

Хуки всегда задаются массивом. Доступны `${version}`, `${latestVersion}`, `${name}` и `${tagName}`; `${changelog}` и `${repo.*}` недоступны.

## Команды

| release-it | shipeasy |
| --- | --- |
| `release-it` | `shipeasy` |
| `release-it minor`, `release-it 2.0.0` | `shipeasy minor`, `shipeasy 2.0.0` |
| `release-it --preRelease=beta` | `shipeasy prerelease --preid beta` |
| `release-it major --preRelease=beta` | `shipeasy premajor --preid beta` |
| `release-it --ci` | `shipeasy --ci` |
| `release-it --dry-run` | `shipeasy --dry-run` |
| `release-it --no-npm.publish` | `shipeasy --no-npm` |
| `release-it --no-git.push` | `shipeasy --no-push` |
| `release-it --github.release` | `shipeasy --github-release` |

## Что работает иначе

- **Версия определяется по коммитам.** release-it просит выбрать её, если это не делает плагин. shipeasy читает [Conventional Commits](https://www.conventionalcommits.org) и спрашивает один раз, сразу обо всём плане. Чтобы решить самостоятельно, укажите `minor` или `2.0.0`.
- **В коммит попадают только файлы релиза.** release-it добавляет все изменённые отслеживаемые файлы. shipeasy добавляет только то, что изменил сам: `package.json`, `package-lock.json`, changelog и версии нативных приложений. Если хук пересобирает отслеживаемую папку `dist/`, это изменение не войдёт в коммит релиза.
- **Вход в npm заранее не проверяется.** Перед первым релизом выполните `npm whoami`. Если публикация не удалась, войдите и продолжите командой `shipeasy --resume`.
- **Можно вернуться назад.** [`shipeasy undo`](/ru/recovery/) откатывает последний релиз.

## Монорепозитории

Если вы запускали release-it отдельно в каждом workspace, замените эти скрипты и конфигурации одной конфигурацией в корне и командой `shipeasy --workspaces`. Каждый пакет получает свою версию, а теги называются `@me/core@1.2.0`. Если ваши теги выглядят иначе, задайте `git.tagName`, например `"${name}-v${version}"`. См. [Монорепозитории](/ru/monorepos/).
