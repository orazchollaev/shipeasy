# Giriş

npm ve pnpm paketleri için bağımlılıksız, tip güvenli sürüm otomasyonu — `release-it`'e küçük ve modüler bir alternatif.

Tek komut sürümü yükseltir, **`CHANGELOG.md` dosyasına yeni bir bölüm yazar**, commit atar, tag oluşturur, push'lar ve yayınlar. Her şey yapılandırılabilir; `--dry-run` ise önce tam olarak ne olacağını gösterir.

## Kurulum

```sh
npm  install --save-dev shipeasy
pnpm add     --save-dev shipeasy
```

Ya da kurmadan çalıştır: `npx shipeasy` / `pnpm dlx shipeasy`. Node ≥ 20 gerekir.

Tüm ekibin aynı giriş noktasını kullanması için bir script ekle:

```json
{ "scripts": { "release": "shipeasy" } }
```

## Hızlı başlangıç

```sh
pnpm release --dry-run   # 1. önizleme: planı ve changelog'u yazdırır, hiçbir şeyi değiştirmez
pnpm release             # 2. gerçek sürüm (onay ister)
pnpm release minor       # minor yükseltmeyi zorla
pnpm release 2.0.0       # açıkça belirtilen sürüm
pnpm release prerelease  # 1.0.0 -> 1.0.1-beta.0, "beta" dist-tag'i altında yayınlanır
```

Commit'lerini [Conventional Commits](https://www.conventionalcommits.org) biçiminde yaz (`feat: ...`, `fix(api): ...`, `feat!: ...`); sürümü ve changelog'u shipeasy senin yerine belirler.
