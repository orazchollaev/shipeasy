---
title: "Configuration"
description: "Put options in .shipeasy.json, or under a \"shipeasy\" key in package.json. All options are optional and unknown or wrongly typed options are rejected with a…"
---

Put options in `.shipeasy.json`, or under a `"shipeasy"` key in `package.json`. All options are optional and **unknown or wrongly typed options are rejected** with a message naming the option. CLI flags override the file.

| Option | Default | Description |
| --- | --- | --- |
| `preid` | `"beta"` | Prerelease identifier |
| `ecosystem` | `"auto"` | `auto`, `npm`, `go`, `rust`, `python` or `java`; see [detection](/languages/) |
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
| `changelog.*` | see [Changelog](/changelog/) | |
| `github.release` | `false` | Create a GitHub release |
| `github.draft` | `false` | Create it as a draft |
| `github.releaseName` | `"v${version}"` | Release title template |
| `github.notes` | `"${changelog}"` | Release notes template |
| `github.tokenEnv` | `"GITHUB_TOKEN"` | Env variable holding the token |
| `github.repo` | `false` | `"owner/name"`, or from the git remote |
| `go.warmProxy` | `true` | After pushing the tag, ask the Go module proxy for it |
| `mobile.android` | `"android/app/build.gradle"` | Android `build.gradle` whose `versionCode` / `versionName` are updated; `false` skips it |
| `mobile.ios` | `"ios/App/App.xcodeproj/project.pbxproj"` | Xcode project whose version and build number are updated; `false` skips it |
| `mobile.versionCode` | `"increment"` | `increment` (+1) or `semver` (`major*1,000,000 + minor*1,000 + patch`) |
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

The config file has a JSON Schema with a description and the default of every option. `shipeasy init` adds the `$schema` line for you; add it to an existing file to get completion and validation in VS Code and other editors:

```json
{
  "$schema": "https://shipeasy.web.app/schema.json"
}
```

The same file ships in the package as `shipeasy/schema.json`.
