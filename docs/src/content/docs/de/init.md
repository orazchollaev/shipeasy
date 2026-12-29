---
title: "shipeasy init"
description: "init untersucht dein Projekt und schreibt eine sofort nutzbare .shipeasy.json mit nur den Einstellungen, die dafür relevant sind:"
---

```sh
npx shipeasy init          # creates .shipeasy.json
npx shipeasy init --force  # overwrite an existing one
```

`init` untersucht dein Projekt und schreibt eine sofort nutzbare `.shipeasy.json` mit nur den Einstellungen, die dafür relevant sind:

| Wenn es findet … | schreibt es … |
| --- | --- |
| ein `typecheck`- / `test`-Script | `hooks.beforeBump` (`pnpm run typecheck`, `pnpm test`) – nutzt den erkannten Paketmanager |
| ein `build`-Script | `hooks.afterBump` (`… run build`) |
| eine `go.mod` / `Cargo.toml` | `hooks.beforeBump` (`go test ./...` / `cargo test`) |
| ein github.com-`origin`-Remote | `github.release: true` |
| ein Scoped Package (`@me/pkg`) | `npm.access: "public"` |
| du bist auf `main` / `master` | `git.requireBranch` auf diesen Branch gesetzt |

Das Platzhalter-Script `npm test` („no test specified") wird ignoriert. Eine bestehende Konfiguration wird ohne `--force` nie überschrieben. Führe danach `shipeasy --dry-run` aus, um dein erstes Release in der Vorschau zu sehen.
