---
title: "Referencia de la CLI"
description: "Todas las opciones y comandos de línea de comandos de shipeasy: --dry-run, --workspaces, --preid, --tag, --no-npm, init y más."
---

```
shipeasy [increment] [options]
```

| Flag | Significado |
| --- | --- |
| `-d, --dry-run` | Muestra cada paso y la sección del changelog, sin cambiar nada |
| `-y, --yes`, `--ci` | No pide confirmación (obligatorio en shells no interactivos) |
| `--preid <id>` | Identificador de prerelease (por defecto `beta`) |
| `--tag <tag>` | dist-tag de npm bajo el cual publicar |
| `-c, --config <file>` | Usa este archivo de configuración |
| `-w, --workspaces` | Monorepo: publica cada paquete modificado por separado |
| `--filter <name>` | (con `--workspaces`) solo este paquete; repetible |
| `--resume` | Continúa el release interrumpido desde el paso en el que se detuvo |
| `--no-git` | Omite commit, tag y push |
| `--no-push` | Omite solo el push |
| `--no-publish` | No publica en ningún registro |
| `--no-npm` | Omite la publicación en npm |
| `--no-changelog` | No actualiza el changelog esta vez |
| `--github-release` / `--no-github-release` | Crea (u omite) el release de GitHub en esta ejecución |
| `--verbose` | Imprime cada comando que se ejecuta |
| `init` (comando) | Crea `.shipeasy.json`; agrega `--force` para sobrescribir |
| `undo` (comando) | Revierte el último release; `--deprecate` también depreca la versión en npm |
| `-v, --version` / `-h, --help` | |

El código de salida es `0` si todo sale bien, `1` si falla y `130` cuando rechazas la confirmación.
