---
title: "pnpm and npm"
description: "shipeasy detects which tool publishes your package (packageManager option, default auto):"
---

shipeasy detects which tool publishes your package (`packageManager` option, default `auto`):

1. the `"packageManager"` field of `package.json` (`pnpm@9.1.0`),
2. otherwise a `pnpm-lock.yaml` next to it,
3. otherwise npm.

Force it with `"packageManager": "pnpm"` in the config.

| | npm | pnpm |
| --- | --- | --- |
| Publish command | `npm publish` | `pnpm publish --no-git-checks` |
| Lockfile version bump | `package-lock.json` | none needed (pnpm's lockfile has no package version) |

`--no-git-checks` is added because pnpm would otherwise refuse to publish when the branch is not in sync with the remote; shipeasy has already made its own preflight checks and pushed.

The dist-tag (`--tag`) and `npm.access` (`public`/`restricted`, needed for the first publish of a scoped package) work with both. Hooks are plain shell commands, so use whichever you like: `"beforeBump": ["pnpm test"]`.
