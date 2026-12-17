# Introduction

Zero-dependency, type-safe release automation for npm and pnpm packages — a small, modular alternative to `release-it`.

One command bumps the version, **writes a new section to `CHANGELOG.md`**, commits, tags, pushes and publishes. Everything is configurable, and `--dry-run` shows exactly what would happen first.

## Install

```sh
npm  install --save-dev shipeasy
pnpm add     --save-dev shipeasy
```

Or run it without installing: `npx shipeasy` / `pnpm dlx shipeasy`. Requires Node ≥ 20.

Add a script so the whole team uses the same entry point:

```json
{ "scripts": { "release": "shipeasy" } }
```

## Quick start

```sh
pnpm release --dry-run   # 1. preview: prints the plan and the changelog, changes nothing
pnpm release             # 2. real release (asks for confirmation)
pnpm release minor       # force a minor bump
pnpm release 2.0.0       # explicit version
pnpm release prerelease  # 1.0.0 -> 1.0.1-beta.0, published under the "beta" dist-tag
```

Write your commits as [Conventional Commits](https://www.conventionalcommits.org) (`feat: ...`, `fix(api): ...`, `feat!: ...`) and shipeasy works out the version and the changelog for you.
