---
title: "Cómo funciona"
description: "Todos los pasos de un release de shipeasy en orden: comprobaciones previas, elección de versión, hooks, changelog, commit, etiqueta, push y publicación."
---

## Cómo funciona un lanzamiento

shipeasy ejecuta estos pasos en orden y se detiene en el primer fallo:

| # | Paso | Detalles |
| - | ---- | -------- |
| 1 | **Preflight** | ¿Es un repositorio git? ¿Está limpio el directorio de trabajo? ¿Estás en `git.requireBranch`? ¿Está libre el tag? |
| 2 | **Decidir la versión** | A partir del incremento indicado, o de los commits desde el último tag (`auto`). |
| 3 | **Plan + confirmación** | Muestra el plan y pregunta `Proceed? (y/N)`. Se omite con `--yes`/`--ci`. |
| 4 | `hooks.beforeBump` | Tus comandos de shell, p. ej. las pruebas. Aún no se ha cambiado nada, así que un fallo es inofensivo. |
| 5 | **Escribir archivos** | La versión en el archivo del proyecto (`package.json`, `Cargo.toml`, …) y en su lockfile y una nueva sección en `CHANGELOG.md`. |
| 6 | `hooks.afterBump` | p. ej. recompilar para que los artefactos incluyan la nueva versión. |
| 7 | **Git** | `git add` de los archivos modificados → `git commit` → `git tag` anotado → `git push --follow-tags`. |
| 8 | **Publicar** | La herramienta habitual de tu lenguaje: `npm publish`, `cargo publish`, … Ver [Rust, Python y Java](/es/languages/). |
| 9 | **Release en GitHub** | Opcional: crea un release para el tag, con la sección del changelog como notas. |
| 10 | `hooks.afterRelease` | p. ej. notificar, desplegar la documentación. |

Algunos detalles que conviene conocer:

- Se conserva el formato: shipeasy edita solo la versión y mantiene tu indentación y tus saltos de línea.
- Si no hay un remoto git, el push se omite con una advertencia.
- Los paquetes privados (`"private": true`) nunca se publican.
- Un dry run informa los problemas del preflight (árbol sucio, rama incorrecta…) como advertencias en lugar de abortar.

## Elegir la versión

`shipeasy [increment]` acepta:

| Incremento | Resultado desde `1.2.3` |
| ---------- | ----------------------- |
| `patch` | `1.2.4` |
| `minor` | `1.3.0` |
| `major` | `2.0.0` |
| `prepatch` / `preminor` / `premajor` | `1.2.4-beta.0` / `1.3.0-beta.0` / `2.0.0-beta.0` |
| `prerelease` | `1.2.4-beta.0`, luego `1.2.4-beta.1`, … (identificador de `--preid` / `preid`) |
| `1.4.0` o `v1.4.0` | exactamente esa versión (debe ser mayor que la actual) |
| `auto` *(predeterminado)* | se deduce de los commits desde el último tag |

Reglas de `auto`:

- cualquier commit con `!` (`feat!:`) o un pie `BREAKING CHANGE:` → shipeasy pregunta: ¿**major** o **minor**? Con `--yes`/`--ci` y en un dry run usa la opción recomendada: **minor** en `0.x`, **major** a partir de `1.0.0`
- si no, cualquier `feat` → **minor**
- si no, cualquier otro commit → **patch**
- sin commits desde el último tag → error ("Nothing to release")
- si estás en un prerelease (`1.0.0-beta.0`) → continúa el prerelease (`1.0.0-beta.1`)

El "último tag" es el tag más reciente alcanzable desde `HEAD` que coincide con `git.tagName` (por defecto `v*`). Un repositorio sin tags se trata como "todo es nuevo".

Los prereleases se publican bajo un dist-tag con el nombre del identificador (`beta`), de modo que `latest` nunca se mueve por accidente. Puedes cambiarlo con `--tag` o `npm.tag`.
