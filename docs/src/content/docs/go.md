---
title: "Go modules"
description: "shipeasy releases Go modules too. Go has no version file: the version is the git tag, and publishing is pushing the tag. Everything else (conventional…"
---

shipeasy releases Go modules too. Go has no version file: **the version is the git tag**, and **publishing is pushing the tag**. Everything else (conventional commits, changelog, GitHub release, hooks, `--dry-run`) works as for npm.

```sh
shipeasy --dry-run     # in a directory with a go.mod
shipeasy minor
```

## How it works

- **Detection.** A directory with a versioned `package.json` is an npm package; otherwise a `go.mod` makes it a Go module. A `package.json` that only holds tooling (no `name` or `version`) is ignored. Force it with `"ecosystem": "go"`.
- **Current version.** Taken from the latest `v*` tag. With no tag yet the module starts from `0.0.0`, so a first `feat:` gives `v0.1.0`.
- **Publishing.** shipeasy commits the changelog, creates the tag and pushes it. Then it asks the Go module proxy for the new version (`go list -m module@version`) so it is available right away. Turn that off with `"go": { "warmProxy": false }`; a failing proxy request only prints a warning.
- Nothing is published to npm, and `--no-npm` has no effect.

## Major versions

Go requires the module path of version 2 and above to end in `/vN`. When a release crosses into major 2+, shipeasy rewrites the `module` line of `go.mod` (`example.com/app` → `example.com/app/v2`) and the imports in your `.go` files. Other modules that import yours must update their import paths themselves.

## Workspaces

With a `go.work` file, `shipeasy --workspaces` releases each module listed in `use` on its own. Modules in a sub-directory are tagged `dir/vX.Y.Z` (for example `api/v0.4.0`), the root module plain `vX.Y.Z`. A nested module is not part of the module above it, so its commits do not trigger a release there.

:::note[Note]
Go modules in a workspace are released independently: shipeasy does not update `require` lines between them.
:::
