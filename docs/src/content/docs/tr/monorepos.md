---
title: "Monorepo"
description: "Bir workspace'teki her paketi kendi başına yayınla: her paketin kendi sürümü, tag'i, commit'i ve changelog'u olur."
---

Bir workspace'teki her paketi kendi başına yayınla: her paketin kendi sürümü, tag'i, commit'i ve changelog'u olur.

```sh
shipeasy --workspaces --dry-run     # önizleme
shipeasy --workspaces               # değişen her paketi yayınla
shipeasy -w --filter @me/core       # sadece bu paket (ve ona bağlı olanlar)
shipeasy -w minor                   # tüm herkese açık paketlere minor
```

## Paketleri bulma

Workspace'ler `pnpm-workspace.yaml` dosyasından veya kök `package.json` içindeki `workspaces` alanından okunur. `*`, `**` ve `!negations` desenleri desteklenir. `private` paketler atlanır.

## Bir release ne yapar

- **Sadece değişen paketler.** Paketin kendi son tag'inden beri o klasöre dokunan commit'ler sayılır. Bump bu commit'lerden çıkar; yani `cli` değişti diye `core` yayınlanmaz.
- **Kendi tag'i, commit'i ve changelog'u.** Örneğin `@me/core@1.2.0`, `chore(release): @me/core@1.2.0` ve `packages/core/CHANGELOG.md`. `git.tagName` ve `git.commitMessage` ile değiştirilir; `${name}` değişkeni kullanılabilir.
- **Tüm plan için tek onay.** Ortak config depo kökünden okunur.

## Bağımlı paketler takip eder

`cli`, `core`'a bağlıysa ve `core` yayınlanırsa, `cli` içindeki aralık güncellenir (`^1.0.0` → `^2.0.0`) ve `cli` için patch sürümü çıkar. `workspace:*` gibi aralıklara dokunulmaz. Bağımlılıklar her zaman kendilerine bağlı paketlerden önce yayınlanır.

:::note[Not]
`--workspaces` ile artım türü (`minor` vb.) veya `auto` verilebilir, kesin sürüm verilemez. Kod içinden `releaseWorkspaces(options)` kullan.
:::
