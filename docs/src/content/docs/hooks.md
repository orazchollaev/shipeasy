---
title: "Hooks"
description: "Run your own shell commands before the bump, after the bump and after the release: tests, builds, notifications."
---

```jsonc
{
  "hooks": {
    "beforeBump":   ["pnpm typecheck", "pnpm test"],  // before any file changes
    "afterBump":    ["pnpm build"],                   // files written, nothing committed yet
    "afterRelease": ["echo released ${version}"]      // after publish
  }
}
```

- Commands run through the shell, in order, with your terminal attached. A non-zero exit stops the release.
- Templates: `${version}`, `${latestVersion}`, `${name}`, `${tagName}`.
- Hooks are not executed in a dry run — they are printed with a `[dry-run]` prefix.
- Files created by a hook are not committed automatically; shipeasy only stages `package.json`, the lockfile it updated, and the changelog.
