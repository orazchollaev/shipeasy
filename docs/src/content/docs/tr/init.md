---
title: "shipeasy init"
description: "init projene bakar ve yalnızca onun için önemli olan ayarları içeren, kullanıma hazır bir .shipeasy.json yazar:"
---

```sh
npx shipeasy init          # creates .shipeasy.json
npx shipeasy init --force  # overwrite an existing one
```

`init` projene bakar ve yalnızca onun için önemli olan ayarları içeren, kullanıma hazır bir `.shipeasy.json` yazar:

| Bulduğu… | Yazdığı… |
| --- | --- |
| bir `typecheck` / `test` script'i | `hooks.beforeBump` (`pnpm run typecheck`, `pnpm test`) — algılanan paket yöneticisini kullanır |
| bir `build` script'i | `hooks.afterBump` (`… run build`) |
| bir `go.mod` / `Cargo.toml` | `hooks.beforeBump` (`go test ./...` / `cargo test`) |
| github.com üzerinde bir `origin` remote'u | `github.release: true` |
| scope'lu bir paket (`@me/pkg`) | `npm.access: "public"` |
| `main` / `master` dalındasın | `git.requireBranch` o dala ayarlanır |

Yer tutucu `npm test` script'i ("no test specified") yok sayılır. Mevcut bir yapılandırmanın üzerine `--force` olmadan asla yazılmaz. İlk sürümünü önizlemek için ardından `shipeasy --dry-run` çalıştır.
