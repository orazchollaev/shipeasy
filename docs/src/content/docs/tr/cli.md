---
title: "CLI referansı"
description: "shipeasy’nin tüm komut satırı bayrakları ve komutları: --dry-run, --workspaces, --preid, --tag, --no-npm, init ve daha fazlası."
---

```
shipeasy [increment] [options]
```

| Flag | Anlamı |
| --- | --- |
| `-d, --dry-run` | Her adımı ve changelog bölümünü yazdırır, hiçbir şeyi değiştirmez |
| `-y, --yes`, `--ci` | Onay sorma (etkileşimsiz shell'lerde zorunlu) |
| `--preid <id>` | Prerelease tanımlayıcısı (varsayılan `beta`) |
| `--tag <tag>` | Yayınlanacak npm dist-tag'i |
| `-c, --config <file>` | Bu yapılandırma dosyasını kullan |
| `-w, --workspaces` | Monorepo: değişen her workspace paketini ayrı ayrı yayınla |
| `--filter <name>` | (`--workspaces` ile) sadece bu paket; tekrarlanabilir |
| `--resume` | Yarıda kalan release'i durduğu adımdan devam ettir |
| `--no-git` | Commit, tag ve push'u atla |
| `--no-push` | Yalnızca push'u atla |
| `--no-publish` | Hiçbir registry'ye yayınlama |
| `--no-npm` | npm'e yayınlamayı atla |
| `--no-changelog` | Bu sefer changelog'u güncelleme |
| `--github-release` / `--no-github-release` | Bu çalıştırma için GitHub release oluştur (veya atla) |
| `--verbose` | Çalıştırılan her komutu yazdır |
| `init` (komut) | `.shipeasy.json` oluşturur; üzerine yazmak için `--force` ekle |
| `undo` (komut) | Son release'i geri al; `--deprecate` npm sürümünü de deprecate eder |
| `-v, --version` / `-h, --help` | |

Çıkış kodu başarıda `0`, hatada `1`, onayı reddettiğinde `130`'dur.
