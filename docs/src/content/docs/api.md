---
title: "API and CI"
description: "Use shipeasy from code with release() and releaseWorkspaces(), and release from CI with GitHub Actions."
---

## Programmatic API

Everything the CLI does is available as a typed function:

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

`release()` accepts `cwd`, `configPath`, `logger`, `confirm`, `chooseBump`, `now`, `env`, `fetch`, `openUrl` and an `executor` (the process runner — handy for testing, since it receives every git/npm call). It resolves with `{ name, previousVersion, version, tagName, committed, tagged, pushed, published, changelog, githubRelease, githubReleaseVia, dryRun }` and throws a `ShipeasyError` for expected failures.

## Releasing from CI

```yaml
- run: pnpm install --frozen-lockfile
- run: pnpm shipeasy --ci          # no prompt
  env:
    NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}   # for github.release (needs `contents: write`)
```

Check out with full history and tags (`fetch-depth: 0`) so `auto` can see the commits since the last tag, and make sure the job is allowed to push to the branch.
