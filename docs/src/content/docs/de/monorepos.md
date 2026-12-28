---
title: "Monorepos"
description: "Veröffentliche jedes Paket eines Workspaces einzeln: Jedes bekommt eigene Version, eigenen Tag, eigenen Commit und eigenes Changelog."
---

Veröffentliche jedes Paket eines Workspaces einzeln: Jedes bekommt eigene Version, eigenen Tag, eigenen Commit und eigenes Changelog.

```sh
shipeasy --workspaces --dry-run     # Vorschau
shipeasy --workspaces               # jedes geänderte Paket veröffentlichen
shipeasy -w --filter @me/core       # nur dieses Paket (und abhängige Pakete)
shipeasy -w minor                   # Minor-Bump für alle öffentlichen Pakete erzwingen
```

## Pakete finden

Workspaces werden aus `pnpm-workspace.yaml` oder dem Feld `workspaces` der Root-`package.json` gelesen. Die Muster `*`, `**` und `!negations` werden unterstützt. Private Pakete werden übersprungen.

## Was ein Release tut

- **Nur geänderte Pakete.** Es zählen Commits, die den Paketordner seit dem eigenen letzten Tag berührt haben. Der Bump ergibt sich daraus, daher wird `core` nicht veröffentlicht, nur weil sich `cli` geändert hat.
- **Eigener Tag, Commit und eigenes Changelog.** Zum Beispiel `@me/core@1.2.0`, `chore(release): @me/core@1.2.0` und `packages/core/CHANGELOG.md`. Anpassbar über `git.tagName` und `git.commitMessage`; die Variable `${name}` steht zur Verfügung.
- **Paketname im Titel des GitHub-Releases.** Zum Beispiel `v1.2.0@me/core`, damit sich Releases verschiedener Pakete leicht unterscheiden lassen. Anpassbar über `github.releaseName`.
- **Eine Bestätigung** für den gesamten Plan. Die gemeinsame Konfiguration wird aus dem Repository-Root gelesen.

## Abhängige Pakete folgen

Hängt `cli` von `core` ab und wird `core` veröffentlicht, wird der Bereich in `cli` aktualisiert (`^1.0.0` → `^2.0.0`) und `cli` erhält ein Patch-Release. Bereiche wie `workspace:*` bleiben unberührt. Abhängigkeiten werden immer vor den Paketen veröffentlicht, die von ihnen abhängen.

:::note[Hinweis]
Auch eine exakte Version ist möglich: `shipeasy -w --filter @me/core 3.0.0`. Ohne `--filter` erhalten sie alle öffentlichen Pakete. Im Code nutze `releaseWorkspaces(options)`.
:::
