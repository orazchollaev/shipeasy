---
title: "API ve CI"
description: "shipeasy’yi release() ve releaseWorkspaces() ile koddan kullan, GitHub Actions ile CI’dan release çıkar."
---

## Programatik API

CLI'ın yaptığı her şey tipli bir fonksiyon olarak kullanılabilir:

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

`release()` şunları kabul eder: `cwd`, `configPath`, `logger`, `confirm`, `chooseBump`, `now`, `env`, `fetch`, `openUrl` ve bir `executor` (süreç çalıştırıcı — her git/npm çağrısını aldığı için test yazarken işe yarar). Şu değerle resolve olur: `{ name, previousVersion, version, tagName, committed, tagged, pushed, published, changelog, githubRelease, githubReleaseVia, dryRun }`; beklenen hatalarda `ShipeasyError` fırlatır.

## CI'dan sürüm çıkarma

```yaml
- run: pnpm install --frozen-lockfile
- run: pnpm shipeasy --ci          # no prompt
  env:
    NODE_AUTH_TOKEN: ${{ secrets.NPM_TOKEN }}
    GITHUB_TOKEN: ${{ secrets.GITHUB_TOKEN }}   # for github.release (needs `contents: write`)
```

`auto`'nun son tag'den beri yapılan commit'leri görebilmesi için tüm geçmiş ve tag'lerle checkout yap (`fetch-depth: 0`) ve job'un dala push yapmaya izni olduğundan emin ol.
