---
title: "Hooks"
description: "Bump öncesinde, sonrasında ve release’ten sonra kendi shell komutlarını çalıştır: test, build, bildirim."
---

```jsonc
{
  "hooks": {
    "beforeBump":   ["pnpm typecheck", "pnpm test"],  // hiçbir dosya değişmeden önce
    "afterBump":    ["pnpm build"],                   // dosyalar yazıldı, henüz commit yok
    "afterRelease": ["echo released ${version}"]      // yayından sonra
  }
}
```

- Komutlar shell üzerinden, sırayla ve terminalin bağlı olarak çalışır. Sıfırdan farklı bir çıkış kodu sürümü durdurur.
- Şablonlar: `${version}`, `${latestVersion}`, `${name}`, `${tagName}`.
- Hook'lar dry run'da çalıştırılmaz — `[dry-run]` öneki ile yazdırılır.
- Bir hook'un oluşturduğu dosyalar otomatik commit'lenmez; shipeasy yalnızca `package.json`'ı, güncellediği lockfile'ı ve changelog'u stage'ler.
