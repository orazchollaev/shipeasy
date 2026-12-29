---
title: "shipeasy init"
description: "init looks at your project and writes a ready-to-use .shipeasy.json with only the settings that matter for it:"
---

```sh
npx shipeasy init          # creates .shipeasy.json
npx shipeasy init --force  # overwrite an existing one
```

`init` looks at your project and writes a ready-to-use `.shipeasy.json` with only the settings that matter for it:

| It finds… | It writes… |
| --- | --- |
| a `typecheck` / `test` script | `hooks.beforeBump` (`pnpm run typecheck`, `pnpm test`) — uses the detected package manager |
| a `build` script | `hooks.afterBump` (`… run build`) |
| a `go.mod` / `Cargo.toml` | `hooks.beforeBump` (`go test ./...` / `cargo test`) |
| a github.com `origin` remote | `github.release: true` |
| a scoped package (`@me/pkg`) | `npm.access: "public"` |
| you are on `main` / `master` | `git.requireBranch` set to that branch |

The placeholder `npm test` script ("no test specified") is ignored. An existing config is never overwritten without `--force`. Run `shipeasy --dry-run` afterwards to preview your first release.
