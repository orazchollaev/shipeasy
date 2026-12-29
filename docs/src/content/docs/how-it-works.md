---
title: "How it works"
description: "Every step of a shipeasy release in order: preflight checks, version choice, hooks, changelog, commit, tag, push and publish."
---

## How a release works

shipeasy runs these steps in order and stops at the first failure:

| # | Step | Details |
| - | ---- | ------- |
| 1 | **Preflight** | Is this a git repo? Is the working directory clean? Are you on `git.requireBranch`? Is the tag free? |
| 2 | **Decide the version** | From the increment you passed, or from commits since the last tag (`auto`). |
| 3 | **Plan + confirm** | Prints the plan and asks `Proceed? (y/N)`. Skipped with `--yes`/`--ci`. |
| 4 | `hooks.beforeBump` | Your shell commands, e.g. tests. Nothing has been changed yet, so a failure is harmless. |
| 5 | **Write files** | The version in the project file (`package.json`, `Cargo.toml`, …) and its lockfile, and a new `CHANGELOG.md` section. |
| 6 | `hooks.afterBump` | e.g. rebuild so artifacts carry the new version. |
| 7 | **Git** | `git add` the changed files → `git commit` → annotated `git tag` → `git push --follow-tags`. |
| 8 | **Publish** | The usual tool of your language: `npm publish`, `cargo publish`, … See [Rust, Python and Java](/languages/). |
| 9 | **GitHub release** | Optional: creates a release for the tag, with the changelog section as notes. |
| 10 | `hooks.afterRelease` | e.g. notify, deploy docs. |

A few details worth knowing:

- Formatting is preserved: shipeasy edits only the version, keeping your indentation and line endings.
- If there is no git remote, the push is skipped with a warning.
- Private packages (`"private": true`) are never published.
- A dry run reports preflight problems (dirty tree, wrong branch…) as warnings instead of aborting.

## Choosing the version

`shipeasy [increment]` accepts:

| Increment | Result from `1.2.3` |
| --------- | ------------------- |
| `patch` | `1.2.4` |
| `minor` | `1.3.0` |
| `major` | `2.0.0` |
| `prepatch` / `preminor` / `premajor` | `1.2.4-beta.0` / `1.3.0-beta.0` / `2.0.0-beta.0` |
| `prerelease` | `1.2.4-beta.0`, then `1.2.4-beta.1`, … (identifier from `--preid` / `preid`) |
| `1.4.0` or `v1.4.0` | exactly that version (must be greater than the current one) |
| `auto` *(default)* | derived from the commits since the last tag |

`auto` rules:

- any commit with `!` (`feat!:`) or a `BREAKING CHANGE:` footer → shipeasy asks: **major** or **minor**? With `--yes`/`--ci` and in a dry run it takes the recommended one: **minor** in `0.x`, **major** from `1.0.0` on
- else any `feat` → **minor**
- else any other commit → **patch**
- no commits since the last tag → error ("Nothing to release")
- currently on a prerelease (`1.0.0-beta.0`) → continues the prerelease (`1.0.0-beta.1`)

The "last tag" is the newest tag reachable from `HEAD` that matches `git.tagName` (default `v*`). A repository with no tags is treated as "everything is new".

Prereleases are published under a dist-tag named after the identifier (`beta`), so `latest` is never moved by accident. Override with `--tag` or `npm.tag`.
