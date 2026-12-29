---
title: "release-it'ten geçiş"
description: "Bir projeyi release-it'ten shipeasy'ye taşı: ayarların, hook'ların ve komutların karşılıkları, tag adlarını koruma ve farklı çalışan noktalar."
---

Çoğu npm paketi için geçiş tek bir config dosyasından ibarettir. Mevcut tag'lerin ve `CHANGELOG.md` olduğu gibi kalır; shipeasy yeni bölümleri üste ekler. Üstelik [151 yerine 1 paket](/tr/comparison/#kurulum-boyutu) kurarsın.

## Önce kontrol et

Şunlardan birine ihtiyacın varsa release-it'te kal, çünkü shipeasy'de karşılığı yok:

- GitLab release'leri
- `@release-it/conventional-changelog` dışındaki release-it eklentileri
- GitHub release'ine eklenen dosyalar (`github.assets`)
- alt klasörden yayınlama (`npm.publishPath`) ya da `--access` dışındaki ek publish argümanları (`npm.publishArgs`)
- Yarn veya Bun ile yayınlama

## Adımlar

1. Paketleri değiştir:

   ```sh
   npm uninstall release-it @release-it/conventional-changelog
   npm install --save-dev shipeasy
   ```

2. Config'i oluştur. `init`; script'lerini, branch'ini ve GitHub remote'unu algılar:

   ```sh
   npx shipeasy init
   ```

3. `git tag` ile tag'lerine bak. **Başlarında `v` yoksa (`v1.4.0` değil `1.4.0` ise) tag adını ayarla**:

   ```json
   { "git": { "tagName": "${version}" } }
   ```

   Bunu yapmazsan shipeasy `v*` tag'lerini arar, bulamaz ve tüm geçmişini bir sonraki changelog bölümüne yazar.

4. Diğer ayarlarını aşağıdaki tablolara göre taşı, sonra `.release-it.json` dosyasını (ya da `package.json` içindeki `release-it` anahtarını) sil.

5. Script'i `"release": "shipeasy"` yap, commit'le ve önizle:

   ```sh
   npm run release -- --dry-run
   ```

   İlk gerçek release'ten önce sürümü, tag adını ve commit listesini kontrol et.

## Örnek

Önce, `.release-it.json`:

```json
{
  "git": {
    "commitMessage": "chore: release v${version}",
    "requireBranch": "main"
  },
  "github": { "release": true },
  "hooks": { "before:init": ["npm test"], "after:bump": "npm run build" },
  "plugins": {
    "@release-it/conventional-changelog": {
      "preset": "conventionalcommits",
      "infile": "CHANGELOG.md"
    }
  }
}
```

Sonra, `.shipeasy.json`:

```json
{
  "$schema": "https://shipeasy.web.app/schema.json",
  "git": {
    "commitMessage": "chore: release v${version}",
    "requireBranch": "main"
  },
  "github": { "release": true },
  "hooks": { "beforeBump": ["npm test"], "afterBump": ["npm run build"] }
}
```

Changelog için eklenti gerekmez, varsayılan olarak açıktır.

## Ayarlar

| release-it | shipeasy |
| --- | --- |
| `git.commitMessage`, `git.tagName`, `git.tagAnnotation` | aynı adlar |
| `git.commit`, `git.tag`, `git.push`, `git.requireBranch` | aynı adlar; `requireBranch` tek branch alır |
| `git.requireCleanWorkingDir` | `git.requireCleanDir` |
| `npm.publish`, `npm.tag` | aynı adlar |
| `npm.publishArgs: ["--access public"]` | `npm.access: "public"` |
| `npm.publishPackageManager` | `packageManager` (`npm`, `pnpm`, `yarn`, `bun`, varsayılan olarak algılanır) |
| `github.release`, `github.draft`, `github.releaseName` | aynı adlar |
| `github.releaseNotes` | `github.notes`, komut yerine metin şablonu |
| `github.tokenRef` | `github.tokenEnv` |
| `github.web` | gerekmez: token yoksa tarayıcı kendiliğinden açılır |
| conventional-changelog `infile`, `header` | `changelog.file`, `changelog.header` |
| conventional-changelog `preset.types` | `changelog.sections` |

Varsayılan metinler farklıdır. release-it'inkileri korumak için `git.commitMessage` ve `github.releaseName` değerlerini `"Release ${version}"` yap. Farka (diff) bağlantı veren başlıklar için [`changelog.heading`](/tr/changelog/) ayarını kullan.

## Hooks

| release-it | shipeasy |
| --- | --- |
| `before:init`, `before:bump` | `hooks.beforeBump` |
| `after:bump`, `before:release` | `hooks.afterBump` |
| `after:release` | `hooks.afterRelease` |
| tek bir eklentinin çevresindeki hook'lar, ör. `after:git:release` | yok |

Hook'lar her zaman dizidir. `${version}`, `${latestVersion}`, `${name}` ve `${tagName}` kullanabilirler; `${changelog}` ve `${repo.*}` yoktur.

## Komutlar

| release-it | shipeasy |
| --- | --- |
| `release-it` | `shipeasy` |
| `release-it minor`, `release-it 2.0.0` | `shipeasy minor`, `shipeasy 2.0.0` |
| `release-it --preRelease=beta` | `shipeasy prerelease --preid beta` |
| `release-it major --preRelease=beta` | `shipeasy premajor --preid beta` |
| `release-it --ci` | `shipeasy --ci` |
| `release-it --dry-run` | `shipeasy --dry-run` |
| `release-it --no-npm.publish` | `shipeasy --no-npm` |
| `release-it --no-git.push` | `shipeasy --no-push` |
| `release-it --github.release` | `shipeasy --github-release` |

## Farklı çalışan noktalar

- **Sürüm commit'lerinden çıkar.** release-it, bir eklenti karar vermiyorsa sürümü sana sorar. shipeasy [Conventional Commits](https://www.conventionalcommits.org) formatını okur ve tüm plan için tek onay ister. Kendin karar vermek istersen `minor` ya da `2.0.0` yaz.
- **Yalnızca release dosyaları commit'lenir.** release-it, değişen tüm takipli dosyaları ekler. shipeasy sadece kendi değiştirdiklerini ekler: `package.json`, `package-lock.json`, changelog ve native uygulama sürümleri. Bir hook, git'te takip edilen `dist/` klasörünü yeniden derliyorsa bu değişiklik release commit'ine girmez.
- **npm girişi önceden kontrol edilmez.** İlk release'ten önce `npm whoami` çalıştır. Yayınlama başarısız olursa giriş yap ve `shipeasy --resume` ile devam et.
- **Geri dönebilirsin.** [`shipeasy undo`](/tr/recovery/) son release'i geri alır.

## Monorepo

release-it'i her workspace için ayrı çalıştırıyorsan o script ve config'lerin yerine kökte tek bir config ve `shipeasy --workspaces` kullan. Her paket kendi sürümünü alır, tag'ler `@me/core@1.2.0` biçimindedir. Mevcut tag'lerin farklıysa `git.tagName` ayarla, ör. `"${name}-v${version}"`. Bkz. [Monorepo](/tr/monorepos/).
