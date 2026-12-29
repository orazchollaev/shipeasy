---
title: "Rust, Python и Java"
description: "Релизы крейтов Rust, пакетов Python и проектов Maven или Gradle с shipeasy: версия, changelog, git-тег, push и публикация."
---

shipeasy находит файл проекта, обновляет в нём версию и публикует обычным для языка инструментом. Changelog, теги, GitHub releases, хуки, `--dry-run`, `--resume` и `undo` работают как для npm.

```sh
npx shipeasy --dry-run
```

| | Rust | Python | Java |
| --- | --- | --- | --- |
| Где версия | `Cargo.toml`, `Cargo.lock` | `pyproject.toml`, `uv.lock` | `pom.xml`, `gradle.properties`, `build.gradle(.kts)` |
| Чем публикуется | `cargo publish` | Poetry, uv, `build` + `twine` | `mvn deploy`, `gradle publish` |
| Публикует по умолчанию | да | да | нет |

Берётся первое совпадение: `package.json` с версией, `go.mod`, `Cargo.toml`, `pyproject.toml`, затем `pom.xml` или `build.gradle`. Чтобы выбрать самому, задайте `"ecosystem"`. Самому shipeasy нужен Node 20 или новее: `npx shipeasy`.

Чтобы не публиковать, передайте `--no-publish` или задайте `rust.publish` / `python.publish` значение `false`. Перед релизом с публикацией shipeasy проверяет, что инструмент установлен.

## Rust

- Крейт с `publish = false` не публикуется.
- `version.workspace = true` не поддерживается.

## Python

- Предварительные версии записываются в формате Python: `1.1.0-beta.0` становится `1.1.0b0`. С `--preid` работают только `alpha`, `beta` и `rc`.
- Динамические версии (`dynamic = ["version"]`) не поддерживаются.

## Java

- `1.2.0-SNAPSHOT` выпускается как `1.2.0` или выше, если этого требуют коммиты. Следующую версию SNAPSHOT вы задаёте сами.
- В модулях Maven обновляется версия родителя, `${revision}` поддерживается.
- Публикация по умолчанию выключена: сначала в файле сборки нужно указать, куда публиковать. Включить:

```json
{ "java": { "publish": true } }
```

:::note[Примечание]
`--workspaces` работает только с npm и Go.
:::
