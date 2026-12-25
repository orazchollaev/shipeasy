---
title: "Mobile apps (Capacitor)"
description: "shipeasy updates versionName and versionCode in build.gradle (and the iOS version and build number) on every release of a Capacitor, React Native or other mobile app."
---

A Capacitor app has two version numbers on top of the one in `package.json`: the Android `versionCode` / `versionName` in `android/app/build.gradle`, and the iOS version and build number in the Xcode project. Store uploads fail unless the build number goes up, and editing them by hand is easy to forget. shipeasy keeps them in step with the release.

## What it changes

| File | Field | New value |
| --- | --- | --- |
| `android/app/build.gradle` (or `.kts`) | `versionName` | the release version, e.g. `1.4.0` |
| | `versionCode` | the previous number + 1 |
| `ios/App/App.xcodeproj/project.pbxproj` | `MARKETING_VERSION` | the release version without a prerelease tag |
| | `CURRENT_PROJECT_VERSION` | the previous number + 1 |

Nothing is configured by default: a file that does not exist is skipped, so the same setup works for projects without iOS or without a native folder. The changed files are part of the release commit, they show up in the release plan and `--dry-run`, and `shipeasy undo` restores them.

```sh
pnpm release --dry-run
#   • update android/app/build.gradle: versionCode 7 → 8, versionName 1.3.0 → 1.4.0
#   • update ios/App/App.xcodeproj/project.pbxproj: build 7 → 8, version 1.3.0 → 1.4.0
```

## Settings

```json
{
  "mobile": {
    "android": "android/app/build.gradle",
    "ios": false,
    "versionCode": "semver"
  }
}
```

- **`mobile.android`**: path of the `build.gradle`; `false` skips Android.
- **`mobile.ios`**: path of the `project.pbxproj`; `false` skips iOS.
- **`mobile.versionCode`**: `increment` (default) adds 1 to the current number. `semver` derives it from the version (`major * 1,000,000 + minor * 1,000 + patch`, so `1.4.2` becomes `1004002`) and never goes below the current number + 1.

:::note[Run your sync after the bump]
Copy the new version into the native project with a hook, for example `"afterBump": ["pnpm build", "npx cap sync"]`.
:::
