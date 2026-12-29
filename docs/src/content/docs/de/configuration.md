---
title: "Konfiguration"
description: "Lege Optionen in .shipeasy.json ab oder unter dem Schlüssel \"shipeasy\" in package.json. Alle Optionen sind optional, und unbekannte oder falsch typisierte…"
---

Lege Optionen in `.shipeasy.json` ab oder unter dem Schlüssel `"shipeasy"` in `package.json`. Alle Optionen sind optional, und **unbekannte oder falsch typisierte Optionen werden abgelehnt**, mit einer Meldung, die die Option benennt. CLI-Flags überschreiben die Datei.

| Option | Standard | Beschreibung |
| --- | --- | --- |
| `preid` | `"beta"` | Prerelease-Bezeichner |
| `ecosystem` | `"auto"` | `auto`, `npm`, `go`, `rust`, `python` oder `java`; siehe [Erkennung](/de/languages/) |
| `packageManager` | `"auto"` | `auto`, `npm`, `pnpm`, `yarn` (2+) oder `bun` |
| `git.commit` | `true` | Das Release committen |
| `git.tag` | `true` | Einen annotierten Tag erstellen |
| `git.push` | `true` | `git push --follow-tags` (ohne Remote übersprungen) |
| `git.requireCleanDir` | `true` | Abbrechen, wenn der Working Tree unsauber ist |
| `git.requireBranch` | `false` | Nur von diesem Branch aus releasen, z. B. `"main"` |
| `git.commitMessage` | `"chore(release): v${version}"` | Vorlage für die Commit-Nachricht |
| `git.tagName` | `"v${version}"` | Vorlage für den Tag-Namen (wird auch zum Finden des letzten Tags genutzt) |
| `git.tagAnnotation` | `"Release ${version}"` | Vorlage für die Tag-Nachricht |
| `npm.publish` | `true` | Nach dem Push veröffentlichen |
| `npm.tag` | `false` | Dist-Tag; `false` = preid bei Prereleases, sonst `latest` |
| `npm.access` | `false` | `"public"`, `"restricted"` oder `false` |
| `changelog.*` | siehe [Changelog](/de/changelog/) | |
| `github.release` | `false` | Ein GitHub-Release erstellen |
| `github.draft` | `false` | Als Entwurf erstellen |
| `github.releaseName` | `"v${version}"` | Vorlage für den Release-Titel |
| `github.notes` | `"${changelog}"` | Vorlage für die Release Notes |
| `github.tokenEnv` | `"GITHUB_TOKEN"` | Umgebungsvariable, die den Token enthält |
| `github.repo` | `false` | `"owner/name"`, oder aus dem Git-Remote |
| `go.warmProxy` | `true` | Nach dem Tag-Push den Go-Modul-Proxy danach fragen |
| `mobile.android` | `"android/app/build.gradle"` | Android-`build.gradle`, dessen `versionCode` / `versionName` aktualisiert werden; `false` überspringt |
| `mobile.ios` | `"ios/App/App.xcodeproj/project.pbxproj"` | Xcode-Projekt, dessen Version und Build-Nummer aktualisiert werden; `false` überspringt |
| `mobile.versionCode` | `"increment"` | `increment` (+1) oder `semver` (`major*1.000.000 + minor*1.000 + patch`) |
| `rust.publish` | `true` | `cargo publish` ausführen |
| `python.publish` | `true` | Bauen und zu PyPI hochladen |
| `java.publish` | `false` | `mvn deploy` oder `gradle publish` ausführen |
| `hooks.beforeBump` / `afterBump` / `afterRelease` | `[]` | Shell-Befehle |

Vorlagen (`commitMessage`, `tagName`, `tagAnnotation`, Hooks) dürfen `${version}`, `${latestVersion}`, `${name}` verwenden; unbekannte Platzhalter bleiben unverändert stehen.

Beispiel für ein Projekt ohne Monorepo mit pnpm, das von `main` aus released wird und einen Changelog mit GitHub-Links hat:

```json
{
  "packageManager": "pnpm",
  "git": { "requireBranch": "main" },
  "npm": { "access": "public" },
  "changelog": { "commitUrl": "https://github.com/me/repo/commit/${hash}" },
  "hooks": { "beforeBump": ["pnpm typecheck", "pnpm test"], "afterBump": ["pnpm build"] }
}
```

## Editor-Unterstützung

Die Konfigurationsdatei hat ein JSON Schema mit Beschreibung und Standardwert jeder Option. `shipeasy init` fügt die Zeile `$schema` für dich hinzu; in eine bestehende Datei eingefügt, bekommst du Vervollständigung und Validierung in VS Code und anderen Editoren:

```json
{
  "$schema": "https://shipeasy.web.app/schema.json"
}
```

Dieselbe Datei liegt im Paket als `shipeasy/schema.json`.
