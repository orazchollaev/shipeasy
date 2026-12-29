---
title: "Yapılandırma"
description: "Seçenekleri .shipeasy.json dosyasına ya da package.json içindeki \"shipeasy\" anahtarının altına yaz. Tüm seçenekler isteğe bağlıdır ve bilinmeyen veya yanlış…"
---

Seçenekleri `.shipeasy.json` dosyasına ya da `package.json` içindeki `"shipeasy"` anahtarının altına yaz. Tüm seçenekler isteğe bağlıdır ve **bilinmeyen veya yanlış tipteki seçenekler**, seçeneğin adını belirten bir mesajla reddedilir. CLI flag'leri dosyadaki değerlerin üzerine yazar.

| Seçenek | Varsayılan | Açıklama |
| --- | --- | --- |
| `preid` | `"beta"` | Prerelease tanımlayıcısı |
| `ecosystem` | `"auto"` | `auto`, `npm`, `go`, `rust`, `python` veya `java`; bkz. [tespit](/tr/languages/) |
| `packageManager` | `"auto"` | `auto`, `npm`, `pnpm`, `yarn` (2+) veya `bun` |
| `git.commit` | `true` | Sürümü commit'le |
| `git.tag` | `true` | Açıklamalı bir tag oluştur |
| `git.push` | `true` | `git push --follow-tags` (remote yoksa atlanır) |
| `git.requireCleanDir` | `true` | Çalışma dizini kirliyse iptal et |
| `git.requireBranch` | `false` | Yalnızca bu daldan sürüm çıkar, örn. `"main"` |
| `git.commitMessage` | `"chore(release): v${version}"` | Commit mesajı şablonu |
| `git.tagName` | `"v${version}"` | Tag adı şablonu (son tag'i bulmak için de kullanılır) |
| `git.tagAnnotation` | `"Release ${version}"` | Tag mesajı şablonu |
| `npm.publish` | `true` | Push'tan sonra yayınla |
| `npm.tag` | `false` | dist-tag; `false` = prerelease'lerde preid, aksi halde `latest` |
| `npm.access` | `false` | `"public"`, `"restricted"` veya `false` |
| `changelog.*` | bkz. [Changelog](/tr/changelog/) | |
| `github.release` | `false` | GitHub release oluştur |
| `github.draft` | `false` | Taslak olarak oluştur |
| `github.releaseName` | `"v${version}"` | Release başlığı şablonu |
| `github.notes` | `"${changelog}"` | Release notları şablonu |
| `github.tokenEnv` | `"GITHUB_TOKEN"` | Token'ı tutan ortam değişkeni |
| `github.repo` | `false` | `"owner/name"`, ya da git remote'tan |
| `go.warmProxy` | `true` | Tag push edildikten sonra Go modül proxy'sinden iste |
| `mobile.android` | `"android/app/build.gradle"` | `versionCode` / `versionName` güncellenen Android `build.gradle`; `false` atlar |
| `mobile.ios` | `"ios/App/App.xcodeproj/project.pbxproj"` | Sürümü ve build numarası güncellenen Xcode projesi; `false` atlar |
| `mobile.versionCode` | `"increment"` | `increment` (+1) veya `semver` (`major*1.000.000 + minor*1.000 + patch`) |
| `rust.publish` | `true` | `cargo publish` çalıştır |
| `python.publish` | `true` | Derle ve PyPI'ye yükle |
| `java.publish` | `false` | `mvn deploy` veya `gradle publish` çalıştır |
| `hooks.beforeBump` / `afterBump` / `afterRelease` | `[]` | Shell komutları |

Şablonlar (`commitMessage`, `tagName`, `tagAnnotation`, hook'lar) `${version}`, `${latestVersion}`, `${name}` değişkenlerini kullanabilir; bilinmeyen yer tutucular yazıldığı gibi bırakılır.

`main` dalından çıkarılan, GitHub bağlantılı changelog'a sahip, monorepo olmayan bir pnpm projesi için örnek:

```json
{
  "packageManager": "pnpm",
  "git": { "requireBranch": "main" },
  "npm": { "access": "public" },
  "changelog": { "commitUrl": "https://github.com/me/repo/commit/${hash}" },
  "hooks": { "beforeBump": ["pnpm typecheck", "pnpm test"], "afterBump": ["pnpm build"] }
}
```

## Editör desteği

Config dosyasının, her seçeneğin açıklamasını ve varsayılanını içeren bir JSON Schema'sı vardır. `shipeasy init` `$schema` satırını senin için ekler; mevcut bir dosyaya eklersen VS Code ve diğer editörlerde otomatik tamamlama ve doğrulama alırsın:

```json
{
  "$schema": "https://shipeasy.web.app/schema.json"
}
```

Aynı dosya pakette `shipeasy/schema.json` olarak da gelir.
