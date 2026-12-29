---
title: "Configuración"
description: "Coloca las opciones en .shipeasy.json, o bajo una clave \"shipeasy\" en package.json. Todas las opciones son opcionales y las opciones desconocidas o con un…"
---

Coloca las opciones en `.shipeasy.json`, o bajo una clave `"shipeasy"` en `package.json`. Todas las opciones son opcionales y **las opciones desconocidas o con un tipo incorrecto se rechazan** con un mensaje que nombra la opción. Los flags de la CLI tienen prioridad sobre el archivo.

| Opción | Predeterminado | Descripción |
| --- | --- | --- |
| `preid` | `"beta"` | Identificador de prerelease |
| `ecosystem` | `"auto"` | `auto`, `npm`, `go`, `rust`, `python` o `java`; ver [detección](/es/languages/) |
| `packageManager` | `"auto"` | `auto`, `npm`, `pnpm`, `yarn` (2+) o `bun` |
| `git.commit` | `true` | Hacer commit del lanzamiento |
| `git.tag` | `true` | Crear un tag anotado |
| `git.push` | `true` | `git push --follow-tags` (se omite sin remoto) |
| `git.requireCleanDir` | `true` | Abortar si el árbol de trabajo está sucio |
| `git.requireBranch` | `false` | Lanzar solo desde esta rama, p. ej. `"main"` |
| `git.commitMessage` | `"chore(release): v${version}"` | Plantilla del mensaje de commit |
| `git.tagName` | `"v${version}"` | Plantilla del nombre del tag (también se usa para encontrar el último tag) |
| `git.tagAnnotation` | `"Release ${version}"` | Plantilla del mensaje del tag |
| `npm.publish` | `true` | Publicar después del push |
| `npm.tag` | `false` | dist-tag; `false` = preid para prereleases, `latest` en los demás casos |
| `npm.access` | `false` | `"public"`, `"restricted"` o `false` |
| `changelog.*` | ver [Changelog](/es/changelog/) | |
| `github.release` | `false` | Crear un release de GitHub |
| `github.draft` | `false` | Crearlo como borrador |
| `github.releaseName` | `"v${version}"` | Plantilla del título del release |
| `github.notes` | `"${changelog}"` | Plantilla de las notas del release |
| `github.tokenEnv` | `"GITHUB_TOKEN"` | Variable de entorno que contiene el token |
| `github.repo` | `false` | `"owner/name"`, o tomado del remoto git |
| `go.warmProxy` | `true` | Tras enviar la etiqueta, pedirla al proxy de módulos de Go |
| `mobile.android` | `"android/app/build.gradle"` | `build.gradle` de Android cuyos `versionCode` / `versionName` se actualizan; `false` lo omite |
| `mobile.ios` | `"ios/App/App.xcodeproj/project.pbxproj"` | Proyecto de Xcode cuya versión y número de compilación se actualizan; `false` lo omite |
| `mobile.versionCode` | `"increment"` | `increment` (+1) o `semver` (`major*1.000.000 + minor*1.000 + patch`) |
| `rust.publish` | `true` | Ejecutar `cargo publish` |
| `python.publish` | `true` | Compilar y subir a PyPI |
| `java.publish` | `false` | Ejecutar `mvn deploy` o `gradle publish` |
| `hooks.beforeBump` / `afterBump` / `afterRelease` | `[]` | Comandos de shell |

Las plantillas (`commitMessage`, `tagName`, `tagAnnotation`, hooks) pueden usar `${version}`, `${latestVersion}`, `${name}`; los placeholders desconocidos se dejan tal cual.

Ejemplo para un proyecto con pnpm, sin monorepo, que se lanza desde `main` y con un changelog enlazado a GitHub:

```json
{
  "packageManager": "pnpm",
  "git": { "requireBranch": "main" },
  "npm": { "access": "public" },
  "changelog": { "commitUrl": "https://github.com/me/repo/commit/${hash}" },
  "hooks": { "beforeBump": ["pnpm typecheck", "pnpm test"], "afterBump": ["pnpm build"] }
}
```

## Soporte de editores

El archivo de configuración tiene un JSON Schema con la descripción y el valor por defecto de cada opción. `shipeasy init` añade la línea `$schema` por ti; añádela a un archivo existente para obtener autocompletado y validación en VS Code y otros editores:

```json
{
  "$schema": "https://shipeasy.web.app/schema.json"
}
```

El mismo archivo se incluye en el paquete como `shipeasy/schema.json`.
