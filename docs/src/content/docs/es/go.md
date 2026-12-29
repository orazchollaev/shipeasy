---
title: "Módulos de Go"
description: "shipeasy también publica módulos de Go. Go no tiene archivo de versión: la versión es la etiqueta de git y publicar es enviar la etiqueta. Todo lo demás…"
---

shipeasy también publica módulos de Go. Go no tiene archivo de versión: **la versión es la etiqueta de git** y **publicar es enviar la etiqueta**. Todo lo demás (conventional commits, changelog, GitHub release, hooks, `--dry-run`) funciona igual que con npm.

```sh
shipeasy --dry-run     # en un directorio con go.mod
shipeasy minor
```

## Cómo funciona

- **Detección.** Un directorio con un `package.json` con versión es un paquete npm; si no, un `go.mod` lo convierte en módulo de Go. Un `package.json` que solo contiene herramientas (sin `name` ni `version`) se ignora. Se fuerza con `"ecosystem": "go"`.
- **Versión actual.** Se toma de la última etiqueta `v*`. Sin etiquetas, el módulo parte de `0.0.0`, así que un primer `feat:` da `v0.1.0`.
- **Publicación.** shipeasy hace commit del changelog, crea la etiqueta y la envía. Después pide la nueva versión al proxy de módulos de Go (`go list -m module@version`) para que esté disponible al instante. Se desactiva con `"go": { "warmProxy": false }`; si el proxy falla, solo se muestra un aviso.
- No se publica nada en npm y `--no-npm` no tiene efecto.

## Versiones mayores

Go exige que la ruta del módulo de la versión 2 en adelante termine en `/vN`. Cuando un release pasa a major 2+, shipeasy reescribe la línea `module` de `go.mod` (`example.com/app` → `example.com/app/v2`) y los imports de tus archivos `.go`. Los demás módulos que importan el tuyo deben actualizar sus propias rutas de importación.

## Workspaces

Con un archivo `go.work`, `shipeasy --workspaces` publica por separado cada módulo de `use`. Los módulos en subdirectorios reciben la etiqueta `dir/vX.Y.Z` (por ejemplo `api/v0.4.0`) y el módulo raíz simplemente `vX.Y.Z`. Un módulo anidado no forma parte del módulo superior, así que sus commits no provocan un release allí.

:::note[Nota]
Los módulos de Go de un workspace se publican de forma independiente: shipeasy no actualiza las líneas `require` entre ellos.
:::
