---
title: "Nasıl çalışır"
description: "Bir shipeasy release’inin tüm adımları sırayla: ön kontroller, sürüm seçimi, hook’lar, changelog, commit, tag, push ve publish."
---

## Bir sürüm nasıl çıkar

shipeasy bu adımları sırayla çalıştırır ve ilk hatada durur:

| # | Adım | Ayrıntılar |
| - | ---- | ---------- |
| 1 | **Ön kontrol** | Bu bir git deposu mu? Çalışma dizini temiz mi? `git.requireBranch` dalında mısın? Tag boş mu? |
| 2 | **Sürümü belirle** | Verdiğin artışa göre ya da son tag'den beri yapılan commit'lere göre (`auto`). |
| 3 | **Plan + onay** | Planı yazdırır ve `Proceed? (y/N)` sorar. `--yes`/`--ci` ile atlanır. |
| 4 | `hooks.beforeBump` | Kendi shell komutların, örn. testler. Henüz hiçbir şey değişmediği için burada hata olması zararsızdır. |
| 5 | **Dosyaları yaz** | Proje dosyasındaki (`package.json`, `Cargo.toml`, …) ve lockfile'ındaki sürüm ve `CHANGELOG.md` içine yeni bir bölüm. |
| 6 | `hooks.afterBump` | örn. çıktıların yeni sürümü taşıması için yeniden build. |
| 7 | **Git** | Değişen dosyalar için `git add` → `git commit` → açıklamalı `git tag` → `git push --follow-tags`. |
| 8 | **Yayınla** | Dilinin kendi aracı: `npm publish`, `cargo publish`, … Bkz. [Rust, Python ve Java](/tr/languages/). |
| 9 | **GitHub release** | İsteğe bağlı: tag için, notları changelog bölümü olan bir release oluşturur. |
| 10 | `hooks.afterRelease` | örn. bildirim gönderme, dokümanları deploy etme. |

Bilmeye değer birkaç ayrıntı:

- Biçimlendirme korunur: shipeasy yalnızca sürümü değiştirir, girintine ve satır sonlarına dokunmaz.
- Git remote yoksa push bir uyarıyla atlanır.
- Özel paketler (`"private": true`) asla yayınlanmaz.
- Dry run, ön kontrol sorunlarını (kirli çalışma dizini, yanlış dal…) iptal etmek yerine uyarı olarak bildirir.

## Sürümü seçme

`shipeasy [increment]` şunları kabul eder:

| Artış | `1.2.3` sürümünden sonuç |
| ----- | ------------------------ |
| `patch` | `1.2.4` |
| `minor` | `1.3.0` |
| `major` | `2.0.0` |
| `prepatch` / `preminor` / `premajor` | `1.2.4-beta.0` / `1.3.0-beta.0` / `2.0.0-beta.0` |
| `prerelease` | `1.2.4-beta.0`, sonra `1.2.4-beta.1`, … (tanımlayıcı `--preid` / `preid` ile belirlenir) |
| `1.4.0` veya `v1.4.0` | tam olarak o sürüm (mevcut sürümden büyük olmalı) |
| `auto` *(varsayılan)* | son tag'den beri yapılan commit'lerden türetilir |

`auto` kuralları:

- `!` içeren (`feat!:`) veya `BREAKING CHANGE:` footer'ı olan herhangi bir commit → shipeasy sorar: **major** mı, **minor** mı? `--yes`/`--ci` ile ve dry run'da önerileni seçer: `0.x`'te **minor**, `1.0.0`'dan itibaren **major**
- yoksa herhangi bir `feat` → **minor**
- yoksa diğer herhangi bir commit → **patch**
- son tag'den beri commit yoksa → hata ("Nothing to release")
- şu an bir prerelease'teysen (`1.0.0-beta.0`) → prerelease devam eder (`1.0.0-beta.1`)

"Son tag", `HEAD`'den erişilebilen ve `git.tagName` ile eşleşen (varsayılan `v*`) en yeni tag'dir. Hiç tag'i olmayan bir depoda "her şey yeni" kabul edilir.

Prerelease'ler, tanımlayıcının adını taşıyan bir dist-tag altında yayınlanır (`beta`); böylece `latest` yanlışlıkla kaymaz. `--tag` veya `npm.tag` ile değiştirebilirsin.
