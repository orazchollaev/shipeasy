---
title: "Hooks"
description: "Führe eigene Shell-Befehle vor dem Bump, danach und nach dem Release aus: Tests, Builds, Benachrichtigungen."
---

```jsonc
{
  "hooks": {
    "beforeBump":   ["pnpm typecheck", "pnpm test"],  // vor jeder Dateiänderung
    "afterBump":    ["pnpm build"],                   // Dateien geschrieben, noch nichts committet
    "afterRelease": ["echo released ${version}"]      // nach dem Publish
  }
}
```

- Befehle laufen der Reihe nach über die Shell, mit angebundenem Terminal. Ein Exit-Code ungleich 0 stoppt das Release.
- Vorlagen: `${version}`, `${latestVersion}`, `${name}`, `${tagName}`.
- Hooks werden in einem Dry-Run nicht ausgeführt – sie werden mit dem Präfix `[dry-run]` ausgegeben.
- Von einem Hook erzeugte Dateien werden nicht automatisch committet; shipeasy staged nur `package.json`, das von ihm aktualisierte Lockfile und den Changelog.
