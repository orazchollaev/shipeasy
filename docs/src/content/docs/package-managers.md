---
title: "JavaScript package managers"
description: "shipeasy detects whether npm, pnpm, Yarn or Bun publishes your package (packageManager option, default auto)."
---

shipeasy detects which tool publishes your package (`packageManager` option, default `auto`):

1. the `"packageManager"` field of `package.json` (`pnpm@9.1.0`),
2. otherwise the lockfile: `pnpm-lock.yaml`, `bun.lock` or `.yarnrc.yml`,
3. otherwise the same two in the folders above, up to the repository root (monorepos),
4. otherwise npm.

Force it with `"packageManager": "pnpm"` in the config.

| | npm | pnpm |
| --- | --- | --- |
| Publish command | `npm publish` | `pnpm publish --no-git-checks` |
| Lockfile version bump | `package-lock.json` | none needed (pnpm's lockfile has no package version) |

**Yarn** 2 and newer publish with `yarn npm publish`, **Bun** with `bun publish`. Yarn 1 projects publish with `npm publish`.

`--no-git-checks` is added because pnpm would otherwise refuse to publish when the branch is not in sync with the remote; shipeasy has already made its own preflight checks and pushed.

The dist-tag (`--tag`) and `npm.access` (`public`/`restricted`, needed for the first publish of a scoped package) work with all of them. Hooks are plain shell commands, so use whichever you like: `"beforeBump": ["pnpm test"]`.
