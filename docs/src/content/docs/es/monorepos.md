---
title: "Monorepos"
description: "Publica cada paquete de un workspace por separado: cada uno tiene su propia versión, etiqueta, commit y changelog."
---

Publica cada paquete de un workspace por separado: cada uno tiene su propia versión, etiqueta, commit y changelog.

```sh
shipeasy --workspaces --dry-run     # vista previa
shipeasy --workspaces               # publica cada paquete que cambió
shipeasy -w --filter @me/core       # solo este paquete (y los que dependen de él)
shipeasy -w minor                   # fuerza minor en todos los paquetes públicos
```

## Encontrar los paquetes

Los workspaces se leen de `pnpm-workspace.yaml` o del campo `workspaces` del `package.json` raíz. Se admiten los patrones `*`, `**` y `!negations`. Los paquetes privados se omiten.

## Qué hace un release

- **Solo los paquetes que cambiaron.** Cuentan los commits que tocaron la carpeta del paquete desde su propia última etiqueta. El incremento sale de esos commits, así que `core` no se publica porque `cli` cambió.
- **Etiqueta, commit y changelog propios.** Por ejemplo `@me/core@1.2.0`, `chore(release): @me/core@1.2.0` y `packages/core/CHANGELOG.md`. Se cambian con `git.tagName` y `git.commitMessage`; la variable `${name}` está disponible.
- **Nombre del paquete en el título del release de GitHub.** Por ejemplo `v1.2.0@me/core`, para distinguir fácilmente los releases de cada paquete. Se cambia con `github.releaseName`.
- **Una sola confirmación** para todo el plan. La configuración compartida se lee de la raíz del repositorio.

## Los dependientes lo siguen

Si `cli` depende de `core` y `core` se publica, el rango en `cli` se actualiza (`^1.0.0` → `^2.0.0`) y `cli` recibe un release patch. Los rangos como `workspace:*` no se tocan. Las dependencias siempre se publican antes que los paquetes que dependen de ellas.

:::note[Nota]
también puedes indicar una versión exacta: `shipeasy -w --filter @me/core 3.0.0`. Sin `--filter`, la reciben todos los paquetes públicos. Desde código, usa `releaseWorkspaces(options)`.
:::
