---
title: "shipeasy init"
description: "init анализирует ваш проект и создаёт готовый .shipeasy.json только с теми настройками, которые ему подходят:"
---

```sh
npx shipeasy init          # creates .shipeasy.json
npx shipeasy init --force  # overwrite an existing one
```

`init` анализирует ваш проект и создаёт готовый `.shipeasy.json` только с теми настройками, которые ему подходят:

| Находит… | Записывает… |
| --- | --- |
| скрипт `typecheck` / `test` | `hooks.beforeBump` (`pnpm run typecheck`, `pnpm test`) — используется определённый менеджер пакетов |
| скрипт `build` | `hooks.afterBump` (`… run build`) |
| `go.mod` / `Cargo.toml` | `hooks.beforeBump` (`go test ./...` / `cargo test`) |
| remote `origin` на github.com | `github.release: true` |
| пакет со scope (`@me/pkg`) | `npm.access: "public"` |
| вы на ветке `main` / `master` | `git.requireBranch` с этой веткой |

Скрипт-заглушка `npm test` («no test specified») игнорируется. Существующий конфиг без `--force` не перезаписывается. После этого запустите `shipeasy --dry-run`, чтобы посмотреть, как пройдёт ваш первый релиз.
