---
title: "CLI-Referenz"
description: "Alle Kommandozeilen-Flags und Befehle von shipeasy: --dry-run, --workspaces, --preid, --tag, --no-npm, init und mehr."
---

```
shipeasy [increment] [options]
```

| Flag | Bedeutung |
| --- | --- |
| `-d, --dry-run` | Gibt jeden Schritt und den Changelog-Abschnitt aus, ändert nichts |
| `-y, --yes`, `--ci` | Keine Bestätigung abfragen (in nicht interaktiven Shells erforderlich) |
| `--preid <id>` | Prerelease-Bezeichner (Standard `beta`) |
| `--tag <tag>` | npm-Dist-Tag, unter dem veröffentlicht wird |
| `-c, --config <file>` | Diese Konfigurationsdatei verwenden |
| `-w, --workspaces` | Monorepo: jedes geänderte Workspace-Paket einzeln veröffentlichen |
| `--filter <name>` | (mit `--workspaces`) nur dieses Paket; wiederholbar |
| `--resume` | Ein unterbrochenes Release ab dem Schritt fortsetzen, an dem es stehen blieb |
| `--no-git` | Commit, Tag und Push überspringen |
| `--no-push` | Nur den Push überspringen |
| `--no-publish` | In keiner Registry veröffentlichen |
| `--no-npm` | Veröffentlichen auf npm überspringen |
| `--no-changelog` | Changelog diesmal nicht aktualisieren |
| `--github-release` / `--no-github-release` | GitHub-Release für diesen Lauf erstellen (oder überspringen) |
| `--verbose` | Jeden ausgeführten Befehl ausgeben |
| `init` (command) | Erstellt `.shipeasy.json`; mit `--force` zum Überschreiben |
| `undo` (Befehl) | Das letzte Release zurückrollen; `--deprecate` markiert auch die npm-Version als veraltet |
| `-v, --version` / `-h, --help` | |

Der Exit-Code ist `0` bei Erfolg, `1` bei Fehlern und `130`, wenn du die Bestätigung ablehnst.
