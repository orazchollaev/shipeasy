# Introducción

Automatización de lanzamientos sin dependencias y con tipado seguro para paquetes npm y pnpm: una alternativa pequeña y modular a `release-it`.

Un solo comando sube la versión, **escribe una nueva sección en `CHANGELOG.md`**, hace el commit, crea el tag, hace push y publica. Todo es configurable, y `--dry-run` te muestra de antemano exactamente qué pasaría.

## Instalación

```sh
npm  install --save-dev shipeasy
pnpm add     --save-dev shipeasy
```

O ejecútalo sin instalar: `npx shipeasy` / `pnpm dlx shipeasy`. Requiere Node ≥ 20.

Agrega un script para que todo el equipo use el mismo punto de entrada:

```json
{ "scripts": { "release": "shipeasy" } }
```

## Inicio rápido

```sh
pnpm release --dry-run   # 1. preview: prints the plan and the changelog, changes nothing
pnpm release             # 2. real release (asks for confirmation)
pnpm release minor       # force a minor bump
pnpm release 2.0.0       # explicit version
pnpm release prerelease  # 1.0.0 -> 1.0.1-beta.0, published under the "beta" dist-tag
```

Escribe tus commits como [Conventional Commits](https://www.conventionalcommits.org) (`feat: ...`, `fix(api): ...`, `feat!: ...`) y shipeasy deduce la versión y el changelog por ti.
