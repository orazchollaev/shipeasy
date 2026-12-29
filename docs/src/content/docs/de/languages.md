---
title: "Rust, Python und Java"
description: "Rust-Crates, Python-Pakete und Maven- oder Gradle-Projekte mit shipeasy releasen: Version, Changelog, Git-Tag, Push und Veröffentlichung."
---

shipeasy findet die Projektdatei, aktualisiert die Version darin und veröffentlicht mit dem üblichen Werkzeug der Sprache. Changelog, Tags, GitHub-Releases, Hooks, `--dry-run`, `--resume` und `undo` funktionieren wie bei npm.

```sh
npx shipeasy --dry-run
```

| | Rust | Python | Java |
| --- | --- | --- | --- |
| Version in | `Cargo.toml`, `Cargo.lock` | `pyproject.toml`, `uv.lock` | `pom.xml`, `gradle.properties`, `build.gradle(.kts)` |
| Veröffentlicht mit | `cargo publish` | Poetry, uv, `build` + `twine` | `mvn deploy`, `gradle publish` |
| Veröffentlicht standardmäßig | ja | ja | nein |

Der erste Treffer zählt: eine `package.json` mit Version, `go.mod`, `Cargo.toml`, `pyproject.toml`, dann `pom.xml` oder `build.gradle`. Mit `"ecosystem"` wählst du selbst. shipeasy braucht Node 20 oder neuer: `npx shipeasy`.

Ohne Veröffentlichung geht es mit `--no-publish` oder `rust.publish` / `python.publish` auf `false`. Vor einem Release mit Veröffentlichung prüft shipeasy, ob das Werkzeug installiert ist.

## Rust

- Ein Crate mit `publish = false` wird nicht veröffentlicht.
- `version.workspace = true` wird nicht unterstützt.

## Python

- Vorabversionen werden im Python-Format geschrieben: Aus `1.1.0-beta.0` wird `1.1.0b0`. Mit `--preid` gehen nur `alpha`, `beta` und `rc`.
- Dynamische Versionen (`dynamic = ["version"]`) werden nicht unterstützt.

## Java

- `1.2.0-SNAPSHOT` wird als `1.2.0` veröffentlicht, oder höher, wenn die Commits es verlangen. Die nächste SNAPSHOT-Version setzt du selbst.
- Maven-Module erhalten die neue Parent-Version, und `${revision}` funktioniert.
- Die Veröffentlichung ist standardmäßig aus, weil die Build-Datei erst festlegen muss, wohin veröffentlicht wird. Einschalten mit:

```json
{ "java": { "publish": true } }
```

:::note[Hinweis]
`--workspaces` funktioniert nur mit npm und Go.
:::
