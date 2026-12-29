---
title: "Go-Module"
description: "shipeasy veröffentlicht auch Go-Module. Go hat keine Versionsdatei: Die Version ist der Git-Tag und Veröffentlichen heißt, den Tag zu pushen. Alles andere…"
---

shipeasy veröffentlicht auch Go-Module. Go hat keine Versionsdatei: **Die Version ist der Git-Tag** und **Veröffentlichen heißt, den Tag zu pushen**. Alles andere (Conventional Commits, Changelog, GitHub-Release, Hooks, `--dry-run`) funktioniert wie bei npm.

```sh
shipeasy --dry-run     # in einem Verzeichnis mit go.mod
shipeasy minor
```

## So funktioniert es

- **Erkennung.** Ein Verzeichnis mit einer `package.json` mit Version ist ein npm-Paket; sonst macht eine `go.mod` es zum Go-Modul. Eine `package.json`, die nur Tooling enthält (ohne `name` und `version`), wird ignoriert. Erzwingen geht mit `"ecosystem": "go"`.
- **Aktuelle Version.** Sie stammt aus dem letzten `v*`-Tag. Ohne Tag beginnt das Modul bei `0.0.0`, ein erstes `feat:` ergibt also `v0.1.0`.
- **Veröffentlichung.** shipeasy committet das Changelog, erstellt den Tag und pusht ihn. Danach fragt es beim Go-Modul-Proxy nach der neuen Version (`go list -m module@version`), damit sie sofort verfügbar ist. Abschalten mit `"go": { "warmProxy": false }`; schlägt die Proxy-Anfrage fehl, gibt es nur eine Warnung.
- Es wird nichts auf npm veröffentlicht, `--no-npm` hat keine Wirkung.

## Hauptversionen

Go verlangt, dass der Modulpfad ab Version 2 auf `/vN` endet. Wechselt ein Release auf Major 2+, schreibt shipeasy die `module`-Zeile der `go.mod` um (`example.com/app` → `example.com/app/v2`) und die Imports in deinen `.go`-Dateien. Andere Module, die deines importieren, müssen ihre Import-Pfade selbst anpassen.

## Workspaces

Mit einer `go.work`-Datei veröffentlicht `shipeasy --workspaces` jedes unter `use` aufgeführte Modul einzeln. Module in Unterverzeichnissen erhalten den Tag `dir/vX.Y.Z` (etwa `api/v0.4.0`), das Root-Modul einfach `vX.Y.Z`. Ein verschachteltes Modul gehört nicht zum darüberliegenden Modul, seine Commits lösen dort also kein Release aus.

:::note[Hinweis]
Go-Module in einem Workspace werden unabhängig voneinander veröffentlicht: shipeasy aktualisiert keine `require`-Zeilen zwischen ihnen.
:::
