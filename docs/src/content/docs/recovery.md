---
title: "Resume and undo"
description: "An interrupted release can be resumed from the step it stopped at, and the last release can be rolled back with shipeasy undo."
---

A release has several steps, and any of them can fail: publishing asks for a one-time password, a hook breaks, the network drops. Most tools then leave you half-released, for example with a pushed tag and no package. shipeasy records every step, so you can continue or go back.

## How it works

Each step (`bump`, `afterBump`, `commit`, `tag`, `push`, `publish`, `github`, `afterRelease`) is written to a small journal in `.git/shipeasy/` when it finishes. The journal is inside `.git`, so it is never committed and never makes the working tree dirty. `beforeBump` hooks change nothing, so a failure there leaves no journal.

While a release is unfinished, starting a new one is refused with a hint, so two releases can never get mixed up.

## Resume

```sh
shipeasy --resume
```

Continues with the step that failed and skips everything that is already done: no second commit, no duplicate tag, the same version. Fix the cause first (log in to npm, repair the hook), then resume.

## Undo

```sh
shipeasy undo --dry-run   # show what would be undone
shipeasy undo             # asks for confirmation
shipeasy undo --deprecate # also deprecate the version on npm
```

`undo` works on an unfinished release and on the last finished one. What it does depends on how far the release got:

| Release got as far as | `undo` does |
| --- | --- |
| files written, not committed | restores the files and removes a changelog it created |
| committed and tagged, not pushed | deletes the tag and drops the release commit |
| pushed | deletes the remote and local tag and **reverts** the commit with a new commit; history is never rewritten |
| published to npm | nothing can be removed after 72 hours, so it prints a note, or deprecates the version with `--deprecate` |
| published to crates.io, PyPI or Maven | the version stays there; it prints what you can do |

It refuses when the working tree is dirty or when other commits were made after the release. A GitHub release and a version the Go module proxy has already served are not removed; shipeasy tells you so.

:::note[Monorepos]
The journal belongs to one package directory. Run `--resume` and `undo` inside the package, without `--workspaces`.
:::
