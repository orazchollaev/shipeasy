---
title: "Monorepos"
description: "Release every package of a workspace on its own: each one gets its own version, tag, commit and changelog."
---

Release every package of a workspace on its own: each one gets its own version, tag, commit and changelog.

```sh
shipeasy --workspaces --dry-run     # preview
shipeasy --workspaces               # release every package that changed
shipeasy -w --filter @me/core       # only this package (plus dependents that must follow)
shipeasy -w minor                   # force a minor bump for all public packages
```

## Finding the packages

Workspaces are read from `pnpm-workspace.yaml` or the `workspaces` field of the root `package.json`. The patterns `*`, `**` and `!negations` are supported. Private packages are skipped.

## What a release does

- **Only changed packages.** Commits that touched the package folder since its own last tag count. The bump comes from those commits, so `core` is not released because `cli` changed.
- **Own tag, commit and changelog.** For example `@me/core@1.2.0`, `chore(release): @me/core@1.2.0` and `packages/core/CHANGELOG.md`. Change them with `git.tagName` and `git.commitMessage`; the `${name}` variable is available.
- **GitHub release title with the package name.** For example `v1.2.0@me/core`, so releases of different packages are easy to tell apart. Change it with `github.releaseName`.
- **One confirmation** for the whole plan. The shared config is read from the repository root.

## Dependents follow

If `cli` depends on `core` and `core` is released, the range in `cli` is updated (`^1.0.0` → `^2.0.0`) and `cli` gets a patch release. Ranges such as `workspace:*` are left alone. Dependencies are always released before the packages that depend on them.

:::note[Note]
an exact version works too, as in `shipeasy -w --filter @me/core 3.0.0`. Without `--filter`, every public package gets it. From code, use `releaseWorkspaces(options)`.
:::
