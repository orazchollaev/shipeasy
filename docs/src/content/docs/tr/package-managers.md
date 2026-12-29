---
title: "JavaScript paket yöneticileri"
description: "shipeasy paketini npm, pnpm, Yarn veya Bun’dan hangisinin yayınlayacağını algılar (packageManager seçeneği, varsayılan auto)."
---

shipeasy paketini hangi aracın yayınlayacağını algılar (`packageManager` seçeneği, varsayılan `auto`):

1. `package.json` içindeki `"packageManager"` alanı (`pnpm@9.1.0`),
2. yoksa lockfile: `pnpm-lock.yaml`, `bun.lock` veya `.yarnrc.yml`,
3. yoksa repo köküne kadar üst klasörlerde aynı ikisi (monorepolar),
4. o da yoksa npm.

Yapılandırmada `"packageManager": "pnpm"` ile zorlayabilirsin.

| | npm | pnpm |
| --- | --- | --- |
| Yayınlama komutu | `npm publish` | `pnpm publish --no-git-checks` |
| Lockfile sürüm yükseltme | `package-lock.json` | gerekmez (pnpm'in lockfile'ında paket sürümü yoktur) |

**Yarn** 2 ve üstü `yarn npm publish`, **Bun** `bun publish` ile yayınlar. Yarn 1 projeleri `npm publish` ile yayınlanır.

`--no-git-checks` eklenir, çünkü aksi halde dal remote ile senkron değilse pnpm yayınlamayı reddeder; shipeasy kendi ön kontrollerini zaten yapmış ve push'lamıştır.

Dist-tag (`--tag`) ve `npm.access` (`public`/`restricted`, scope'lu bir paketin ilk yayını için gerekir) hepsiyle çalışır. Hook'lar düz shell komutlarıdır, istediğini kullanabilirsin: `"beforeBump": ["pnpm test"]`.
