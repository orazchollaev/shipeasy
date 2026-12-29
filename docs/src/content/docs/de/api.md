---
title: "API und CI"
description: "Nutze shipeasy per Code mit release() und releaseWorkspaces() und veröffentliche aus der CI mit GitHub Actions."
---

## Programmatische API

Alles, was die CLI kann, steht auch als typisierte Funktion zur Verfügung:

```ts
import { release, resolveConfig, semver } from 'shipeasy';

const result = await release({
  increment: 'minor',          // or 'auto', '2.0.0', ...
  dryRun: true,
  config: { changelog: { file: 'HISTORY.md' } },
});

console.log(result.version, result.tagName, result.changelog);

semver.increment('1.2.3', 'prerelease', 'rc'); // "1.2.4-rc.0"
```

`release()` akzeptiert `cwd`, `configPath`, `logger`, `confirm`, `chooseBump`, `now`, `env`, `fetch`, `openUrl` und einen `executor` (den Prozess-Runner – praktisch zum Testen, da er jeden git-/npm-Aufruf erhält). Es liefert `{ name, previousVersion, version, tagName, committed, tagged, pushed, published, changelog, githubRelease, githubReleaseVia, dryRun }` zurück und wirft bei erwartbaren Fehlern einen `ShipeasyError`.

## Release aus CI

```yaml
- run: pnpm install --frozen-lockfile
- run: pnpm shipeasy --ci          # no prompt
  env:
    NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}   # for github.release (needs `contents: write`)
```

Checke mit vollständiger Historie und Tags aus (`fetch-depth: 0`), damit `auto` die Commits seit dem letzten Tag sehen kann, und stelle sicher, dass der Job auf den Branch pushen darf.
