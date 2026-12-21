---
title: "pnpm y npm"
description: "shipeasy detecta qué herramienta publica tu paquete (opción packageManager, por defecto auto):"
---

shipeasy detecta qué herramienta publica tu paquete (opción `packageManager`, por defecto `auto`):

1. el campo `"packageManager"` de `package.json` (`pnpm@9.1.0`),
2. si no, un `pnpm-lock.yaml` junto a él,
3. si no, npm.

Fuérzalo con `"packageManager": "pnpm"` en la configuración.

| | npm | pnpm |
| --- | --- | --- |
| Comando de publicación | `npm publish` | `pnpm publish --no-git-checks` |
| Actualización de versión en el lockfile | `package-lock.json` | no hace falta (el lockfile de pnpm no incluye la versión del paquete) |

Se agrega `--no-git-checks` porque, de lo contrario, pnpm se negaría a publicar cuando la rama no está sincronizada con el remoto; shipeasy ya hizo sus propias comprobaciones de preflight y ya hizo push.

El dist-tag (`--tag`) y `npm.access` (`public`/`restricted`, necesario para la primera publicación de un paquete con scope) funcionan con ambos. Los hooks son simples comandos de shell, así que usa el que prefieras: `"beforeBump": ["pnpm test"]`.
