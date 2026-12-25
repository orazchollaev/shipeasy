<p align="center">
  <a href="https://shipeasy.web.app"><img src="https://raw.githubusercontent.com/shiftfndev-stack/shipeasy/main/docs/public/brand/banner.svg" alt="Denizcilik sinyal bayraklarıyla yazılmış shipeasy" width="100%"></a>
</p>

<h1 align="center">Tek komutla release</h1>

<p align="center">
  <a href="https://www.npmjs.com/package/shipeasy"><img alt="npm sürümü" src="https://img.shields.io/npm/v/shipeasy?style=flat-square&labelColor=0b1538&color=1238d6"></a>
  <a href="https://nodejs.org"><img alt="Desteklenen Node sürümleri" src="https://img.shields.io/node/v/shipeasy?style=flat-square&labelColor=0b1538&color=1238d6"></a>
  <a href="https://www.npmjs.com/package/shipeasy?activeTab=dependencies"><img alt="Sıfır bağımlılık" src="https://img.shields.io/badge/dependencies-0-ffc21a?style=flat-square&labelColor=0b1538"></a>
  <a href="https://github.com/shiftfndev-stack/shipeasy/blob/main/LICENSE"><img alt="MIT lisansı" src="https://img.shields.io/npm/l/shipeasy?style=flat-square&labelColor=0b1538&color=1238d6"></a>
</p>

<p align="center">
  <a href="https://shipeasy.web.app/tr/getting-started/"><b>Dokümantasyon</b></a> &nbsp;
  <a href="#kurulum"><b>Kurulum</b></a> &nbsp;
  <a href="#kullanım"><b>Kullanım</b></a> &nbsp;
  <a href="https://github.com/shiftfndev-stack/shipeasy/blob/main/README.md"><b>English</b></a>
</p>

npm ve pnpm paketleri için sıfır bağımlılıklı, tip güvenli release aracı — `release-it`'e küçük ve modüler bir alternatif.

Tek komutla: sürümü artırır, **`CHANGELOG.md`'ye yeni bir bölüm yazar**, commit atar, tag'ler, push'lar ve yayınlar. Her şey ayarlanabilir; `--dry-run` ile önce ne olacağını görürsün.

<p align="center">
  <img src="https://raw.githubusercontent.com/shiftfndev-stack/shipeasy/main/docs/public/brand/dry-run.png" alt="npx shipeasy --dry-run çıktısı: release planı, changelog bölümü ve çalışacak tüm komutlar" width="640">
</p>

## Kurulum

```sh
npm  install --save-dev shipeasy
pnpm add     --save-dev shipeasy
```

`package.json` içine: `{ "scripts": { "release": "shipeasy" } }`

## `shipeasy init`

```sh
npx shipeasy init          # .shipeasy.json oluşturur
npx shipeasy init --force  # varsa üzerine yazar
```

Projene bakıp sadece gereken ayarları yazar: `typecheck`/`test` script'i varsa `hooks.beforeBump`, `build` varsa `hooks.afterBump` (pnpm/npm'e göre), github.com remote'u varsa `github.release: true`, scope'lu paketse `npm.access: "public"`, `main`/`master` üzerindeysen `git.requireBranch`. Var olan config `--force` olmadan ezilmez.

## Kullanım

```sh
pnpm release --dry-run   # önizleme: planı ve changelog'u gösterir, hiçbir şey değiştirmez
pnpm release             # gerçek release (onay ister)
pnpm release minor       # minor zorla
pnpm release 2.0.0       # belirli sürüm
pnpm release prerelease  # 1.0.0 -> 1.0.1-beta.0, "beta" dist-tag'iyle yayınlanır
```

Commit'lerini [Conventional Commits](https://www.conventionalcommits.org) formatında yazarsan (`feat: ...`, `fix: ...`, `feat!: ...`) sürümü ve changelog'u shipeasy kendisi çıkarır.

## Release adımları

1. **Kontroller:** git deposu mu, çalışma dizini temiz mi, doğru branch mi, tag boş mu.
2. **Sürüm seçimi:** verdiğin artırım ya da son tag'den beri commit'ler (`auto`).
3. **Plan + onay** (`--yes` / `--ci` ile onay atlanır).
4. `hooks.beforeBump` (ör. testler)
5. `package.json`, `package-lock.json` ve **CHANGELOG.md** yazılır.
6. `hooks.afterBump` (ör. build)
7. `git add` → `commit` → `tag` → `push --follow-tags`
8. `npm publish` veya `pnpm publish`
9. GitHub release (açıksa)
10. `hooks.afterRelease`

## Sürüm kuralları (`auto`)

- `feat!:` ya da `BREAKING CHANGE:` varsa → **major**
- yoksa `feat` varsa → **minor**
- yoksa başka commit varsa → **patch**
- son tag'den beri commit yoksa → hata ("Nothing to release")
- prerelease içindeysen (`1.0.0-beta.0`) → prerelease devam eder (`1.0.0-beta.1`)

## Changelog

**Her yeni sürümde `CHANGELOG.md`'nin en üstüne yeni bir bölüm eklenir**; dosya yoksa oluşturulur, eski bölümlere dokunulmaz. Değişiklik, sürüm commit'ine dahil edilir.

Hepsi `changelog` altından ayarlanır:

```jsonc
{
  "changelog": {
    "enabled": true,                  // false = changelog'a hiç dokunma
    "file": "CHANGELOG.md",
    "header": "# Changelog",          // dosya ilk kez oluşturulurken
    "heading": "## ${version} (${date})",   // ${version} ${date} ${tagName} ${previousVersion} ${previousTag}
    "sections": [                     // sıra = dosyadaki sıra; listelenmeyen tipler gizlenir
      { "type": "feat", "title": "Özellikler" },
      { "type": "fix",  "title": "Hata Düzeltmeleri" }
    ],
    "breakingTitle": "BREAKING CHANGES",
    "otherTitle": "Other Changes",    // false = conventional olmayan commit'leri alma
    "showHash": true,
    "commitUrl": "https://github.com/me/repo/commit/${hash}"   // hash'leri link yapar
  }
}
```

Tek seferlik kapatmak için: `shipeasy --no-changelog`.

## GitHub release

Açarsan her release GitHub'da **Releases** sekmesinde de görünür; notlar o sürümün changelog bölümüdür:

```json
{ "github": { "release": true } }
```

(tek seferlik için `shipeasy --github-release`)

- Push ve publish'ten **sonra** çalışır; publish patlarsa GitHub release oluşmaz. Node'un yerleşik `fetch`'iyle GitHub REST API'sini kullanır, ek bağımlılık yoktur.
- **Token:** `github.tokenEnv` (varsayılan `GITHUB_TOKEN`), sonra `GH_TOKEN`, sonra kuruluysa `gh auth token`. Token'ın repo içeriğine yazma izni olmalı.
- **Repo:** `origin` remote'tan bulunur ya da `github.repo: "me/repo"` yazılır.
- **Token yoksa tarayıcı açılır:** push'tan sonra GitHub'ın *yeni release* sayfası varsayılan tarayıcında tag, başlık, pre-release işareti ve notlar doldurulmuş olarak açılır; sadece **Publish release**'e basarsın. Link ayrıca yazdırılır (çok uzun notlar linki kullanılabilir tutmak için kısaltılır). CI'da `GITHUB_TOKEN` tanımla.
- Repo bulunamazsa hiçbir şey değişmeden **en baştan** hata verir (dry-run'da sadece uyarı).
- `1.0.0-beta.0` gibi sürümler GitHub'da *pre-release* işaretlenir.
- `--dry-run`'da API çağrılmaz, tarayıcı açılmaz.
- **Release notları ayrı şablon:** `github.notes` (varsayılan `${changelog}`) changelog dosyasından bağımsızdır. Değişkenler: `${changelog}` (başlıksız bölüm), `${version}`, `${name}`, `${date}`, `${tagName}`, `${previousTag}`, `${compareUrl}`.

```json
{ "github": { "releaseName": "${name} ${version}", "notes": "## ${version} sürümünde yenilikler\n\n${changelog}\n\nFark: ${compareUrl}" } }
```

```jsonc
{
  "github": {
    "release": true,
    "draft": false,                // true = taslak oluştur
    "releaseName": "v${version}",
    "tokenEnv": "GITHUB_TOKEN",
    "repo": false
  }
}
```

## Monorepo

```sh
shipeasy --workspaces --dry-run      # önizleme
shipeasy --workspaces                # değişen her paketi yayınla
shipeasy -w --filter @me/core        # sadece bu paket (ve ona bağlı olanlar)
```

Workspace'ler `pnpm-workspace.yaml` veya kök `package.json`'daki `workspaces` alanından okunur. Her herkese açık paket kendi başına yayınlanır:

- Sadece o paketin klasörüne dokunan commit'ler sayılır; bump bunlardan çıkar.
- Her paketin kendi tag'i (`@me/core@1.2.0`), commit'i ve `CHANGELOG.md`'si olur.
- Bağımlı paketler (`cli` → `core`) otomatik takip eder: bağımlılık aralığı güncellenir (`^1.0.0` → `^2.0.0`) ve patch sürümü çıkar. Önce bağımlılıklar yayınlanır.
- `private` paketler atlanır. Tüm plan için tek onay istenir; config kök dizinden okunur.

`--workspaces` ile artım türü (`minor` vb.) verilebilir, kesin sürüm (`2.0.0`) verilemez.

## Mobil uygulamalar (Capacitor)

Bir Capacitor (veya React Native) projesinde her release native uygulama sürümlerini de günceller; artık `build.gradle`'ı elle düzenlemezsin:

- **Android:** `android/app/build.gradle` (veya `.kts`) içindeki `versionName` release sürümü olur, `versionCode` bir artar.
- **iOS:** `MARKETING_VERSION` release sürümü olur (prerelease etiketi olmadan), `CURRENT_PROJECT_VERSION` bir artar.

Olmayan dosyalar atlanır. Değişiklikler release commit'ine girer, `--dry-run`'da görünür ve `shipeasy undo` bunları geri yükler. Ayarlar: `mobile.android` / `mobile.ios` (yol ya da atlamak için `false`) ve `mobile.versionCode`: `"increment"` (varsayılan) veya `"semver"` (`major * 1.000.000 + minor * 1.000 + patch`, mevcut numara + 1'in altına inmez).

## Go modülleri

shipeasy Go modüllerini de yayınlar. Go'da sürüm dosyası yoktur: sürüm git tag'idir, yayınlamak tag'i push etmektir. Geri kalan her şey (conventional commit, changelog, GitHub release, hook'lar, `--dry-run`) npm ile aynıdır.

- **Tespit:** sürümlü `package.json` varsa npm, yoksa `go.mod` varsa Go. `"ecosystem": "go"` ile zorlanır.
- **Sürüm:** son `v*` tag'inden okunur (ilk tag'den önce `0.0.0`). npm'e hiçbir şey yayınlanmaz.
- **Yayın:** changelog commit'i, tag, push; ardından Go modül proxy'sinden yeni sürüm istenir (`go list -m module@version`). `"go": { "warmProxy": false }` ile kapatılır.
- **Major 2+:** modül yolu `/vN` ile bitmeli; shipeasy `go.mod` içindeki `module` satırını yeniden yazar ve import yollarını güncellemen için uyarır.
- **`go.work`:** `shipeasy --workspaces` her `use` modülünü ayrı yayınlar, tag `dir/vX.Y.Z` (kök modül: `vX.Y.Z`). İç içe modüller üsttekinin sayımına girmez.

## Resume ve undo

Bir release'in her adımı `.git/shipeasy/` içine kaydedilir (asla commitlenmez, ağacı kirletmez). Bir adım düşerse (publish OTP ister, hook bozulur, ağ kopar) yarım kalmazsın:

```sh
shipeasy --resume          # düşen adımdan devam et; hiçbir şey iki kez yapılmaz
shipeasy undo --dry-run    # nelerin geri alınacağını göster
shipeasy undo              # son release'i geri al
shipeasy undo --deprecate  # sürümü npm'de de deprecate et
```

`undo`, commit öncesinde dosyaları geri yükler, push edilmemiş release commit'ini ve tag'ini düşürür; push edilmiş bir release'te uzak tag'i siler ve commit'i yeni bir commit ile **revert** eder (geçmiş asla yeniden yazılmaz). npm'deki bir sürüm 72 saatten sonra kaldırılamaz, bu yüzden deprecate edilir; GitHub release'i ve Go proxy'nin sunduğu sürüm silinmez, bildirilir. Release bitmediği sürece yenisi reddedilir. Monorepo'da ikisini de paket klasöründe çalıştır.

## pnpm / npm

`packageManager` ayarı (`auto` varsayılan) sırayla şuna bakar: `package.json` içindeki `"packageManager": "pnpm@..."` alanı → `pnpm-lock.yaml` → yoksa npm. Elle zorlamak için config'e `"packageManager": "pnpm"` yaz.

- npm: `npm publish`
- pnpm: `pnpm publish --no-git-checks` (shipeasy kendi kontrollerini zaten yaptığı için pnpm'in git kontrolü kapatılır)

## Hook'lar

```json
{
  "hooks": {
    "beforeBump": ["pnpm typecheck", "pnpm test"],
    "afterBump": ["pnpm build"],
    "afterRelease": []
  }
}
```

Sırayla shell'de çalışır, sıfırdan farklı çıkış kodu release'i durdurur. `--dry-run`'da çalıştırılmaz, sadece yazdırılır.

## CLI bayrakları

| Bayrak | Anlamı |
| --- | --- |
| `-d, --dry-run` | Hiçbir şey değiştirmeden planı göster |
| `-y, --yes`, `--ci` | Onay sorma |
| `--preid <id>` | Prerelease kimliği (varsayılan `beta`) |
| `--tag <tag>` | npm dist-tag |
| `-c, --config <dosya>` | Config dosyası |
| `--no-git` / `--no-push` / `--no-npm` / `--no-changelog` | İlgili adımı atla |
| `--github-release` / `--no-github-release` | GitHub release oluştur / atla |
| `--verbose` | Çalışan her komutu yazdır |
| `init` (komut) | `.shipeasy.json` oluştur (`--force` ile üzerine yaz) |

## Config

`.shipeasy.json` dosyası ya da `package.json` içinde `"shipeasy"` anahtarı. Bilinmeyen ya da yanlış tipli seçenekler hata verir. Varsayılanların tam listesi için [İngilizce README](./README.md#configuration-reference).

```json
{
  "packageManager": "pnpm",
  "git": { "requireBranch": "main" },
  "npm": { "access": "public" },
  "hooks": { "beforeBump": ["pnpm test"], "afterBump": ["pnpm build"] }
}
```

## Editör desteği

`.shipeasy.json` için, her seçeneğin açıklamasını ve varsayılanını içeren bir JSON Schema vardır. `shipeasy init` satırı senin için ekler; mevcut dosyaya eklersen VS Code ve diğer editörlerde otomatik tamamlama ve doğrulama alırsın:

```json
{ "$schema": "https://shipeasy.web.app/schema.json" }
```

## Geliştirme

Geliştirme için Node ≥ 22.18 gerekir (testler TypeScript'i doğrudan çalıştırır); yayınlanan paket Node ≥ 20'de çalışır.

```sh
pnpm install && pnpm test && pnpm typecheck && pnpm build
```
