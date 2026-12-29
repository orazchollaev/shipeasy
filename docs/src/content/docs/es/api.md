---
title: "API y CI"
description: "Usa shipeasy desde código con release() y releaseWorkspaces(), y publica desde CI con GitHub Actions."
---

## API programática

Todo lo que hace la CLI está disponible como una función tipada:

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

`release()` acepta `cwd`, `configPath`, `logger`, `confirm`, `chooseBump`, `now`, `env`, `fetch`, `openUrl` y un `executor` (el ejecutor de procesos: útil para pruebas, ya que recibe cada llamada a git/npm). Se resuelve con `{ name, previousVersion, version, tagName, committed, tagged, pushed, published, changelog, githubRelease, githubReleaseVia, dryRun }` y lanza un `ShipeasyError` para los fallos esperados.

## Lanzar desde CI

```yaml
- run: pnpm install --frozen-lockfile
- run: pnpm shipeasy --ci          # no prompt
  env:
    NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}   # for github.release (needs `contents: write`)
```

Haz el checkout con el historial completo y los tags (`fetch-depth: 0`) para que `auto` pueda ver los commits desde el último tag, y asegúrate de que el job tenga permiso para hacer push a la rama.
