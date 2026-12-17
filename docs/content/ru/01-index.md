# Введение

Типобезопасная автоматизация релизов для npm- и pnpm-пакетов без зависимостей — небольшая модульная альтернатива `release-it`.

Одна команда повышает версию, **добавляет новую секцию в `CHANGELOG.md`**, делает коммит, ставит тег, пушит и публикует пакет. Всё настраивается, а `--dry-run` заранее показывает, что именно произойдёт.

## Установка

```sh
npm  install --save-dev shipeasy
pnpm add     --save-dev shipeasy
```

Либо запускайте без установки: `npx shipeasy` / `pnpm dlx shipeasy`. Требуется Node ≥ 20.

Добавьте скрипт, чтобы вся команда пользовалась одной точкой входа:

```json
{ "scripts": { "release": "shipeasy" } }
```

## Быстрый старт

```sh
pnpm release --dry-run   # 1. preview: prints the plan and the changelog, changes nothing
pnpm release             # 2. real release (asks for confirmation)
pnpm release minor       # force a minor bump
pnpm release 2.0.0       # explicit version
pnpm release prerelease  # 1.0.0 -> 1.0.1-beta.0, published under the "beta" dist-tag
```

Пишите коммиты по спецификации [Conventional Commits](https://www.conventionalcommits.org) (`feat: ...`, `fix(api): ...`, `feat!: ...`) — shipeasy сам определит версию и составит changelog.
