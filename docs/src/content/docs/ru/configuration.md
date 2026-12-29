---
title: "Конфигурация"
description: "Размещайте опции в .shipeasy.json или под ключом \"shipeasy\" в package.json. Все опции необязательны, а неизвестные или неверно типизированные опции…"
---

Размещайте опции в `.shipeasy.json` или под ключом `"shipeasy"` в `package.json`. Все опции необязательны, а **неизвестные или неверно типизированные опции отклоняются** с сообщением, где указано имя опции. Флаги CLI переопределяют значения из файла.

| Опция | По умолчанию | Описание |
| --- | --- | --- |
| `preid` | `"beta"` | Идентификатор пререлиза |
| `ecosystem` | `"auto"` | `auto`, `npm`, `go`, `rust`, `python` или `java`; см. [определение](/ru/languages/) |
| `packageManager` | `"auto"` | `auto`, `npm`, `pnpm`, `yarn` (2+) или `bun` |
| `git.commit` | `true` | Коммитить релиз |
| `git.tag` | `true` | Создавать аннотированный тег |
| `git.push` | `true` | `git push --follow-tags` (пропускается без remote) |
| `git.requireCleanDir` | `true` | Прервать работу, если рабочее дерево не чистое |
| `git.requireBranch` | `false` | Релизить только из этой ветки, например `"main"` |
| `git.commitMessage` | `"chore(release): v${version}"` | Шаблон сообщения коммита |
| `git.tagName` | `"v${version}"` | Шаблон имени тега (также используется для поиска последнего тега) |
| `git.tagAnnotation` | `"Release ${version}"` | Шаблон сообщения тега |
| `npm.publish` | `true` | Публиковать после пуша |
| `npm.tag` | `false` | dist-tag; `false` = preid для пререлизов, иначе `latest` |
| `npm.access` | `false` | `"public"`, `"restricted"` или `false` |
| `changelog.*` | см. [Changelog](/ru/changelog/) | |
| `github.release` | `false` | Создавать релиз на GitHub |
| `github.draft` | `false` | Создавать его как черновик |
| `github.releaseName` | `"v${version}"` | Шаблон заголовка релиза |
| `github.notes` | `"${changelog}"` | Шаблон описания релиза |
| `github.tokenEnv` | `"GITHUB_TOKEN"` | Переменная окружения с токеном |
| `github.repo` | `false` | `"owner/name"` или берётся из git remote |
| `go.warmProxy` | `true` | После push тега запросить его у прокси модулей Go |
| `mobile.android` | `"android/app/build.gradle"` | Android `build.gradle`, где обновляются `versionCode` / `versionName`; `false` пропускает |
| `mobile.ios` | `"ios/App/App.xcodeproj/project.pbxproj"` | Проект Xcode, где обновляются версия и номер сборки; `false` пропускает |
| `mobile.versionCode` | `"increment"` | `increment` (+1) или `semver` (`major*1 000 000 + minor*1 000 + patch`) |
| `rust.publish` | `true` | Запустить `cargo publish` |
| `python.publish` | `true` | Собрать и загрузить в PyPI |
| `java.publish` | `false` | Запустить `mvn deploy` или `gradle publish` |
| `hooks.beforeBump` / `afterBump` / `afterRelease` | `[]` | Shell-команды |

В шаблонах (`commitMessage`, `tagName`, `tagAnnotation`, хуки) можно использовать `${version}`, `${latestVersion}`, `${name}`; неизвестные плейсхолдеры остаются как написаны.

Пример для проекта на pnpm (не монорепозиторий), который релизится из `main`, с changelog со ссылками на GitHub:

```json
{
  "packageManager": "pnpm",
  "git": { "requireBranch": "main" },
  "npm": { "access": "public" },
  "changelog": { "commitUrl": "https://github.com/me/repo/commit/${hash}" },
  "hooks": { "beforeBump": ["pnpm typecheck", "pnpm test"], "afterBump": ["pnpm build"] }
}
```

## Поддержка редакторов

У файла конфигурации есть JSON Schema с описанием и значением по умолчанию для каждой опции. `shipeasy init` добавляет строку `$schema` сам; добавьте её в существующий файл, чтобы получить автодополнение и проверку в VS Code и других редакторах:

```json
{
  "$schema": "https://shipeasy.web.app/schema.json"
}
```

Тот же файл поставляется в пакете как `shipeasy/schema.json`.
