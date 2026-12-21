---
title: "GitHub-Releases"
description: "Schalte es ein, und jedes Release erscheint zusätzlich im Tab Releases deines Repositorys, mit dem Changelog-Abschnitt dieser Version als Notes:"
---

Schalte es ein, und jedes Release erscheint zusätzlich im Tab **Releases** deines Repositorys, mit dem Changelog-Abschnitt dieser Version als Notes:

```json
{ "github": { "release": true } }
```

(oder `shipeasy --github-release` für einen einzelnen Lauf).

So funktioniert es:

- Es läuft **nach** dem Push und dem Publish, sodass ein fehlgeschlagener Publish nie ein GitHub-Release hinterlässt. Es nutzt die GitHub-REST-API über das in Node eingebaute `fetch` – ohne zusätzliche Abhängigkeit.
- **Token:** wird aus der Umgebungsvariable gelesen, die `github.tokenEnv` benennt (Standard `GITHUB_TOKEN`), dann aus `GH_TOKEN`, dann über `gh auth token`, falls die GitHub CLI installiert ist. Der Token braucht Schreibrechte auf den Repository-Inhalt (Classic: `repo`; Fine-grained: *Contents: Read and write*).
- **Repository:** wird aus dem Remote `origin` übernommen (`https://github.com/me/repo.git` oder `git@github.com:me/repo.git`), oder setze `github.repo` auf `"me/repo"`.
- **Kein Token? Stattdessen öffnet sich dein Browser.** Nach dem Push öffnet shipeasy die Seite *New release* von GitHub in deinem Standardbrowser, mit bereits ausgefülltem Tag, Titel, Pre-release-Flag und Notes – du musst nur noch auf **Publish release** klicken. Der Link wird zusätzlich ausgegeben, falls sich kein Browser starten lässt (sehr lange Notes werden gekürzt, damit der Link nutzbar bleibt). In CI gibt es kein Token-Problem zu lösen: Setze dort `GITHUB_TOKEN`.
- Ein unbekanntes Repository bricht ab, *bevor* etwas geändert wird (in einem Dry-Run ist es nur eine Warnung).
- Versionen mit Prerelease-Anteil (`1.0.0-beta.0`) werden auf GitHub als *Pre-release* markiert.
- Das Release braucht den Tag auf GitHub, lass also `git.tag` und `git.push` aktiviert.
- Mit `--dry-run` wird kein API-Aufruf gemacht und kein Browser geöffnet.

```jsonc
{
  "github": {
    "release": true,
    "draft": false,                  // true = Entwurf erstellen, den du manuell veröffentlichst
    "releaseName": "v${version}",    // Titel; Variablen: version, name
    "notes": "${changelog}",         // Vorlage für den Release-Text, siehe unten
    "tokenEnv": "GITHUB_TOKEN",
    "repo": false                    // oder "me/repo"
  }
}
```

## Vorlage für Release Notes

Der Text eines GitHub-Releases muss nicht wortgleich der Changelog sein. `github.notes` ist eine eigene Vorlage (Standard `${changelog}`), unabhängig von `changelog.*`, sodass Datei und GitHub-Seite unterschiedlich aussehen können:

```json
{
  "github": {
    "releaseName": "${name} ${version}",
    "notes": "## What's new in ${version}\n\n${changelog}\n\n**Full diff:** ${compareUrl}\n\n`npm i ${name}@${version}`"
  }
}
```

| Variable | Wert |
| --- | --- |
| `${changelog}` | der Changelog-Abschnitt dieser Version **ohne** seine Überschrift (wird auch erzeugt, wenn `changelog.enabled` auf `false` steht) |
| `${version}`, `${name}`, `${date}` | Version, Paketname, `YYYY-MM-DD` |
| `${tagName}`, `${previousTag}` | neuer Tag, vorheriger Tag |
| `${compareUrl}` | `https://github.com/<owner>/<repo>/compare/<previousTag>...<tagName>` |

Derselbe Text wird im Browser-Formular vorausgefüllt, wenn kein Token verfügbar ist.
