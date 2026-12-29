---
title: "Rust, Python y Java"
description: "Publica crates de Rust, paquetes de Python y proyectos Maven o Gradle con shipeasy: versión, changelog, etiqueta git, push y publicación."
---

shipeasy encuentra el archivo del proyecto, actualiza su versión y publica con la herramienta habitual del lenguaje. El changelog, las etiquetas, los GitHub releases, los hooks, `--dry-run`, `--resume` y `undo` funcionan igual que con npm.

```sh
npx shipeasy --dry-run
```

| | Rust | Python | Java |
| --- | --- | --- | --- |
| Versión en | `Cargo.toml`, `Cargo.lock` | `pyproject.toml`, `uv.lock` | `pom.xml`, `gradle.properties`, `build.gradle(.kts)` |
| Se publica con | `cargo publish` | Poetry, uv, `build` + `twine` | `mvn deploy`, `gradle publish` |
| Publica por defecto | sí | sí | no |

Gana la primera coincidencia: un `package.json` con versión, `go.mod`, `Cargo.toml`, `pyproject.toml` y después `pom.xml` o `build.gradle`. Usa `"ecosystem"` para elegirlo tú. shipeasy necesita Node 20 o posterior: `npx shipeasy`.

Para no publicar, usa `--no-publish` o pon `rust.publish` / `python.publish` en `false`. Antes de un release que publica, shipeasy comprueba que la herramienta esté instalada.

## Rust

- Un crate con `publish = false` no se publica.
- `version.workspace = true` no es compatible.

## Python

- Las versiones preliminares se escriben al estilo de Python: `1.1.0-beta.0` pasa a ser `1.1.0b0`. Con `--preid` solo funcionan `alpha`, `beta` y `rc`.
- Las versiones dinámicas (`dynamic = ["version"]`) no son compatibles.

## Java

- `1.2.0-SNAPSHOT` se publica como `1.2.0`, o superior si los commits lo piden. La siguiente versión SNAPSHOT la pones tú.
- Los módulos de Maven reciben la nueva versión del padre y `${revision}` funciona.
- La publicación está desactivada por defecto, porque el archivo de build debe indicar primero dónde publicar. Actívala con:

```json
{ "java": { "publish": true } }
```

:::note[Nota]
`--workspaces` solo funciona con npm y Go.
:::
