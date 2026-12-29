---
title: "Funktionsweise"
description: "Alle Schritte eines shipeasy-Releases der Reihe nach: Vorprüfungen, Versionswahl, Hooks, Changelog, Commit, Tag, Push und Veröffentlichung."
---

## Ablauf eines Releases

shipeasy führt diese Schritte der Reihe nach aus und bricht beim ersten Fehler ab:

| # | Schritt | Details |
| - | ---- | ------- |
| 1 | **Preflight** | Ist das ein Git-Repository? Ist das Arbeitsverzeichnis sauber? Bist du auf `git.requireBranch`? Ist der Tag frei? |
| 2 | **Version bestimmen** | Aus dem übergebenen Inkrement oder aus den Commits seit dem letzten Tag (`auto`). |
| 3 | **Plan + Bestätigung** | Gibt den Plan aus und fragt `Proceed? (y/N)`. Wird mit `--yes`/`--ci` übersprungen. |
| 4 | `hooks.beforeBump` | Deine Shell-Befehle, z. B. Tests. Es wurde noch nichts geändert, ein Fehler ist also unkritisch. |
| 5 | **Dateien schreiben** | Die Version in der Projektdatei (`package.json`, `Cargo.toml`, …) und in ihrem Lockfile und ein neuer Abschnitt in `CHANGELOG.md`. |
| 6 | `hooks.afterBump` | z. B. neu bauen, damit die Artefakte die neue Version tragen. |
| 7 | **Git** | `git add` der geänderten Dateien → `git commit` → annotierter `git tag` → `git push --follow-tags`. |
| 8 | **Veröffentlichen** | Das übliche Werkzeug deiner Sprache: `npm publish`, `cargo publish`, … Siehe [Rust, Python und Java](/de/languages/). |
| 9 | **GitHub-Release** | Optional: erstellt ein Release für den Tag, mit dem Changelog-Abschnitt als Notes. |
| 10 | `hooks.afterRelease` | z. B. benachrichtigen, Docs deployen. |

Ein paar Details, die du kennen solltest:

- Die Formatierung bleibt erhalten: shipeasy ändert nur die Version und behält deine Einrückung und Zeilenenden bei.
- Gibt es kein Git-Remote, wird der Push mit einer Warnung übersprungen.
- Private Pakete (`"private": true`) werden nie veröffentlicht.
- Ein Dry-Run meldet Preflight-Probleme (unsauberer Tree, falscher Branch …) als Warnungen, statt abzubrechen.

## Version wählen

`shipeasy [increment]` akzeptiert:

| Inkrement | Ergebnis ausgehend von `1.2.3` |
| --------- | ------------------- |
| `patch` | `1.2.4` |
| `minor` | `1.3.0` |
| `major` | `2.0.0` |
| `prepatch` / `preminor` / `premajor` | `1.2.4-beta.0` / `1.3.0-beta.0` / `2.0.0-beta.0` |
| `prerelease` | `1.2.4-beta.0`, dann `1.2.4-beta.1`, … (Bezeichner aus `--preid` / `preid`) |
| `1.4.0` oder `v1.4.0` | genau diese Version (muss größer als die aktuelle sein) |
| `auto` *(Standard)* | abgeleitet aus den Commits seit dem letzten Tag |

Regeln von `auto`:

- jeder Commit mit `!` (`feat!:`) oder einem `BREAKING CHANGE:`-Footer → shipeasy fragt: **major** oder **minor**? Mit `--yes`/`--ci` und im Dry Run gilt die Empfehlung: **minor** in `0.x`, **major** ab `1.0.0`
- sonst jedes `feat` → **minor**
- sonst jeder andere Commit → **patch**
- keine Commits seit dem letzten Tag → Fehler („Nothing to release")
- aktuell auf einem Prerelease (`1.0.0-beta.0`) → setzt das Prerelease fort (`1.0.0-beta.1`)

Der „letzte Tag" ist der neueste von `HEAD` aus erreichbare Tag, der zu `git.tagName` passt (Standard `v*`). Ein Repository ohne Tags gilt als „alles ist neu".

Prereleases werden unter einem Dist-Tag veröffentlicht, das nach dem Bezeichner benannt ist (`beta`), sodass `latest` nie versehentlich verschoben wird. Überschreibe das mit `--tag` oder `npm.tag`.
