---
title: "Apps móviles (Capacitor)"
description: "shipeasy actualiza versionName y versionCode en build.gradle (y la versión de iOS) en cada release de una app Capacitor, React Native u otra."
---

Una app Capacitor tiene dos números de versión además del de `package.json`: el `versionCode` / `versionName` de Android en `android/app/build.gradle` y la versión y el número de compilación de iOS en el proyecto de Xcode. Las tiendas rechazan la subida si el número de compilación no aumenta, y es fácil olvidarse de cambiarlos a mano. shipeasy los mantiene al día con el release.

## Qué cambia

| Archivo | Campo | Valor nuevo |
| --- | --- | --- |
| `android/app/build.gradle` (o `.kts`) | `versionName` | la versión del release, p. ej. `1.4.0` |
| | `versionCode` | el número anterior + 1 |
| `ios/App/App.xcodeproj/project.pbxproj` | `MARKETING_VERSION` | la versión del release sin etiqueta prerelease |
| | `CURRENT_PROJECT_VERSION` | el número anterior + 1 |

No hay que configurar nada por defecto: un archivo que no existe se omite, así que la misma configuración sirve para proyectos sin iOS o sin carpeta nativa. Los archivos cambiados forman parte del commit del release, aparecen en el plan y en `--dry-run`, y `shipeasy undo` los restaura.

```sh
pnpm release --dry-run
#   • update android/app/build.gradle: versionCode 7 → 8, versionName 1.3.0 → 1.4.0
#   • update ios/App/App.xcodeproj/project.pbxproj: build 7 → 8, version 1.3.0 → 1.4.0
```

## Ajustes

```json
{
  "mobile": {
    "android": "android/app/build.gradle",
    "ios": false,
    "versionCode": "semver"
  }
}
```

- **`mobile.android`**: ruta del `build.gradle`; `false` omite Android.
- **`mobile.ios`**: ruta del `project.pbxproj`; `false` omite iOS.
- **`mobile.versionCode`**: `increment` (por defecto) suma 1 al número actual. `semver` lo deriva de la versión (`major * 1.000.000 + minor * 1.000 + patch`, así `1.4.2` da `1004002`) y nunca baja del número actual + 1.

:::note[Sincroniza después del incremento]
Pasa la nueva versión al proyecto nativo con un hook, por ejemplo `"afterBump": ["pnpm build", "npx cap sync"]`.
:::
