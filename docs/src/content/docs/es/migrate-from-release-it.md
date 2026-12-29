---
title: "Migrar desde release-it"
description: "Pasa un proyecto de release-it a shipeasy: opciones, hooks y comandos equivalentes, cómo conservar los nombres de tus tags y qué funciona distinto."
---

En la mayoría de los paquetes npm, el cambio se reduce a un archivo de configuración. Tus tags y tu `CHANGELOG.md` se quedan como están; shipeasy añade las secciones nuevas arriba. Además, [instala 1 paquete en lugar de 151](/es/comparison/#tamaño-de-instalación).

## Comprueba esto antes

Quédate con release-it si dependes de algo de esta lista, porque shipeasy no tiene equivalente:

- releases de GitLab
- plugins de release-it distintos de `@release-it/conventional-changelog`
- archivos adjuntos al release de GitHub (`github.assets`)
- publicar desde una subcarpeta (`npm.publishPath`) o con argumentos adicionales (`npm.publishArgs`), salvo `--access`
- publicar con Yarn o Bun

## Pasos

1. Cambia los paquetes:

   ```sh
   npm uninstall release-it @release-it/conventional-changelog
   npm install --save-dev shipeasy
   ```

2. Crea la configuración. `init` detecta tus scripts, la rama y el remoto de GitHub:

   ```sh
   npx shipeasy init
   ```

3. Mira tus tags con `git tag`. **Si no llevan `v` (`1.4.0` en vez de `v1.4.0`), define el nombre del tag**:

   ```json
   { "git": { "tagName": "${version}" } }
   ```

   Sin esto, shipeasy busca tags `v*`, no encuentra ninguno y mete todo tu historial en la siguiente sección del changelog.

4. Pasa el resto de los ajustes con las tablas de abajo y borra `.release-it.json` (o la clave `release-it` de `package.json`).

5. Cambia el script a `"release": "shipeasy"`, haz commit y revisa la vista previa:

   ```sh
   npm run release -- --dry-run
   ```

   Comprueba la versión, el nombre del tag y la lista de commits antes del primer release real.

## Ejemplo

Antes, `.release-it.json`:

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

Después, `.shipeasy.json`:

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

El changelog no necesita plugin y viene activado.

## Opciones

| release-it | shipeasy |
| --- | --- |
| `git.commitMessage`, `git.tagName`, `git.tagAnnotation` | mismos nombres |
| `git.commit`, `git.tag`, `git.push`, `git.requireBranch` | mismos nombres; `requireBranch` acepta una sola rama |
| `git.requireCleanWorkingDir` | `git.requireCleanDir` |
| `npm.publish`, `npm.tag` | mismos nombres |
| `npm.publishArgs: ["--access public"]` | `npm.access: "public"` |
| `npm.publishPackageManager` | `packageManager` (`npm`, `pnpm`, `yarn`, `bun`, se detecta por defecto) |
| `github.release`, `github.draft`, `github.releaseName` | mismos nombres |
| `github.releaseNotes` | `github.notes`, una plantilla de texto en lugar de un comando |
| `github.tokenRef` | `github.tokenEnv` |
| `github.web` | no hace falta: sin token, el navegador se abre solo |
| conventional-changelog `infile`, `header` | `changelog.file`, `changelog.header` |
| conventional-changelog `preset.types` | `changelog.sections` |

Los textos predeterminados cambian. Para conservar los de release-it, pon `git.commitMessage` y `github.releaseName` en `"Release ${version}"`. Para títulos con enlace al diff, usa [`changelog.heading`](/es/changelog/).

## Hooks

| release-it | shipeasy |
| --- | --- |
| `before:init`, `before:bump` | `hooks.beforeBump` |
| `after:bump`, `before:release` | `hooks.afterBump` |
| `after:release` | `hooks.afterRelease` |
| hooks alrededor de un plugin, como `after:git:release` | ninguno |

Los hooks son siempre arrays. Pueden usar `${version}`, `${latestVersion}`, `${name}` y `${tagName}`; `${changelog}` y `${repo.*}` no están disponibles.

## Comandos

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

## Qué funciona distinto

- **La versión sale de tus commits.** release-it te pide elegirla, salvo que decida un plugin. shipeasy lee los [Conventional Commits](https://www.conventionalcommits.org) y pregunta una sola vez por todo el plan. Escribe `minor` o `2.0.0` para decidir tú.
- **Solo se hace commit de los archivos del release.** release-it añade todos los archivos rastreados que hayan cambiado. shipeasy añade solo los que ha cambiado él: `package.json`, `package-lock.json`, el changelog y las versiones de las apps nativas. Si un hook recompila un `dist/` rastreado, ese cambio no entra en el commit del release.
- **No comprueba antes la sesión de npm.** Ejecuta `npm whoami` antes del primer release. Si falla la publicación, inicia sesión y continúa con `shipeasy --resume`.
- **Puedes volver atrás.** [`shipeasy undo`](/es/recovery/) revierte el último release.

## Monorepos

Si ejecutabas release-it en cada workspace, sustituye esos scripts y configuraciones por una sola configuración en la raíz y `shipeasy --workspaces`. Cada paquete recibe su propia versión y sus tags se llaman `@me/core@1.2.0`. Si tus tags actuales son distintos, define `git.tagName`, por ejemplo `"${name}-v${version}"`. Consulta [Monorepos](/es/monorepos/).
