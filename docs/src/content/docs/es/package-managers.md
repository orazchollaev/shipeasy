---
title: "Gestores de paquetes de JavaScript"
description: "shipeasy detecta si tu paquete se publica con npm, pnpm, Yarn o Bun (opción packageManager, por defecto auto)."
---

shipeasy detecta qué herramienta publica tu paquete (opción `packageManager`, por defecto `auto`):

1. el campo `"packageManager"` de `package.json` (`pnpm@9.1.0`),
2. si no, el lockfile: `pnpm-lock.yaml`, `bun.lock` o `.yarnrc.yml`,
3. si no, lo mismo en las carpetas superiores, hasta la raíz del repositorio (monorepos),
4. si no, npm.

Fuérzalo con `"packageManager": "pnpm"` en la configuración.

| | npm | pnpm |
| --- | --- | --- |
| Comando de publicación | `npm publish` | `pnpm publish --no-git-checks` |
| Actualización de versión en el lockfile | `package-lock.json` | no hace falta (el lockfile de pnpm no incluye la versión del paquete) |

Se agrega **Yarn** 2 y posteriores publican con `yarn npm publish`, y **Bun** con `bun publish`. Los proyectos con Yarn 1 se publican con `npm publish`.

`--no-git-checks` porque, de lo contrario, pnpm se negaría a publicar cuando la rama no está sincronizada con el remoto; shipeasy ya hizo sus propias comprobaciones de preflight y ya hizo push.

El dist-tag (`--tag`) y `npm.access` (`public`/`restricted`, necesario para la primera publicación de un paquete con scope) funcionan con todos. Los hooks son simples comandos de shell, así que usa el que prefieras: `"beforeBump": ["pnpm test"]`.
