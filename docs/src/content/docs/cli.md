---
title: "CLI reference"
description: "All shipeasy command-line flags and commands: --dry-run, --workspaces, --preid, --tag, --no-npm, init and more."
---

```
shipeasy [increment] [options]
```

| Flag | Meaning |
| --- | --- |
| `-d, --dry-run` | Print every step and the changelog section, change nothing |
| `-y, --yes`, `--ci` | Don't ask for confirmation (required in non-interactive shells) |
| `--preid <id>` | Prerelease identifier (default `beta`) |
| `--tag <tag>` | npm dist-tag to publish under |
| `-c, --config <file>` | Use this config file |
| `-w, --workspaces` | Monorepo: release every changed workspace package on its own |
| `--filter <name>` | (with `--workspaces`) only this package; repeatable |
| `--resume` | Continue the release that was interrupted, from the step it stopped at |
| `--no-git` | Skip commit, tag and push |
| `--no-push` | Skip push only |
| `--no-publish` | Do not publish to any registry |
| `--no-npm` | Skip npm publishing |
| `--no-changelog` | Don't update the changelog this time |
| `--github-release` / `--no-github-release` | Create (or skip) the GitHub release for this run |
| `--verbose` | Print every command that is run |
| `init` (command) | Create `.shipeasy.json`; add `--force` to overwrite |
| `undo` (command) | Roll back the last release; `--deprecate` also deprecates the npm version |
| `-v, --version` / `-h, --help` | |

Exit code is `0` on success, `1` on failure, `130` when you decline the confirmation.
