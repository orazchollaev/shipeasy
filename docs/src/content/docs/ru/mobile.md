---
title: "Мобильные приложения (Capacitor)"
description: "shipeasy обновляет versionName и versionCode в build.gradle (и версию iOS) при каждом релизе приложения на Capacitor, React Native и других."
---

У приложения на Capacitor помимо версии в `package.json` есть ещё два номера: Android `versionCode` / `versionName` в `android/app/build.gradle` и версия с номером сборки iOS в проекте Xcode. Магазины отклоняют загрузку, если номер сборки не растёт, а вручную об этом легко забыть. shipeasy обновляет их вместе с релизом.

## Что меняется

| Файл | Поле | Новое значение |
| --- | --- | --- |
| `android/app/build.gradle` (или `.kts`) | `versionName` | версия релиза, например `1.4.0` |
| | `versionCode` | предыдущий номер + 1 |
| `ios/App/App.xcodeproj/project.pbxproj` | `MARKETING_VERSION` | версия релиза без суффикса prerelease |
| | `CURRENT_PROJECT_VERSION` | предыдущий номер + 1 |

По умолчанию ничего настраивать не нужно: отсутствующий файл пропускается, поэтому та же конфигурация работает и для проектов без iOS или без нативной папки. Изменённые файлы входят в коммит релиза, видны в плане и в `--dry-run`, а `shipeasy undo` их восстанавливает.

```sh
pnpm release --dry-run
#   • update android/app/build.gradle: versionCode 7 → 8, versionName 1.3.0 → 1.4.0
#   • update ios/App/App.xcodeproj/project.pbxproj: build 7 → 8, version 1.3.0 → 1.4.0
```

## Настройки

```json
{
  "mobile": {
    "android": "android/app/build.gradle",
    "ios": false,
    "versionCode": "semver"
  }
}
```

- **`mobile.android`**: путь к `build.gradle`; `false` пропускает Android.
- **`mobile.ios`**: путь к `project.pbxproj`; `false` пропускает iOS.
- **`mobile.versionCode`**: `increment` (по умолчанию) прибавляет 1 к текущему номеру. `semver` выводит его из версии (`major * 1 000 000 + minor * 1 000 + patch`, то есть `1.4.2` даёт `1004002`) и никогда не опускается ниже текущего номера + 1.

:::note[Синхронизация после повышения версии]
Передайте новую версию в нативный проект хуком, например `"afterBump": ["pnpm build", "npx cap sync"]`.
:::
