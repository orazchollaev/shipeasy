---
title: "Comparación"
description: "shipeasy frente a release-it, semantic-release, Changesets, np y release-please, y cuándo conviene más cada uno."
tableOfContents: false
---

Estas herramientas resuelven el mismo problema de formas distintas. La mayor diferencia es de dónde sale el número de versión y quién inicia el release.

| Herramienta | Cómo se hace un release | La versión sale de |
| --- | --- | --- |
| **shipeasy** | con un comando, en local o en CI | los commits, o tu elección |
| [release-it](https://github.com/release-it/release-it) | con un comando, en local o en CI | tu elección, o los commits con un plugin |
| [semantic-release](https://semantic-release.org) | con un push a la rama de release; la CI hace el resto | los commits |
| [Changesets](https://changesets.dev) | fusionando archivos de cambios y luego versionando y publicando | el archivo que se escribe para cada cambio |
| [np](https://github.com/sindresorhus/np) | respondiendo preguntas en tu equipo | tu elección |
| [release-please](https://github.com/googleapis/release-please) | fusionando un pull request de release en GitHub | los commits |

## Funciones

| | shipeasy | release-it | semantic-release | Changesets | np | release-please |
| --- | --- | --- | --- | --- | --- | --- |
| Escribe un archivo de changelog | Sí | Plugin | Plugin | Sí | No | Sí |
| Publica en npm | Sí | Sí | Sí | Sí | Sí | No |
| Monorepos | Sí | Plugin | Comunidad | Sí | No | Sí |
| Además de npm | Go, Rust, Python, Java, versiones de apps | Plugin | Plugin | Solo versiones | No | Muchos lenguajes |
| Releases de GitLab | No | Sí | Plugin | No | No | No |
| Sistema de plugins | No | Sí | Sí | No | No | Solo integrados |
| Deshacer un release terminado | Sí | No | No | No | No | No |

«No» significa que la documentación de la herramienta no lo describe. np sí revierte por su cuenta cuando falla la publicación.

## Tamaño de instalación

| | Versión | Paquetes instalados | Tamaño | Node.js |
| --- | --- | --- | --- | --- |
| **shipeasy** | 0.5.1 | 1 | 0,2 MB | 20 o posterior |
| Changesets | 3.2.0 | 40 | 2,2 MB | 22.11 o posterior |
| release-it | 21.3.0 | 151 | 30 MB | 22.22 o posterior |
| release-please | 17.13.1 | 163 | 91 MB | 22 o posterior |
| np | 12.1.1 | 356 | 38 MB | 22 o posterior |
| semantic-release | 26.0.3 | 427 | 52 MB | 26.13 o posterior |

Medido en diciembre de 2026 en Windows, ejecutando `npm install <paquete>` en un proyecto vacío y contando todo lo que hay en `node_modules`. release-please suele usarse como GitHub Action y np a menudo se instala de forma global, así que puede que no añadan esto a tu proyecto.

## Velocidad

shipeasy hace el mismo release más del doble de rápido que release-it:

| | shipeasy | release-it | Más rápido |
| --- | --- | --- | --- |
| Release completo | 0,67 s | 1,52 s | 2,3× |
| Dry run | 0,39 s | 0,85 s | 2,2× |
| Arranque (`--version`) | 0,06 s | 0,30 s | 5,2× |

Medianas de 7 ejecuciones en diciembre de 2026 con shipeasy 0.5.1 y release-it 21.3.0 con su plugin de changelog, en un Intel i7-9700 con Windows y Node.js 26. Cada release incluye 10 commits, changelog, commit, tag y push a un repositorio local. No incluye la publicación en npm, que depende de npm y de tu red. Pruébalo con `pnpm benchmark` ([código](https://github.com/orazchollaev/shipeasy/blob/main/scripts/benchmark.ts)). Las demás herramientas reparten el trabajo de otra forma, así que no se midieron.

## Cuál elegir

- **shipeasy**: quieres un comando que haga todo el release, una vista previa y ninguna dependencia adicional. Va bien para paquetes de npm, Go, Rust, Python y Java, y monorepos pequeños.
- **release-it**: necesitas GitLab o un plugin para algo poco habitual.
- **semantic-release**: cada merge debe publicarse sin que nadie decida.
- **Changesets**: un monorepo grande con muchos colaboradores, donde las notas se escriben a mano en cada pull request.
- **np**: publicas un solo paquete npm desde tu equipo y quieres preguntas guiadas y muchas comprobaciones de seguridad.
- **release-please**: tu equipo quiere revisar cada release como pull request en GitHub, o usas un lenguaje que shipeasy no admite.

shipeasy es también la más joven. Su primera versión salió en diciembre de 2026, mientras que las demás llevan años en uso. Si lo que más te importa es una larga trayectoria, elige una de ellas.

¿Vienes de release-it? Consulta [Migrar desde release-it](/es/migrate-from-release-it/).
