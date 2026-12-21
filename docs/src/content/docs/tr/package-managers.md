---
title: "pnpm ve npm"
description: "shipeasy paketini hangi aracın yayınlayacağını algılar (packageManager seçeneği, varsayılan auto):"
---

shipeasy paketini hangi aracın yayınlayacağını algılar (`packageManager` seçeneği, varsayılan `auto`):

1. `package.json` içindeki `"packageManager"` alanı (`pnpm@9.1.0`),
2. yoksa yanında bir `pnpm-lock.yaml`,
3. o da yoksa npm.

Yapılandırmada `"packageManager": "pnpm"` ile zorlayabilirsin.

| | npm | pnpm |
| --- | --- | --- |
| Yayınlama komutu | `npm publish` | `pnpm publish --no-git-checks` |
| Lockfile sürüm yükseltme | `package-lock.json` | gerekmez (pnpm'in lockfile'ında paket sürümü yoktur) |

`--no-git-checks` eklenir, çünkü aksi halde dal remote ile senkron değilse pnpm yayınlamayı reddeder; shipeasy kendi ön kontrollerini zaten yapmış ve push'lamıştır.

Dist-tag (`--tag`) ve `npm.access` (`public`/`restricted`, scope'lu bir paketin ilk yayını için gerekir) ikisiyle de çalışır. Hook'lar düz shell komutlarıdır, istediğini kullanabilirsin: `"beforeBump": ["pnpm test"]`.
