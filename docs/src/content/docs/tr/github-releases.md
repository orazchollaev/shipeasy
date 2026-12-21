---
title: "GitHub releases"
description: "Aç, her sürüm aynı zamanda deponun Releases sekmesinde de görünsün; notlar o sürümün changelog bölümü olur:"
---

Aç, her sürüm aynı zamanda deponun **Releases** sekmesinde de görünsün; notlar o sürümün changelog bölümü olur:

```json
{ "github": { "release": true } }
```

(ya da tek seferlik için `shipeasy --github-release`).

Nasıl çalışır:

- Push ve yayınlama işleminden **sonra** çalışır; bu yüzden başarısız bir yayın arkasında GitHub release bırakmaz. GitHub REST API'sini Node'un yerleşik `fetch`'i ile kullanır — ek bağımlılık yoktur.
- **Token:** önce `github.tokenEnv` ile belirtilen ortam değişkeninden (varsayılan `GITHUB_TOKEN`), sonra `GH_TOKEN`'dan, GitHub CLI kuruluysa en son `gh auth token`'dan okunur. Token'ın depo içeriğine yazma izni olmalıdır (classic: `repo`; fine-grained: *Contents: Read and write*).
- **Depo:** `origin` remote'undan alınır (`https://github.com/me/repo.git` veya `git@github.com:me/repo.git`) ya da `github.repo` ile `"me/repo"` olarak ayarlanır.
- **Token yok mu? Tarayıcın açılır.** Push'tan sonra shipeasy, GitHub'ın *new release* sayfasını varsayılan tarayıcında açar; tag, başlık, pre-release işareti ve notlar önceden doldurulmuştur — sadece **Publish release**'e basarsın. Tarayıcı başlatılamazsa diye bağlantı ayrıca yazdırılır (çok uzun notlar, bağlantı kullanılabilir kalsın diye kısaltılır). CI'da çözülecek bir token sorunu yoktur: orada `GITHUB_TOKEN` ayarla.
- Bilinmeyen bir depo, herhangi bir şey değiştirilmeden *önce* işlemi iptal eder (dry run'da yalnızca uyarıdır).
- Prerelease kısmı olan sürümler (`1.0.0-beta.0`) GitHub'da *pre-release* olarak işaretlenir.
- Release için tag'in GitHub'da olması gerekir; bu yüzden `git.tag` ve `git.push` açık kalmalıdır.
- `--dry-run` ile hiçbir API çağrısı yapılmaz ve tarayıcı açılmaz.

```jsonc
{
  "github": {
    "release": true,
    "draft": false,                  // true = elle yayınlayacağın bir taslak oluşturur
    "releaseName": "v${version}",    // başlık; değişkenler: version, name
    "notes": "${changelog}",         // release gövde şablonu, aşağıya bak
    "tokenEnv": "GITHUB_TOKEN",
    "repo": false                    // ya da "me/repo"
  }
}
```

## Release notları şablonu

Bir GitHub release'inin metni, changelog'un birebir kopyası olmak zorunda değildir. `github.notes` kendi şablonudur (varsayılan `${changelog}`) ve `changelog.*` ayarlarından bağımsızdır; böylece dosya ile GitHub sayfası farklı görünebilir:

```json
{
  "github": {
    "releaseName": "${name} ${version}",
    "notes": "## What's new in ${version}\n\n${changelog}\n\n**Full diff:** ${compareUrl}\n\n`npm i ${name}@${version}`"
  }
}
```

| Değişken | Değer |
| --- | --- |
| `${changelog}` | bu sürümün changelog bölümü, başlığı **olmadan** (`changelog.enabled` `false` olsa bile oluşturulur) |
| `${version}`, `${name}`, `${date}` | sürüm, paket adı, `YYYY-MM-DD` |
| `${tagName}`, `${previousTag}` | yeni tag, önceki tag |
| `${compareUrl}` | `https://github.com/<owner>/<repo>/compare/<previousTag>...<tagName>` |

Token yokken tarayıcı formunda da aynı metin önceden doldurulur.
