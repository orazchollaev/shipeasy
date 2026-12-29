---
title: "API и CI"
description: "Используйте shipeasy из кода через release() и releaseWorkspaces() и выпускайте релизы из CI с GitHub Actions."
---

## Программный API

Всё, что делает CLI, доступно в виде типизированной функции:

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

`release()` принимает `cwd`, `configPath`, `logger`, `confirm`, `chooseBump`, `now`, `env`, `fetch`, `openUrl` и `executor` (запускатель процессов — удобен для тестов, так как получает каждый вызов git/npm). Возвращает `{ name, previousVersion, version, tagName, committed, tagged, pushed, published, changelog, githubRelease, githubReleaseVia, dryRun }` и выбрасывает `ShipeasyError` при ожидаемых сбоях.

## Релиз из CI

```yaml
- run: pnpm install --frozen-lockfile
- run: pnpm shipeasy --ci          # no prompt
  env:
    NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}   # for github.release (needs `contents: write`)
```

Делайте checkout с полной историей и тегами (`fetch-depth: 0`), чтобы `auto` видел коммиты с момента последнего тега, и убедитесь, что задаче разрешён пуш в ветку.
