---
title: "Mobil uygulamalar (Capacitor)"
description: "shipeasy, Capacitor, React Native veya başka bir mobil uygulamada her release'te build.gradle içindeki versionName ve versionCode'u (ve iOS sürümünü) günceller."
---

Bir Capacitor uygulamasında `package.json`'daki sürümün yanında iki sürüm numarası daha vardır: `android/app/build.gradle` içindeki Android `versionCode` / `versionName` ve Xcode projesindeki iOS sürümü ile build numarası. Build numarası artmazsa mağazaya yükleme başarısız olur; elle düzenlemeyi unutmak ise çok kolaydır. shipeasy bunları release ile birlikte günceller.

## Neyi değiştirir

| Dosya | Alan | Yeni değer |
| --- | --- | --- |
| `android/app/build.gradle` (veya `.kts`) | `versionName` | release sürümü, örn. `1.4.0` |
| | `versionCode` | önceki numara + 1 |
| `ios/App/App.xcodeproj/project.pbxproj` | `MARKETING_VERSION` | prerelease etiketi olmadan release sürümü |
| | `CURRENT_PROJECT_VERSION` | önceki numara + 1 |

Varsayılan olarak bir şey ayarlamak gerekmez: olmayan dosya atlanır, yani iOS'u veya native klasörü olmayan projelerde de aynı kurulum çalışır. Değişen dosyalar release commit'ine girer, release planında ve `--dry-run` çıktısında görünür, `shipeasy undo` bunları geri yükler.

```sh
pnpm release --dry-run
#   • update android/app/build.gradle: versionCode 7 → 8, versionName 1.3.0 → 1.4.0
#   • update ios/App/App.xcodeproj/project.pbxproj: build 7 → 8, version 1.3.0 → 1.4.0
```

## Ayarlar

```json
{
  "mobile": {
    "android": "android/app/build.gradle",
    "ios": false,
    "versionCode": "semver"
  }
}
```

- **`mobile.android`**: `build.gradle` yolu; `false` Android'i atlar.
- **`mobile.ios`**: `project.pbxproj` yolu; `false` iOS'u atlar.
- **`mobile.versionCode`**: `increment` (varsayılan) mevcut numaraya 1 ekler. `semver` sürümden türetir (`major * 1.000.000 + minor * 1.000 + patch`, yani `1.4.2` → `1004002`) ve mevcut numara + 1'in altına inmez.

:::note[Senkronu bump'tan sonra çalıştır]
Yeni sürümü native projeye bir hook ile aktar, örneğin `"afterBump": ["pnpm build", "npx cap sync"]`.
:::
