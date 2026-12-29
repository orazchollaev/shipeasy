---
title: "Umstieg von release-it"
description: "Ein Projekt von release-it auf shipeasy umstellen: passende Optionen, Hooks und Befehle, bestehende Tag-Namen behalten und was anders funktioniert."
---

Für die meisten npm-Pakete besteht der Umstieg aus einer Konfigurationsdatei. Deine Tags und die `CHANGELOG.md` bleiben, wie sie sind; shipeasy fügt neue Abschnitte oben ein. Außerdem läuft ein Release [mehr als doppelt so schnell](/de/comparison/#geschwindigkeit).

## Vorher prüfen

Bleib bei release-it, wenn du etwas davon brauchst, denn shipeasy hat dafür keinen Ersatz:

- GitLab-Releases
- release-it-Plugins außer `@release-it/conventional-changelog`
- Dateien am GitHub-Release (`github.assets`)
- Veröffentlichen aus einem Unterordner (`npm.publishPath`) oder zusätzliche Argumente (`npm.publishArgs`) außer `--access`
- Veröffentlichen mit Yarn oder Bun

## Schritte

1. Pakete austauschen:

   ```sh
   npm uninstall release-it @release-it/conventional-changelog
   npm install --save-dev shipeasy
   ```

2. Konfiguration anlegen. `init` erkennt deine Skripte, den Branch und das GitHub-Remote:

   ```sh
   npx shipeasy init
   ```

3. Sieh dir deine Tags mit `git tag` an. **Fehlt das `v` (`1.4.0` statt `v1.4.0`), lege den Tag-Namen fest**:

   ```json
   { "git": { "tagName": "${version}" } }
   ```

   Sonst sucht shipeasy nach `v*`-Tags, findet keine und schreibt deine gesamte Historie in den nächsten Changelog-Abschnitt.

4. Übernimm die übrigen Einstellungen anhand der Tabellen unten und lösche dann `.release-it.json` (oder den Schlüssel `release-it` in `package.json`).

5. Ändere das Skript in `"release": "shipeasy"`, committe und sieh dir die Vorschau an:

   ```sh
   npm run release -- --dry-run
   ```

   Prüfe Version, Tag-Namen und Commit-Liste vor dem ersten echten Release.

## Beispiel

Vorher, `.release-it.json`:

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

Nachher, `.shipeasy.json`:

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

Der Changelog braucht kein Plugin und ist standardmäßig aktiv.

## Optionen

| release-it | shipeasy |
| --- | --- |
| `git.commitMessage`, `git.tagName`, `git.tagAnnotation` | gleiche Namen |
| `git.commit`, `git.tag`, `git.push`, `git.requireBranch` | gleiche Namen; `requireBranch` nimmt genau einen Branch |
| `git.requireCleanWorkingDir` | `git.requireCleanDir` |
| `npm.publish`, `npm.tag` | gleiche Namen |
| `npm.publishArgs: ["--access public"]` | `npm.access: "public"` |
| `npm.publishPackageManager` | `packageManager` (`npm`, `pnpm`, `yarn`, `bun`, wird standardmäßig erkannt) |
| `github.release`, `github.draft`, `github.releaseName` | gleiche Namen |
| `github.releaseNotes` | `github.notes`, eine Textvorlage statt eines Befehls |
| `github.tokenRef` | `github.tokenEnv` |
| `github.web` | nicht nötig: ohne Token öffnet sich der Browser von selbst |
| conventional-changelog `infile`, `header` | `changelog.file`, `changelog.header` |
| conventional-changelog `preset.types` | `changelog.sections` |

Die Standardtexte unterscheiden sich. Um die von release-it zu behalten, setze `git.commitMessage` und `github.releaseName` auf `"Release ${version}"`. Für Überschriften mit Link zum Diff nutze [`changelog.heading`](/de/changelog/).

## Hooks

| release-it | shipeasy |
| --- | --- |
| `before:init`, `before:bump` | `hooks.beforeBump` |
| `after:bump`, `before:release` | `hooks.afterBump` |
| `after:release` | `hooks.afterRelease` |
| Hooks um ein einzelnes Plugin, etwa `after:git:release` | keine Entsprechung |

Hooks sind immer Arrays. Verfügbar sind `${version}`, `${latestVersion}`, `${name}` und `${tagName}`, nicht aber `${changelog}` und `${repo.*}`.

## Befehle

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

## Was anders funktioniert

- **Die Version ergibt sich aus deinen Commits.** release-it lässt dich wählen, sofern kein Plugin entscheidet. shipeasy liest die [Conventional Commits](https://www.conventionalcommits.org) und fragt einmal für den gesamten Plan. Mit `minor` oder `2.0.0` entscheidest du selbst.
- **Nur Release-Dateien werden committet.** release-it nimmt jede geänderte, von Git verfolgte Datei auf. shipeasy nimmt nur auf, was es selbst geändert hat: `package.json`, `package-lock.json`, den Changelog und native App-Versionen. Baut ein Hook ein verfolgtes `dist/` neu, landet das nicht im Release-Commit.
- **Keine npm-Anmeldeprüfung vorab.** Führe vor dem ersten Release `npm whoami` aus. Scheitert das Veröffentlichen, melde dich an und mach mit `shipeasy --resume` weiter.
- **Du kannst zurück.** [`shipeasy undo`](/de/recovery/) rollt das letzte Release zurück.

## Monorepos

Wenn du release-it je Workspace ausgeführt hast, ersetze diese Skripte und Konfigurationen durch eine Konfiguration im Stammverzeichnis und `shipeasy --workspaces`. Jedes Paket bekommt seine eigene Version, die Tags heißen `@me/core@1.2.0`. Sehen deine bisherigen Tags anders aus, setze `git.tagName`, zum Beispiel `"${name}-v${version}"`. Siehe [Monorepos](/de/monorepos/).
