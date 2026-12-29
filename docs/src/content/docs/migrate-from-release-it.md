---
title: "Migrate from release-it"
description: "Move a project from release-it to shipeasy: matching options, hooks and commands, how to keep your tag names, and what works differently."
---

For most npm packages the move takes one config file. Your existing tags and `CHANGELOG.md` stay as they are; shipeasy adds new sections on top. It also [installs 1 package instead of 151](/comparison/#install-size).

## Check first

Stay with release-it if you depend on any of these, because shipeasy has no equivalent:

- GitLab releases
- release-it plugins, other than `@release-it/conventional-changelog`
- files attached to the GitHub release (`github.assets`)
- publishing from a subfolder (`npm.publishPath`) or extra publish arguments (`npm.publishArgs`), except `--access`
- publishing with Yarn or Bun

## Steps

1. Swap the packages:

   ```sh
   npm uninstall release-it @release-it/conventional-changelog
   npm install --save-dev shipeasy
   ```

2. Create the config. `init` detects your scripts, branch and GitHub remote:

   ```sh
   npx shipeasy init
   ```

3. Look at your tags with `git tag`. **If they have no `v` (`1.4.0`, not `v1.4.0`), set the tag name**:

   ```json
   { "git": { "tagName": "${version}" } }
   ```

   Without this, shipeasy looks for `v*` tags, finds none, and puts your whole history into the next changelog section.

4. Copy over your other settings with the tables below, then delete `.release-it.json` (or the `release-it` key in `package.json`).

5. Change the script to `"release": "shipeasy"`, commit, and preview:

   ```sh
   npm run release -- --dry-run
   ```

   Check the version, the tag name and the list of commits before the first real release.

## Example

Before, `.release-it.json`:

```json
{
  "git": {
    "commitMessage": "chore: release v${version}",
    "requireBranch": "main"
  },
  "github": { "release": true },
  "hooks": { "before:init": ["npm test"], "after:bump": "npm run build" },
  "plugins": {
    "@release-it/conventional-changelog": {
      "preset": "conventionalcommits",
      "infile": "CHANGELOG.md"
    }
  }
}
```

After, `.shipeasy.json`:

```json
{
  "$schema": "https://shipeasy.web.app/schema.json",
  "git": {
    "commitMessage": "chore: release v${version}",
    "requireBranch": "main"
  },
  "github": { "release": true },
  "hooks": { "beforeBump": ["npm test"], "afterBump": ["npm run build"] }
}
```

The changelog needs no plugin and is on by default.

## Options

| release-it | shipeasy |
| --- | --- |
| `git.commitMessage`, `git.tagName`, `git.tagAnnotation` | same names |
| `git.commit`, `git.tag`, `git.push`, `git.requireBranch` | same names; `requireBranch` takes one branch |
| `git.requireCleanWorkingDir` | `git.requireCleanDir` |
| `npm.publish`, `npm.tag` | same names |
| `npm.publishArgs: ["--access public"]` | `npm.access: "public"` |
| `npm.publishPackageManager` | `packageManager` (`npm`, `pnpm`, `yarn`, `bun`, detected by default) |
| `github.release`, `github.draft`, `github.releaseName` | same names |
| `github.releaseNotes` | `github.notes`, a text template instead of a command |
| `github.tokenRef` | `github.tokenEnv` |
| `github.web` | not needed: without a token the browser opens by itself |
| conventional-changelog `infile`, `header` | `changelog.file`, `changelog.header` |
| conventional-changelog `preset.types` | `changelog.sections` |

Default texts differ. To keep the ones from release-it, set `git.commitMessage` and `github.releaseName` to `"Release ${version}"`. For headings that link to the diff, set [`changelog.heading`](/changelog/).

## Hooks

| release-it | shipeasy |
| --- | --- |
| `before:init`, `before:bump` | `hooks.beforeBump` |
| `after:bump`, `before:release` | `hooks.afterBump` |
| `after:release` | `hooks.afterRelease` |
| hooks around one plugin, such as `after:git:release` | none |

Hooks are always arrays. They can use `${version}`, `${latestVersion}`, `${name}` and `${tagName}`; `${changelog}` and `${repo.*}` are not available.

## Commands

| release-it | shipeasy |
| --- | --- |
| `release-it` | `shipeasy` |
| `release-it minor`, `release-it 2.0.0` | `shipeasy minor`, `shipeasy 2.0.0` |
| `release-it --preRelease=beta` | `shipeasy prerelease --preid beta` |
| `release-it major --preRelease=beta` | `shipeasy premajor --preid beta` |
| `release-it --ci` | `shipeasy --ci` |
| `release-it --dry-run` | `shipeasy --dry-run` |
| `release-it --no-npm.publish` | `shipeasy --no-npm` |
| `release-it --no-git.push` | `shipeasy --no-push` |
| `release-it --github.release` | `shipeasy --github-release` |

## What works differently

- **The version comes from your commits.** release-it asks you to pick one unless a plugin decides. shipeasy reads the [Conventional Commits](https://www.conventionalcommits.org) and asks once, for the whole plan. Pass `minor` or `2.0.0` to decide yourself.
- **Only release files are committed.** release-it stages every changed tracked file. shipeasy stages only the files it changed itself: `package.json`, `package-lock.json`, the changelog and native app versions. If a hook rebuilds a tracked `dist/`, that change is not in the release commit.
- **No npm login check up front.** Run `npm whoami` before your first release. If publishing fails, log in and continue with `shipeasy --resume`.
- **You can go back.** [`shipeasy undo`](/recovery/) rolls back the last release.

## Monorepos

If you ran release-it once per workspace, replace those scripts and configs with one config in the root and `shipeasy --workspaces`. Each package gets its own version, and its tags are named `@me/core@1.2.0`. If your existing tags look different, set `git.tagName`, for example `"${name}-v${version}"`. See [Monorepos](/monorepos/).
