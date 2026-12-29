---
title: "Karşılaştırma"
description: "shipeasy'nin release-it, semantic-release, Changesets, np ve release-please ile karşılaştırması ve hangisinin ne zaman daha iyi seçim olduğu."
tableOfContents: false
---

Bu araçlar aynı sorunu farklı yollarla çözer. En büyük fark, sürüm numarasının nereden geldiği ve release'i kimin başlattığıdır.

| Araç | Release nasıl yapılır | Sürüm nereden gelir |
| --- | --- | --- |
| **shipeasy** | tek komutla, yerelde ya da CI'da | commit'ler ya da senin seçimin |
| [release-it](https://github.com/release-it/release-it) | tek komutla, yerelde ya da CI'da | senin seçimin ya da eklentiyle commit'ler |
| [semantic-release](https://semantic-release.org) | release branch'ine push ile; gerisini CI yapar | commit'ler |
| [Changesets](https://changesets.dev) | değişiklik dosyalarını merge edip sürümleyerek ve yayınlayarak | her değişiklik için yazılan dosya |
| [np](https://github.com/sindresorhus/np) | kendi bilgisayarında soruları yanıtlayarak | senin seçimin |
| [release-please](https://github.com/googleapis/release-please) | GitHub'da release pull request'ini merge ederek | commit'ler |

## Özellikler

| | shipeasy | release-it | semantic-release | Changesets | np | release-please |
| --- | --- | --- | --- | --- | --- | --- |
| Changelog dosyası yazar | Var | Eklentiyle | Eklentiyle | Var | Yok | Var |
| npm'e yayınlar | Var | Var | Var | Var | Var | Yok |
| Monorepo | Var | Eklentiyle | Topluluk paketi | Var | Yok | Var |
| npm dışı | Go, Rust, Python, Java, uygulama sürümleri | Eklentiyle | Eklentiyle | Yalnızca sürüm | Yok | Birçok dil |
| GitLab release'leri | Yok | Var | Eklentiyle | Yok | Yok | Yok |
| Eklenti sistemi | Yok | Var | Var | Yok | Yok | Yalnızca yerleşik |
| Bitmiş release'i geri alma | Var | Yok | Yok | Yok | Yok | Yok |

"Yok", aracın kendi dokümanında anlatılmadığı anlamına gelir. np, yayınlama başarısız olursa kendiliğinden geri alır.

## Kurulum boyutu

| | Sürüm | Kurulan paket | Boyut | Node.js |
| --- | --- | --- | --- | --- |
| **shipeasy** | 0.5.1 | 1 | 0,2 MB | 20 veya üstü |
| Changesets | 3.2.0 | 40 | 2,2 MB | 22.11 veya üstü |
| release-it | 21.3.0 | 151 | 30 MB | 22.22 veya üstü |
| release-please | 17.13.1 | 163 | 91 MB | 22 veya üstü |
| np | 12.1.1 | 356 | 38 MB | 22 veya üstü |
| semantic-release | 26.0.3 | 427 | 52 MB | 26.13 veya üstü |

Aralık 2026'da Windows'ta, boş bir projede `npm install <paket>` çalıştırılıp `node_modules` içindeki her şey sayılarak ölçüldü. release-please genelde GitHub Action olarak, np ise çoğunlukla global kurulur; bu durumda projene bu yükü eklemezler.

## Hız

shipeasy aynı release'i release-it'ten 2 kattan fazla hızlı yapar:

| | shipeasy | release-it | Fark |
| --- | --- | --- | --- |
| Tam release | 0,67 sn | 1,52 sn | 2,3 kat |
| Dry run | 0,39 sn | 0,85 sn | 2,2 kat |
| Açılış (`--version`) | 0,06 sn | 0,30 sn | 5,2 kat |

Aralık 2026'da 7 çalıştırmanın medyanı; shipeasy 0.5.1 ve changelog eklentili release-it 21.3.0, Intel i7-9700, Windows ve Node.js 26. Her release 10 commit, changelog, commit, tag ve yerel bir depoya push içerir. npm'e yayınlama dahil değildir; o süre npm'e ve ağına bağlıdır. Kendin denemek için `pnpm benchmark` çalıştır ([kaynak](https://github.com/orazchollaev/shipeasy/blob/main/scripts/benchmark.ts)). Diğer araçlar işi farklı böldüğü için süreleri ölçülmedi.

## Hangisini seçmeli

- **shipeasy**: tüm release'i yapan tek komut, önce önizleme ve sıfır ek bağımlılık istiyorsun. npm, Go, Rust, Python ve Java paketleri ile küçük monorepolar için uygun.
- **release-it**: GitLab'a ya da alışılmadık bir iş için eklentiye ihtiyacın var.
- **semantic-release**: her merge, kimse karar vermeden yayınlansın istiyorsun.
- **Changesets**: çok katkıcılı büyük bir monorepon var ve release notları her pull request ile elle yazılıyor.
- **np**: tek bir npm paketini kendi bilgisayarından yayınlıyorsun; yönlendiren sorular ve bol güvenlik kontrolü istiyorsun.
- **release-please**: ekibin her release'i GitHub'da pull request olarak incelemek istiyor ya da shipeasy'nin desteklemediği bir dil kullanıyorsun.

shipeasy bunların en yenisidir. İlk sürümü Aralık 2026'da çıktı; diğerleri yıllardır kullanılıyor. Senin için en önemlisi uzun bir geçmişse onlardan birini seç.

release-it'ten mi geliyorsun? Bkz. [release-it'ten geçiş](/tr/migrate-from-release-it/).
