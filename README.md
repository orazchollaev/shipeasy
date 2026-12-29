<p align="center">
  <a href="https://shipeasy.web.app"><img src="https://raw.githubusercontent.com/orazchollaev/shipeasy/main/docs/public/brand/banner.svg" alt="shipeasy, with its name spelled in maritime signal flags" width="100%"></a>
</p>

<h1 align="center">Release in one command</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/shipeasy"><img alt="npm version" src="https://img.shields.io/npm/v/shipeasy?style=flat-square&labelColor=0b1538&color=1238d6"></a>
  <a href="https://nodejs.org"><img alt="Supported Node versions" src="https://img.shields.io/node/v/shipeasy?style=flat-square&labelColor=0b1538&color=1238d6"></a>
  <a href="https://www.npmjs.com/package/shipeasy?activeTab=dependencies"><img alt="Zero dependencies" src="https://img.shields.io/badge/dependencies-0-ffc21a?style=flat-square&labelColor=0b1538"></a>
  <a href="https://github.com/orazchollaev/shipeasy/blob/main/LICENSE"><img alt="MIT license" src="https://img.shields.io/npm/l/shipeasy?style=flat-square&labelColor=0b1538&color=1238d6"></a>
</p>

<p align="center">
  <a href="https://shipeasy.web.app/getting-started/"><b>Documentation</b></a> &nbsp;
  <a href="#quick-start"><b>Quick start</b></a> &nbsp;
  <a href="#configuration-reference"><b>Configuration</b></a>
</p>

Zero-dependency, type-safe release automation for npm, Go, Rust, Python and Java — a small, modular alternative to `release-it`.

One command bumps the version, **writes a new section to `CHANGELOG.md`**, commits, tags, pushes and publishes. Everything is configurable, and `--dry-run` shows exactly what would happen first.

**More than 2× faster than release-it:** the same release takes 0.67 s instead of 1.52 s, with 1 package installed instead of 151 ([benchmark](#comparison)).

<p align="center">
  <img src="https://raw.githubusercontent.com/orazchollaev/shipeasy/main/docs/public/brand/dry-run.png" alt="Output of npx shipeasy --dry-run: the release plan, the changelog section and every command that would run" width="640">
</p>

- [Install](#install)
- [Quick start](#quick-start)
- [`shipeasy init`](#shipeasy-init)
- [How a release works](#how-a-release-works)
- [Choosing the version](#choosing-the-version)
- [Changelog](#changelog)
- [GitHub releases](#github-releases)
- [Monorepos](#monorepos)
- [Mobile apps (Capacitor)](#mobile-apps-capacitor)
- [Go modules](#go-modules)
- [Rust, Python and Java](#rust-python-and-java)
- [Resume and undo](#resume-and-undo)
- [JavaScript package managers](#javascript-package-managers)
- [Hooks](#hooks)
- [CLI reference](#cli-reference)
- [Configuration reference](#configuration-reference)
- [Editor support](#editor-support)
- [Programmatic API](#programmatic-api)
- [Releasing from CI](#releasing-from-ci)
- [Project layout](#project-layout)
- [Comparison](#comparison)
- [Development](#development)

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

## `shipeasy init`

```sh
npx shipeasy init          # creates .shipeasy.json
npx shipeasy init --force  # overwrite an existing one
```

`init` looks at your project and writes a ready-to-use `.shipeasy.json` with only the settings that matter for it:

| It finds… | It writes… |
| --- | --- |
| a `typecheck` / `test` script | `hooks.beforeBump` (`pnpm run typecheck`, `pnpm test`) — uses the detected package manager |
| a `build` script | `hooks.afterBump` (`… run build`) |
| a `go.mod` / `Cargo.toml` | `hooks.beforeBump` (`go test ./...` / `cargo test`) |
| a github.com `origin` remote | `github.release: true` |
| a scoped package (`@me/pkg`) | `npm.access: "public"` |
| you are on `main` / `master` | `git.requireBranch` set to that branch |

The placeholder `npm test` script ("no test specified") is ignored. An existing config is never overwritten without `--force`. Run `shipeasy --dry-run` afterwards to preview your first release.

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
| 8 | **Publish** | The usual tool of your language: `npm publish`, `cargo publish`, … See [Rust, Python and Java](https://shipeasy.web.app/languages/). |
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

- any commit with `!` (`feat!:`) or a `BREAKING CHANGE:` footer → **major**
- else any `feat` → **minor**
- else any other commit → **patch**
- no commits since the last tag → error ("Nothing to release")
- currently on a prerelease (`1.0.0-beta.0`) → continues the prerelease (`1.0.0-beta.1`)

The "last tag" is the newest tag reachable from `HEAD` that matches `git.tagName` (default `v*`). A repository with no tags is treated as "everything is new".

Prereleases are published under a dist-tag named after the identifier (`beta`), so `latest` is never moved by accident. Override with `--tag` or `npm.tag`.

## Changelog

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
    "style": "plain",                 // ready-made titles: "plain", "emoji" or "badges"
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

`style` picks ready-made section titles: `plain` (default, `### Features`), `emoji` (`### ✨ Features`) or `badges` (colored labels from shields.io). Your own `sections`, `breakingTitle` and `otherTitle` win over it. [See all three](https://shipeasy.web.app/changelog/#styles).

Or switch it off for one run: `shipeasy --no-changelog`.

## GitHub releases

Turn it on and every release also appears under your repository's **Releases** tab, with the changelog section of that version as the notes:

```json
{ "github": { "release": true } }
```

(or `shipeasy --github-release` for a single run).

How it works:

- It runs **after** the push and the publish, so a failed publish never leaves a GitHub release behind. It uses the GitHub REST API through Node's built-in `fetch` — no extra dependency.
- **Token:** read from the environment variable named by `github.tokenEnv` (default `GITHUB_TOKEN`), then `GH_TOKEN`, then `gh auth token` if the GitHub CLI is installed. The token needs permission to write repository contents (classic: `repo`; fine-grained: *Contents: Read and write*).
- **Repository:** taken from the `origin` remote (`https://github.com/me/repo.git` or `git@github.com:me/repo.git`), or set `github.repo` to `"me/repo"`.
- **No token? Your browser opens instead.** After the push, shipeasy opens GitHub's *new release* page in your default browser with the tag, title, pre-release flag and notes already filled in — you only press **Publish release**. The link is also printed, in case no browser can be launched (very long notes are shortened to keep the link usable). In CI there is no token problem to solve: set `GITHUB_TOKEN` there.
- An unknown repository aborts *before* anything is changed (in a dry run it is only a warning).
- Versions with a prerelease part (`1.0.0-beta.0`) are marked as *pre-release* on GitHub.
- The release needs the tag on GitHub, so keep `git.tag` and `git.push` enabled.
- With `--dry-run` no API call is made and no browser is opened.

```jsonc
{
  "github": {
    "release": true,
    "draft": false,                  // true = create a draft you publish by hand
    "releaseName": "v${version}",    // title; variables: version, name (with --workspaces: "v${version}@<package>")
    "notes": "${changelog}",         // release body template, see below
    "tokenEnv": "GITHUB_TOKEN",
    "repo": false                    // or "me/repo"
  }
}
```

### Release notes template

The text of a GitHub release does not have to be the changelog verbatim. `github.notes` is its own template (default `${changelog}`), independent of `changelog.*`, so the file and the GitHub page can look different:

```json
{
  "github": {
    "releaseName": "${name} ${version}",
    "notes": "## What's new in ${version}\n\n${changelog}\n\n**Full diff:** ${compareUrl}\n\n`npm i ${name}@${version}`"
  }
}
```

| Variable | Value |
| --- | --- |
| `${changelog}` | this version's changelog section **without** its heading (built even if `changelog.enabled` is `false`) |
| `${version}`, `${name}`, `${date}` | version, package name, `YYYY-MM-DD` |
| `${tagName}`, `${previousTag}` | new tag, previous tag |
| `${compareUrl}` | `https://github.com/<owner>/<repo>/compare/<previousTag>...<tagName>` |

The same text is prefilled in the browser form when no token is available.

## Monorepos

```sh
shipeasy --workspaces --dry-run      # preview
shipeasy --workspaces                # release every package that changed
shipeasy -w --filter @me/core        # only this package (plus dependents that must follow)
shipeasy -w minor                    # force a minor bump for all public packages
```

Workspaces come from `pnpm-workspace.yaml` or the `workspaces` field of the root `package.json` (`*`, `**` and `!negations` are supported). Each public package is released on its own:

- **Changed since its own last tag?** Only commits that touched the package directory count, so `core` is not released because `cli` changed. The bump comes from those commits.
- **Own tag, commit and changelog:** `@me/core@1.2.0`, `chore(release): @me/core@1.2.0`, `packages/core/CHANGELOG.md`. Override with `git.tagName` / `git.commitMessage` (the `${name}` variable is available).
- **GitHub release title with the package name:** `v1.2.0@me/core`, so releases of different packages are easy to tell apart. Override with `github.releaseName`.
- **Dependents follow.** If `cli` depends on `core` and `core` is released, `cli`'s range is updated (`^1.0.0` → `^2.0.0`; `workspace:` ranges are left alone) and `cli` gets a patch release. Dependencies are always released first.
- Private packages are skipped. One confirmation is asked for the whole plan. The shared config is read from the repository root.

An exact version works too: `shipeasy -w --filter @me/core 3.0.0`. Without `--filter`, every public package gets it. Programmatic: `releaseWorkspaces(options)`.

## Mobile apps (Capacitor)

In a Capacitor (or React Native) project every release also updates the native app versions, so you no longer edit `build.gradle` by hand:

- **Android:** `versionName` in `android/app/build.gradle` (or `.kts`) becomes the release version and `versionCode` goes up by one.
- **iOS:** `MARKETING_VERSION` becomes the release version (without a prerelease tag) and `CURRENT_PROJECT_VERSION` goes up by one.

Files that do not exist are skipped. The changes are in the release commit, in `--dry-run`, and `shipeasy undo` restores them. Settings: `mobile.android` / `mobile.ios` (a path, or `false` to skip) and `mobile.versionCode`: `"increment"` (default) or `"semver"` (`major * 1,000,000 + minor * 1,000 + patch`, never below the current number + 1).

## Go modules

shipeasy releases Go modules too. Go has no version file: the version is the git tag, and publishing is pushing the tag. Everything else (conventional commits, changelog, GitHub release, hooks, `--dry-run`) works as for npm.

- **Detection:** a versioned `package.json` means npm, otherwise a `go.mod` means Go. Force it with `"ecosystem": "go"`.
- **Version:** read from the latest `v*` tag (`0.0.0` before the first one). Nothing is published to npm.
- **Publishing:** commit the changelog, tag, push, then ask the Go module proxy for the new version (`go list -m module@version`). Disable with `"go": { "warmProxy": false }`.
- **Major 2+:** the module path must end in `/vN`, so shipeasy rewrites the `module` line of `go.mod` and the imports in your `.go` files.
- **`go.work`:** `shipeasy --workspaces` releases each `use`d module on its own, tagged `dir/vX.Y.Z` (root module: `vX.Y.Z`). Nested modules do not count towards the module above them.

## Rust, Python and Java

shipeasy finds the project file, updates the version in it and publishes with the usual tool of the language. Changelog, tags, GitHub releases, hooks, `--dry-run`, `--resume` and `undo` work as for npm.

| | Rust | Python | Java |
| --- | --- | --- | --- |
| Version in | `Cargo.toml`, `Cargo.lock` | `pyproject.toml`, `uv.lock` | `pom.xml`, `gradle.properties`, `build.gradle(.kts)` |
| Published with | `cargo publish` | Poetry, uv, `build` + `twine` | `mvn deploy`, `gradle publish` |
| Publishes by default | yes | yes | no |

To skip publishing, pass `--no-publish` or set `rust.publish` / `python.publish` to `false`. Before a release that publishes, shipeasy checks that the tool is installed.

Java publishing is off until you set `"java": { "publish": true }`, because the build file must first say where to publish. A `-SNAPSHOT` version is released as the final version. `--workspaces` works with npm and Go only. [More](https://shipeasy.web.app/languages/).

## Resume and undo

Every step of a release is recorded in `.git/shipeasy/` (never tracked, never dirties the tree). If a step fails (publishing asks for an OTP, a hook breaks, the network drops) you are not left half-released:

```sh
shipeasy --resume          # continue from the step that failed; nothing is done twice
shipeasy undo --dry-run    # show what would be rolled back
shipeasy undo              # roll back the last release
shipeasy undo --deprecate  # also deprecate the version on npm
```

`undo` restores the files before a commit, drops an unpushed release commit and its tag, and for a pushed release deletes the remote tag and **reverts** the commit with a new one (history is never rewritten). A version already on npm cannot be unpublished after 72 hours, so it is deprecated instead; a GitHub release or a version on the Go proxy, crates.io, PyPI or Maven is reported, not removed. While a release is unfinished, a new one is refused. In a monorepo run both inside the package directory.

## JavaScript package managers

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

## Hooks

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

## CLI reference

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
| `--no-git` | Skip commit, tag and push |
| `--no-push` | Skip push only |
| `--no-publish` | Do not publish to any registry |
| `--no-npm` | Skip npm publishing |
| `--no-changelog` | Don't update the changelog this time |
| `--github-release` / `--no-github-release` | Create (or skip) the GitHub release for this run |
| `--verbose` | Print every command that is run |
| `init` (command) | Create `.shipeasy.json`; add `--force` to overwrite |
| `-v, --version` / `-h, --help` | |

Exit code is `0` on success, `1` on failure, `130` when you decline the confirmation.

## Configuration reference

Put options in `.shipeasy.json`, or under a `"shipeasy"` key in `package.json`. All options are optional and **unknown or wrongly typed options are rejected** with a message naming the option. CLI flags override the file.

| Option | Default | Description |
| --- | --- | --- |
| `preid` | `"beta"` | Prerelease identifier |
| `packageManager` | `"auto"` | `auto`, `npm`, `pnpm`, `yarn` (2+) or `bun` |
| `git.commit` | `true` | Commit the release |
| `git.tag` | `true` | Create an annotated tag |
| `git.push` | `true` | `git push --follow-tags` (skipped without a remote) |
| `git.requireCleanDir` | `true` | Abort when the working tree is dirty |
| `git.requireBranch` | `false` | Only release from this branch, e.g. `"main"` |
| `git.commitMessage` | `"chore(release): v${version}"` | Commit message template |
| `git.tagName` | `"v${version}"` | Tag name template (also used to find the last tag) |
| `git.tagAnnotation` | `"Release ${version}"` | Tag message template |
| `npm.publish` | `true` | Publish after pushing |
| `npm.tag` | `false` | dist-tag; `false` = preid for prereleases, `latest` otherwise |
| `npm.access` | `false` | `"public"`, `"restricted"` or `false` |
| `changelog.*` | see [Changelog](#changelog) | |
| `github.release` | `false` | Create a GitHub release |
| `github.draft` | `false` | Create it as a draft |
| `github.releaseName` | `"v${version}"` | Release title template |
| `github.notes` | `"${changelog}"` | Release notes template |
| `github.tokenEnv` | `"GITHUB_TOKEN"` | Env variable holding the token |
| `github.repo` | `false` | `"owner/name"`, or from the git remote |
| `rust.publish` | `true` | Run `cargo publish` |
| `python.publish` | `true` | Build and upload to PyPI |
| `java.publish` | `false` | Run `mvn deploy` or `gradle publish` |
| `hooks.beforeBump` / `afterBump` / `afterRelease` | `[]` | Shell commands |

Templates (`commitMessage`, `tagName`, `tagAnnotation`, hooks) may use `${version}`, `${latestVersion}`, `${name}`; unknown placeholders are left as written.

Example for a pnpm monorepo-less project released from `main` with a GitHub-linked changelog:

```json
{
  "packageManager": "pnpm",
  "git": { "requireBranch": "main" },
  "npm": { "access": "public" },
  "changelog": { "commitUrl": "https://github.com/me/repo/commit/${hash}" },
  "hooks": { "beforeBump": ["pnpm typecheck", "pnpm test"], "afterBump": ["pnpm build"] }
}
```

## Editor support

`.shipeasy.json` has a JSON Schema with a description and the default of every option. `shipeasy init` adds the line for you; add it to an existing file for completion and validation in VS Code and other editors:

```json
{ "$schema": "https://shipeasy.web.app/schema.json" }
```

The same file ships in the package as `shipeasy/schema.json`.

## Programmatic API

Everything the CLI does is available as a typed function:

```ts
import { release, resolveConfig, semver } from 'shipeasy';

const result = await release({
  increment: 'minor',          // or 'auto', '2.0.0', ...
  dryRun: true,
  config: { changelog: { file: 'HISTORY.md' } },
});

console.log(result.version, result.tagName, result.changelog);

semver.increment('1.2.3', 'prerelease', 'rc'); // "1.2.4-rc.0"
```

`release()` accepts `cwd`, `configPath`, `logger`, `confirm`, `now`, `env`, `fetch`, `openUrl` and an `executor` (the process runner — handy for testing, since it receives every git/npm call). It resolves with `{ name, previousVersion, version, tagName, committed, tagged, pushed, published, changelog, githubRelease, githubReleaseVia, dryRun }` and throws a `ShipeasyError` for expected failures.

## Releasing from CI

```yaml
- run: pnpm install --frozen-lockfile
- run: pnpm shipeasy --ci          # no prompt
  env:
    NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}   # for github.release (needs `contents: write`)
```

Check out with full history and tags (`fetch-depth: 0`) so `auto` can see the commits since the last tag, and make sure the job is allowed to push to the branch.

## Project layout

```
src/
  cli/        cli.ts, bin.ts          argument parsing and the executable entry point
  commands/   release.ts, init.ts     the release pipeline and `shipeasy init`
  config/     config.ts               defaults, validation, layering, loading
  core/       pure logic, no I/O      semver, conventional, changelog, version, template, errors
  package/    pkg.ts, pm.ts           package.json / lockfile edits; go, rust, python, java
  system/     exec, logger, browser   process runner (writes skipped in dry-run), logging, opening URLs
  vcs/        git.ts, github.ts       git operations, GitHub repo parsing and release API
  index.ts                            public API
test/         mirrors src/ (node:test, includes integration tests on real temporary git repos)
docs/         the documentation site (Astro Starlight; never published to npm)
```

## Documentation site

The docs live in [`docs/`](./docs): an [Astro](https://astro.build) + [Starlight](https://starlight.astro.build) site (its own `package.json` and `pnpm-lock.yaml`) with search, light/dark theme and five languages: English, Türkçe, Русский, Español and Deutsch. Every page is a real static HTML document with a canonical URL, `hreflang` alternates, Open Graph / Twitter tags, JSON-LD, a sitemap and `robots.txt`.

Pages are markdown in `docs/src/content/docs/` (English at the top level, translations in `tr/`, `ru/`, `es/` and `de/`); each file has a `title` and a `description` in its frontmatter. It is **not part of the npm package**: the root `package.json` publishes only `dist/`, the README, the license and `schema.json` (`files` whitelist) — check with `pnpm pack --dry-run`.

```sh
pnpm docs:dev     # http://localhost:4321
pnpm docs:build   # static site in docs/dist (pnpm --dir docs install first)
```

**Firebase Hosting:** copy `docs/.env.example` to `docs/.env.production`, then `cd docs && pnpm build && pnpm dlx firebase-tools deploy --only hosting`. **Vercel:** set **Root Directory** to `docs`; `docs/vercel.json` has the rest.

## Comparison

### Speed

| | shipeasy | release-it | Faster |
| --- | --- | --- | --- |
| Full release | 0.67 s | 1.52 s | 2.3× |
| Dry run | 0.39 s | 0.85 s | 2.2× |
| Start (`--version`) | 0.06 s | 0.30 s | 5.2× |

Medians of 7 runs with shipeasy 0.5.1 and release-it 21.3.0 with its changelog plugin (Intel i7-9700, Windows, Node.js 26). Each release covers 10 commits, a changelog, a commit, a tag and a push to a local repository; publishing to npm is not included. Run it yourself: `pnpm benchmark`.

### Features

| | Version comes from | Packages installed | Monorepos | GitLab releases | Undo a release |
| --- | --- | --- | --- | --- | --- |
| **shipeasy** | commits, or your choice | 1 | Yes | No | Yes |
| release-it | your choice, or commits with a plugin | 151 | Plugin | Yes | No |
| semantic-release | commits | 427 | Community | Plugin | No |
| Changesets | a change file per change | 40 | Yes | No | No |
| np | your choice | 356 | No | No | No |
| release-please | commits | 163 | Yes | No | No |

Measured in December 2026. The [full comparison](https://shipeasy.web.app/comparison/) has the versions, the method, and when each of the others is the better choice.

Coming from release-it? Follow the [migration guide](https://shipeasy.web.app/migrate-from-release-it/).

## Development

Development needs Node ≥ 22.18 (tests run TypeScript natively); the published package runs on Node ≥ 20.

```sh
pnpm install
pnpm test        # node:test, includes integration tests against real temporary git repos
pnpm typecheck
pnpm build
pnpm benchmark   # time shipeasy against release-it (about a minute)
pnpm release:dry # shipeasy releasing itself, as a preview
```

MIT licensed.
