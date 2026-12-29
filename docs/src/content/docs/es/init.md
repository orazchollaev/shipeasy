---
title: "shipeasy init"
description: "init analiza tu proyecto y escribe un .shipeasy.json listo para usar, solo con los ajustes que le corresponden:"
---

```sh
npx shipeasy init          # creates .shipeasy.json
npx shipeasy init --force  # overwrite an existing one
```

`init` analiza tu proyecto y escribe un `.shipeasy.json` listo para usar, solo con los ajustes que le corresponden:

| Si encuentra… | Escribe… |
| --- | --- |
| un script `typecheck` / `test` | `hooks.beforeBump` (`pnpm run typecheck`, `pnpm test`): usa el gestor de paquetes detectado |
| un script `build` | `hooks.afterBump` (`… run build`) |
| un `go.mod` / `Cargo.toml` | `hooks.beforeBump` (`go test ./...` / `cargo test`) |
| un remoto `origin` de github.com | `github.release: true` |
| un paquete con scope (`@me/pkg`) | `npm.access: "public"` |
| estás en `main` / `master` | `git.requireBranch` con esa rama |

El script `npm test` de relleno ("no test specified") se ignora. Una configuración existente nunca se sobrescribe sin `--force`. Ejecuta `shipeasy --dry-run` después para previsualizar tu primer lanzamiento.
