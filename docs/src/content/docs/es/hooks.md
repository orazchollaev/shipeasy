---
title: "Hooks"
description: "Ejecuta tus propios comandos de shell antes del incremento, después de él y tras el release: pruebas, builds, notificaciones."
---

```jsonc
{
  "hooks": {
    "beforeBump":   ["pnpm typecheck", "pnpm test"],  // antes de cualquier cambio en archivos
    "afterBump":    ["pnpm build"],                   // archivos escritos, aún sin commit
    "afterRelease": ["echo released ${version}"]      // después de publicar
  }
}
```

- Los comandos se ejecutan a través del shell, en orden, con tu terminal conectada. Un código de salida distinto de cero detiene el lanzamiento.
- Plantillas: `${version}`, `${latestVersion}`, `${name}`, `${tagName}`.
- Los hooks no se ejecutan en un dry run: se imprimen con el prefijo `[dry-run]`.
- Los archivos creados por un hook no se incluyen en el commit automáticamente; shipeasy solo hace stage de `package.json`, del lockfile que actualizó y del changelog.
