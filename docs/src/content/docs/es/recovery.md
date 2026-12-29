---
title: "Resume y undo"
description: "Un release interrumpido se puede reanudar desde el paso en el que se detuvo, y el último release se revierte con shipeasy undo."
---

Un release tiene varios pasos y cualquiera puede fallar: la publicación pide una contraseña de un solo uso, un hook se rompe, se cae la red. La mayoría de las herramientas te dejan a medias, por ejemplo con una etiqueta enviada y sin paquete. shipeasy registra cada paso, así que puedes continuar o volver atrás.

## Cómo funciona

Cada paso (`bump`, `afterBump`, `commit`, `tag`, `push`, `publish`, `github`, `afterRelease`) se anota en un pequeño diario en `.git/shipeasy/` cuando termina. El diario está dentro de `.git`, así que nunca se sube en un commit ni ensucia el árbol de trabajo. Los hooks `beforeBump` no cambian nada, por lo que un fallo ahí no deja diario.

Mientras un release no haya terminado, iniciar otro se rechaza con una pista, de modo que dos releases nunca se mezclan.

## Resume

```sh
shipeasy --resume
```

Continúa con el paso que falló y omite todo lo ya hecho: sin segundo commit, sin etiqueta duplicada, con la misma versión. Primero arregla la causa (inicia sesión en npm, repara el hook) y luego reanuda.

## Undo

```sh
shipeasy undo --dry-run   # muestra lo que se desharía
shipeasy undo             # pide confirmación
shipeasy undo --deprecate # además depreca la versión en npm
```

`undo` funciona con un release sin terminar y con el último terminado. Lo que hace depende de hasta dónde llegó el release:

| El release llegó hasta | `undo` hace |
| --- | --- |
| archivos escritos, sin commit | restaura los archivos y elimina el changelog que creó |
| commit y etiqueta, sin push | borra la etiqueta y descarta el commit del release |
| push hecho | borra la etiqueta remota y local y **revierte** el commit con un commit nuevo; el historial nunca se reescribe |
| publicado en npm | pasadas 72 horas no se puede borrar nada, así que muestra una nota o depreca la versión con `--deprecate` |
| publicado en crates.io, PyPI o Maven | la versión se queda allí; muestra qué puedes hacer |

Se niega si el árbol de trabajo está sucio o si se hicieron otros commits después del release. Un GitHub release y una versión que el proxy de módulos de Go ya sirvió no se eliminan; shipeasy te lo indica.

:::note[Monorepos]
El diario pertenece a una carpeta de paquete. Ejecuta `--resume` y `undo` dentro del paquete, sin `--workspaces`.
:::
