---
title: "Rust, Python ve Java"
description: "Rust crate, Python paketi ve Maven veya Gradle projelerini shipeasy ile yayınla: sürüm, changelog, git tag, push ve publish."
---

shipeasy proje dosyasını bulur, içindeki sürümü günceller ve dilin kendi aracıyla yayınlar. Changelog, tag, GitHub release, hook'lar, `--dry-run`, `--resume` ve `undo` npm'deki gibi çalışır.

```sh
npx shipeasy --dry-run
```

| | Rust | Python | Java |
| --- | --- | --- | --- |
| Sürümün yeri | `Cargo.toml`, `Cargo.lock` | `pyproject.toml`, `uv.lock` | `pom.xml`, `gradle.properties`, `build.gradle(.kts)` |
| Yayınlayan araç | `cargo publish` | Poetry, uv, `build` + `twine` | `mvn deploy`, `gradle publish` |
| Varsayılan olarak yayınlar | evet | evet | hayır |

İlk bulunan geçerlidir: sürümü olan `package.json`, `go.mod`, `Cargo.toml`, `pyproject.toml`, sonra `pom.xml` veya `build.gradle`. Kendin seçmek için `"ecosystem"` ayarını kullan. shipeasy'nin kendisi Node 20 veya üstünü ister: `npx shipeasy`.

Yayınlamayı atlamak için `--no-publish` kullan ya da `rust.publish` / `python.publish` değerini `false` yap. shipeasy, yayın yapacak bir release'ten önce aracın kurulu olduğunu kontrol eder.

## Rust

- `publish = false` olan crate yayınlanmaz.
- `version.workspace = true` desteklenmez.

## Python

- Ön sürümler Python biçiminde yazılır: `1.1.0-beta.0`, `1.1.0b0` olur. `--preid` ile yalnızca `alpha`, `beta` ve `rc` çalışır.
- Dinamik sürümler (`dynamic = ["version"]`) desteklenmez.

## Java

- `1.2.0-SNAPSHOT`, `1.2.0` olarak yayınlanır; commit'ler gerektiriyorsa daha yüksek olur. Sonraki SNAPSHOT sürümünü sen yazarsın.
- Maven modüllerindeki parent sürümü de güncellenir, `${revision}` çalışır.
- Yayınlama varsayılan olarak kapalıdır, çünkü önce build dosyasında nereye yayınlanacağı yazmalıdır. Açmak için:

```json
{ "java": { "publish": true } }
```

:::note[Not]
`--workspaces` yalnızca npm ve Go ile çalışır.
:::
