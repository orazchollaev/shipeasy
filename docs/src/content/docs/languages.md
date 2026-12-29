---
title: "Rust, Python and Java"
description: "Release Rust crates, Python packages and Maven or Gradle projects with shipeasy: version bump, changelog, git tag, push and publish."
---

shipeasy finds the project file, updates the version in it and publishes with the usual tool of the language. Changelog, tags, GitHub releases, hooks, `--dry-run`, `--resume` and `undo` work as for npm.

```sh
npx shipeasy --dry-run
```

| | Rust | Python | Java |
| --- | --- | --- | --- |
| Version in | `Cargo.toml`, `Cargo.lock` | `pyproject.toml`, `uv.lock` | `pom.xml`, `gradle.properties`, `build.gradle(.kts)` |
| Published with | `cargo publish` | Poetry, uv, `build` + `twine` | `mvn deploy`, `gradle publish` |
| Publishes by default | yes | yes | no |

The first match wins: a `package.json` with a version, `go.mod`, `Cargo.toml`, `pyproject.toml`, then `pom.xml` or `build.gradle`. Set `"ecosystem"` to choose yourself. shipeasy itself needs Node 20 or newer: `npx shipeasy`.

To skip publishing, pass `--no-publish` or set `rust.publish` / `python.publish` to `false`. Before a release that publishes, shipeasy checks that the tool is installed.

## Rust

- A crate with `publish = false` is not published.
- `version.workspace = true` is not supported.

## Python

- Prereleases are written the Python way: `1.1.0-beta.0` becomes `1.1.0b0`. Only `alpha`, `beta` and `rc` work with `--preid`.
- Dynamic versions (`dynamic = ["version"]`) are not supported.

## Java

- `1.2.0-SNAPSHOT` is released as `1.2.0`, or higher when the commits ask for it. The next SNAPSHOT version is up to you.
- Maven modules get the new parent version, and `${revision}` works.
- Publishing is off by default, because the build file must first say where to publish. Turn it on with:

```json
{ "java": { "publish": true } }
```

:::note[Note]
`--workspaces` works with npm and Go only.
:::
