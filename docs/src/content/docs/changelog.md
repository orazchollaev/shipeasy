---
title: "Changelog"
description: "By default, every release adds a new section at the top of CHANGELOG.md, created from the commits since the previous tag. The file is created if it does not…"
---

**By default, every release adds a new section at the top of `CHANGELOG.md`**, created from the commits since the previous tag. The file is created if it does not exist; older sections are never touched. The changelog is committed together with the version bump.

Example output:

```md
# Changelog

## 1.1.0 (2026-03-04)

### BREAKING CHANGES

- **config:** rename `foo` to `bar` (a1b2c3d)

### Features

- **core:** add widgets (e4f5a6b)

### Bug Fixes

- handle nulls (c7d8e9f)

## 1.0.0 (2026-01-02)
...
```

What goes in: breaking changes, then each type listed in `changelog.sections`, then "Other Changes" for commits that are not conventional (merge commits are skipped). Types that are not listed (`chore`, `test`, `ci`, `build`, `style` by default) stay out.

Everything is configurable under `changelog`:

```jsonc
{
  "changelog": {
    "enabled": true,                  // false = never touch the changelog
    "file": "CHANGELOG.md",           // e.g. "docs/HISTORY.md"
    "header": "# Changelog",          // used when the file is created
    "heading": "## [${version}](https://github.com/me/repo/compare/${previousTag}...${tagName}) (${date})",
    "sections": [                     // order = order in the file; unlisted types are hidden
      { "type": "feat",     "title": "✨ Features" },
      { "type": "fix",      "title": "🐛 Fixes" },
      { "type": "perf",     "title": "Performance" },
      { "type": "chore",    "title": "Maintenance" }
    ],
    "breakingTitle": "⚠ BREAKING CHANGES",
    "otherTitle": false,              // false = leave non-conventional commits out
    "showHash": true,
    "commitUrl": "https://github.com/me/repo/commit/${hash}"   // makes hashes links
  }
}
```

Variables available in `heading`: `${version}`, `${date}` (YYYY-MM-DD), `${tagName}`, `${previousVersion}`, `${previousTag}`. In `commitUrl`: `${hash}`, `${shortHash}`.

Or switch it off for one run: `shipeasy --no-changelog`.
