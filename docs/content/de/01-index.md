# Einführung

Release-Automatisierung ohne Abhängigkeiten und mit vollständiger Typsicherheit für npm- und pnpm-Pakete – eine kleine, modulare Alternative zu `release-it`.

Ein Befehl erhöht die Version, **schreibt einen neuen Abschnitt in `CHANGELOG.md`**, committet, taggt, pusht und veröffentlicht. Alles ist konfigurierbar, und `--dry-run` zeigt vorab genau, was passieren würde.

## Installation

```sh
npm  install --save-dev shipeasy
pnpm add     --save-dev shipeasy
```

Oder ohne Installation ausführen: `npx shipeasy` / `pnpm dlx shipeasy`. Erfordert Node ≥ 20.

Lege ein Script an, damit das ganze Team denselben Einstiegspunkt nutzt:

```json
{ "scripts": { "release": "shipeasy" } }
```

## Schnellstart

```sh
pnpm release --dry-run   # 1. preview: prints the plan and the changelog, changes nothing
pnpm release             # 2. real release (asks for confirmation)
pnpm release minor       # force a minor bump
pnpm release 2.0.0       # explicit version
pnpm release prerelease  # 1.0.0 -> 1.0.1-beta.0, published under the "beta" dist-tag
```

Schreibe deine Commits als [Conventional Commits](https://www.conventionalcommits.org) (`feat: ...`, `fix(api): ...`, `feat!: ...`), und shipeasy ermittelt Version und Changelog für dich.
