---
title: "JavaScript-Paketmanager"
description: "shipeasy erkennt, ob npm, pnpm, Yarn oder Bun dein Paket veröffentlicht (Option packageManager, Standard auto)."
---

shipeasy erkennt, welches Tool dein Paket veröffentlicht (Option `packageManager`, Standard `auto`):

1. das Feld `"packageManager"` in `package.json` (`pnpm@9.1.0`),
2. sonst das Lockfile: `pnpm-lock.yaml`, `bun.lock` oder `.yarnrc.yml`,
3. sonst dieselben beiden in den Ordnern darüber, bis zum Wurzelverzeichnis des Repositorys (Monorepos),
4. sonst npm.

Erzwinge es mit `"packageManager": "pnpm"` in der Konfiguration.

| | npm | pnpm |
| --- | --- | --- |
| Publish-Befehl | `npm publish` | `pnpm publish --no-git-checks` |
| Versions-Bump im Lockfile | `package-lock.json` | nicht nötig (das Lockfile von pnpm enthält keine Paketversion) |

**Yarn** ab Version 2 veröffentlicht mit `yarn npm publish`, **Bun** mit `bun publish`. Projekte mit Yarn 1 veröffentlichen mit `npm publish`.

`--no-git-checks` wird ergänzt, weil pnpm das Veröffentlichen sonst verweigern würde, wenn der Branch nicht mit dem Remote synchron ist; shipeasy hat bereits seine eigenen Preflight-Prüfungen durchgeführt und gepusht.

Der Dist-Tag (`--tag`) und `npm.access` (`public`/`restricted`, nötig für das erste Publish eines Scoped Package) funktionieren mit allen. Hooks sind einfache Shell-Befehle, nutze also, was du magst: `"beforeBump": ["pnpm test"]`.
