---
title: "Vergleich"
description: "shipeasy im Vergleich mit release-it, semantic-release, Changesets, np und release-please, und wann eines davon die bessere Wahl ist."
tableOfContents: false
---

Diese Werkzeuge lösen dasselbe Problem auf unterschiedliche Weise. Der größte Unterschied: woher die Versionsnummer kommt und wer das Release startet.

| Werkzeug | So entsteht ein Release | Die Version kommt aus |
| --- | --- | --- |
| **shipeasy** | ein Befehl, lokal oder in der CI | Commits oder deiner Wahl |
| [release-it](https://github.com/release-it/release-it) | ein Befehl, lokal oder in der CI | deiner Wahl oder, mit Plugin, Commits |
| [semantic-release](https://semantic-release.org) | Push auf den Release-Branch; den Rest erledigt die CI | Commits |
| [Changesets](https://changesets.dev) | Änderungsdateien mergen, dann versionieren und veröffentlichen | der Datei, die zu jeder Änderung geschrieben wird |
| [np](https://github.com/sindresorhus/np) | Fragen auf deinem Rechner beantworten | deiner Wahl |
| [release-please](https://github.com/googleapis/release-please) | einen Release-Pull-Request auf GitHub mergen | Commits |

## Funktionen

| | shipeasy | release-it | semantic-release | Changesets | np | release-please |
| --- | --- | --- | --- | --- | --- | --- |
| Schreibt eine Changelog-Datei | Ja | Plugin | Plugin | Ja | Nein | Ja |
| Publiziert auf npm | Ja | Ja | Ja | Ja | Ja | Nein |
| Monorepos | Ja | Plugin | Community | Ja | Nein | Ja |
| Außer npm | Go, Rust, Python, Java, App-Versionen | Plugin | Plugin | Nur Versionen | Nein | Viele Sprachen |
| GitLab-Releases | Nein | Ja | Plugin | Nein | Nein | Nein |
| Plugin-System | Nein | Ja | Ja | Nein | Nein | Eingebaute |
| Fertiges Release zurückrollen | Ja | Nein | Nein | Nein | Nein | Nein |

„Nein“ heißt, dass die Dokumentation des Werkzeugs es nicht beschreibt. np rollt von selbst zurück, wenn das Veröffentlichen scheitert.

## Installationsgröße

| | Version | Installierte Pakete | Größe | Node.js |
| --- | --- | --- | --- | --- |
| **shipeasy** | 0.5.1 | 1 | 0,2 MB | 20 oder neuer |
| Changesets | 3.2.0 | 40 | 2,2 MB | 22.11 oder neuer |
| release-it | 21.3.0 | 151 | 30 MB | 22.22 oder neuer |
| release-please | 17.13.1 | 163 | 91 MB | 22 oder neuer |
| np | 12.1.1 | 356 | 38 MB | 22 oder neuer |
| semantic-release | 26.0.3 | 427 | 52 MB | 26.13 oder neuer |

Gemessen im Dezember 2026 unter Windows: `npm install <paket>` in einem leeren Projekt, gezählt wurde alles in `node_modules`. release-please läuft meist als GitHub Action und np ist oft global installiert, dann belasten sie dein Projekt nicht.

## Geschwindigkeit

shipeasy erledigt dasselbe Release mehr als doppelt so schnell wie release-it:

| | shipeasy | release-it | Schneller |
| --- | --- | --- | --- |
| Ganzes Release | 0,67 s | 1,52 s | 2,3× |
| Dry Run | 0,39 s | 0,85 s | 2,2× |
| Start (`--version`) | 0,06 s | 0,30 s | 5,2× |

Mediane aus 7 Läufen im Dezember 2026 mit shipeasy 0.5.1 und release-it 21.3.0 samt Changelog-Plugin, auf einem Intel i7-9700 mit Windows und Node.js 26. Jedes Release umfasst 10 Commits, Changelog, Commit, Tag und Push in ein lokales Repository. Das Veröffentlichen auf npm ist nicht enthalten, denn diese Zeit hängt von npm und deinem Netz ab. Selbst messen: `pnpm benchmark` ([Quelltext](https://github.com/orazchollaev/shipeasy/blob/main/scripts/benchmark.ts)). Die anderen Werkzeuge teilen die Arbeit anders auf und wurden deshalb nicht gemessen.

## Welches passt zu dir

- **shipeasy**: du willst einen Befehl für das ganze Release, vorher eine Vorschau und keine zusätzlichen Abhängigkeiten. Gut für Pakete für npm, Go, Rust, Python und Java und kleine Monorepos.
- **release-it**: du brauchst GitLab oder ein Plugin für etwas Ungewöhnliches.
- **semantic-release**: jeder Merge soll veröffentlicht werden, ohne dass jemand entscheidet.
- **Changesets**: ein größeres Monorepo mit vielen Beitragenden, in dem Release Notes mit jedem Pull Request von Hand geschrieben werden.
- **np**: du veröffentlichst ein einzelnes npm-Paket vom eigenen Rechner und willst geführte Fragen und viele Sicherheitsprüfungen.
- **release-please**: dein Team will jedes Release als Pull Request auf GitHub prüfen, oder ihr nutzt eine Sprache, die shipeasy nicht unterstützt.

shipeasy ist auch das jüngste davon. Die erste Version erschien im Dezember 2026, die anderen sind seit Jahren im Einsatz. Wenn dir eine lange Erfolgsgeschichte am wichtigsten ist, nimm eines von ihnen.

Du kommst von release-it? Siehe [Umstieg von release-it](/de/migrate-from-release-it/).
