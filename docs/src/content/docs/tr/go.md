---
title: "Go modülleri"
description: "shipeasy Go modüllerini de yayınlar. Go'da sürüm dosyası yoktur: sürüm git tag'idir ve yayınlamak tag'i push etmektir. Geri kalan her şey (conventional…"
---

shipeasy Go modüllerini de yayınlar. Go'da sürüm dosyası yoktur: **sürüm git tag'idir** ve **yayınlamak tag'i push etmektir**. Geri kalan her şey (conventional commit, changelog, GitHub release, hook'lar, `--dry-run`) npm ile aynı çalışır.

```sh
shipeasy --dry-run     # go.mod olan bir klasörde
shipeasy minor
```

## Nasıl çalışır

- **Tespit.** Sürümü olan bir `package.json` varsa npm paketi, yoksa `go.mod` varsa Go modülüdür. Sadece araç ayarı tutan (`name` veya `version` olmayan) `package.json` yok sayılır. `"ecosystem": "go"` ile zorlanabilir.
- **Mevcut sürüm.** Son `v*` tag'inden alınır. Henüz tag yoksa modül `0.0.0`'dan başlar; ilk `feat:` commit'i `v0.1.0` verir.
- **Yayınlama.** shipeasy changelog'u commitler, tag'i oluşturur ve push eder. Sonra yeni sürümün hemen erişilebilir olması için Go modül proxy'sinden onu ister (`go list -m module@version`). `"go": { "warmProxy": false }` ile kapatılır; proxy isteği başarısız olursa sadece uyarı yazılır.
- npm'e hiçbir şey yayınlanmaz, `--no-npm`'in etkisi yoktur.

## Major sürümler

Go, 2 ve üzeri sürümlerde modül yolunun `/vN` ile bitmesini şart koşar. Bir release major 2+'ya geçtiğinde shipeasy `go.mod` içindeki `module` satırını (`example.com/app` → `example.com/app/v2`) ve `.go` dosyalarındaki import'ları yeniden yazar. Seninkini kullanan diğer modüller kendi import yollarını güncellemelidir.

## Workspace'ler

`go.work` dosyası varsa `shipeasy --workspaces`, `use` içindeki her modülü ayrı yayınlar. Alt klasördeki modüller `dir/vX.Y.Z` (örn. `api/v0.4.0`), kök modül düz `vX.Y.Z` tag'i alır. İç içe modül, üstündeki modülün parçası değildir; commit'leri orada release tetiklemez.

:::note[Not]
Workspace'teki Go modülleri birbirinden bağımsız yayınlanır: shipeasy aralarındaki `require` satırlarını güncellemez.
:::
