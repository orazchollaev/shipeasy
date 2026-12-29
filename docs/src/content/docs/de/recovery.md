---
title: "Resume und Undo"
description: "Ein unterbrochenes Release lässt sich ab dem Schritt fortsetzen, an dem es stehen blieb, und das letzte Release mit shipeasy undo zurückrollen."
---

Ein Release hat mehrere Schritte, und jeder kann scheitern: Das Veröffentlichen verlangt ein Einmalpasswort, ein Hook bricht, das Netz fällt aus. Die meisten Werkzeuge lassen dich dann halb veröffentlicht zurück, etwa mit gepushtem Tag, aber ohne Paket. shipeasy protokolliert jeden Schritt, sodass du fortfahren oder zurückgehen kannst.

## So funktioniert es

Jeder Schritt (`bump`, `afterBump`, `commit`, `tag`, `push`, `publish`, `github`, `afterRelease`) wird nach dem Abschluss in ein kleines Journal in `.git/shipeasy/` geschrieben. Das Journal liegt in `.git`, wird also nie committet und macht den Arbeitsbaum nicht schmutzig. `beforeBump`-Hooks ändern nichts, ein Fehler dort hinterlässt daher kein Journal.

Solange ein Release unfertig ist, wird ein neues mit einem Hinweis abgelehnt, sodass sich zwei Releases nie vermischen.

## Resume

```sh
shipeasy --resume
```

Macht mit dem gescheiterten Schritt weiter und überspringt alles Erledigte: kein zweiter Commit, kein doppelter Tag, dieselbe Version. Behebe zuerst die Ursache (bei npm anmelden, den Hook reparieren) und setze dann fort.

## Undo

```sh
shipeasy undo --dry-run   # zeigt, was rückgängig gemacht würde
shipeasy undo             # fragt nach Bestätigung
shipeasy undo --deprecate # markiert die Version zusätzlich bei npm als veraltet
```

`undo` funktioniert bei einem unfertigen Release und beim letzten abgeschlossenen. Was es tut, hängt davon ab, wie weit das Release kam:

| Das Release kam bis | `undo` macht |
| --- | --- |
| Dateien geschrieben, nicht committet | stellt die Dateien wieder her und entfernt ein angelegtes Changelog |
| committet und getaggt, nicht gepusht | löscht den Tag und verwirft den Release-Commit |
| gepusht | löscht den Remote- und lokalen Tag und **revertiert** den Commit mit einem neuen Commit; die Historie wird nie umgeschrieben |
| auf npm veröffentlicht | nach 72 Stunden lässt sich nichts mehr entfernen, daher gibt es einen Hinweis oder mit `--deprecate` eine Deprecation |
| auf crates.io, PyPI oder Maven veröffentlicht | die Version bleibt dort; shipeasy zeigt, was du tun kannst |

Es verweigert die Arbeit bei schmutzigem Arbeitsbaum oder wenn nach dem Release weitere Commits entstanden sind. Ein GitHub-Release und eine vom Go-Modul-Proxy bereits ausgelieferte Version werden nicht entfernt; shipeasy weist darauf hin.

:::note[Monorepos]
Das Journal gehört zu einem Paketverzeichnis. Führe `--resume` und `undo` im Paket aus, ohne `--workspaces`.
:::
