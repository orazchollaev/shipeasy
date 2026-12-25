---
title: "Mobile Apps (Capacitor)"
description: "shipeasy aktualisiert versionName und versionCode in der build.gradle (und die iOS-Version) bei jedem Release einer Capacitor-, React-Native- oder anderen Mobile-App."
---

Eine Capacitor-App hat neben der Version in der `package.json` zwei weitere Versionsnummern: Android `versionCode` / `versionName` in `android/app/build.gradle` sowie iOS-Version und Build-Nummer im Xcode-Projekt. Die Stores lehnen den Upload ab, wenn die Build-Nummer nicht steigt, und von Hand ist das leicht vergessen. shipeasy hält sie mit dem Release synchron.

## Was geändert wird

| Datei | Feld | Neuer Wert |
| --- | --- | --- |
| `android/app/build.gradle` (oder `.kts`) | `versionName` | die Release-Version, z. B. `1.4.0` |
| | `versionCode` | die vorherige Nummer + 1 |
| `ios/App/App.xcodeproj/project.pbxproj` | `MARKETING_VERSION` | die Release-Version ohne Prerelease-Kennung |
| | `CURRENT_PROJECT_VERSION` | die vorherige Nummer + 1 |

Standardmäßig ist nichts zu konfigurieren: Eine nicht vorhandene Datei wird übersprungen, dieselbe Einrichtung funktioniert also auch ohne iOS oder ohne nativen Ordner. Die geänderten Dateien gehören zum Release-Commit, erscheinen im Plan und in `--dry-run`, und `shipeasy undo` stellt sie wieder her.

```sh
pnpm release --dry-run
#   • update android/app/build.gradle: versionCode 7 → 8, versionName 1.3.0 → 1.4.0
#   • update ios/App/App.xcodeproj/project.pbxproj: build 7 → 8, version 1.3.0 → 1.4.0
```

## Einstellungen

```json
{
  "mobile": {
    "android": "android/app/build.gradle",
    "ios": false,
    "versionCode": "semver"
  }
}
```

- **`mobile.android`**: Pfad der `build.gradle`; `false` überspringt Android.
- **`mobile.ios`**: Pfad der `project.pbxproj`; `false` überspringt iOS.
- **`mobile.versionCode`**: `increment` (Standard) addiert 1 zur aktuellen Nummer. `semver` leitet sie aus der Version ab (`major * 1.000.000 + minor * 1.000 + patch`, also `1.4.2` → `1004002`) und fällt nie unter die aktuelle Nummer + 1.

:::note[Sync nach dem Bump ausführen]
Übertrage die neue Version per Hook ins native Projekt, zum Beispiel `"afterBump": ["pnpm build", "npx cap sync"]`.
:::
