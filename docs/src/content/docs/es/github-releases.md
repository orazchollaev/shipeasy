---
title: "Releases de GitHub"
description: "Actívalo y cada lanzamiento aparecerá también en la pestaña Releases de tu repositorio, con la sección del changelog de esa versión como notas:"
---

Actívalo y cada lanzamiento aparecerá también en la pestaña **Releases** de tu repositorio, con la sección del changelog de esa versión como notas:

```json
{ "github": { "release": true } }
```

(o `shipeasy --github-release` para una sola ejecución).

Cómo funciona:

- Se ejecuta **después** del push y de la publicación, así que una publicación fallida nunca deja un release de GitHub huérfano. Usa la API REST de GitHub mediante el `fetch` integrado de Node, sin dependencias adicionales.
- **Token:** se lee de la variable de entorno indicada en `github.tokenEnv` (por defecto `GITHUB_TOKEN`), luego de `GH_TOKEN`, y después de `gh auth token` si tienes instalada la CLI de GitHub. El token necesita permiso para escribir el contenido del repositorio (clásico: `repo`; de granularidad fina: *Contents: Read and write*).
- **Repositorio:** se toma del remoto `origin` (`https://github.com/me/repo.git` o `git@github.com:me/repo.git`), o define `github.repo` como `"me/repo"`.
- **¿Sin token? Se abre tu navegador.** Tras el push, shipeasy abre en tu navegador predeterminado la página *new release* de GitHub con el tag, el título, la marca de pre-release y las notas ya completados: solo tienes que pulsar **Publish release**. El enlace también se imprime, por si no se puede abrir ningún navegador (las notas muy largas se acortan para que el enlace siga siendo utilizable). En CI no hay problema de token que resolver: define `GITHUB_TOKEN` ahí.
- Un repositorio desconocido aborta *antes* de cambiar nada (en un dry run solo es una advertencia).
- Las versiones con parte de prerelease (`1.0.0-beta.0`) se marcan como *pre-release* en GitHub.
- El release necesita el tag en GitHub, así que mantén habilitados `git.tag` y `git.push`.
- Con `--dry-run` no se hace ninguna llamada a la API ni se abre el navegador.

```jsonc
{
  "github": {
    "release": true,
    "draft": false,                  // true = crea un borrador que publicas a mano
    "releaseName": "v${version}",    // título; variables: version, name
    "notes": "${changelog}",         // plantilla del cuerpo del release, ver abajo
    "tokenEnv": "GITHUB_TOKEN",
    "repo": false                    // o "me/repo"
  }
}
```

## Plantilla de notas del release

El texto de un release de GitHub no tiene por qué ser el changelog tal cual. `github.notes` es su propia plantilla (por defecto `${changelog}`), independiente de `changelog.*`, de modo que el archivo y la página de GitHub pueden verse distintos:

```json
{
  "github": {
    "releaseName": "${name} ${version}",
    "notes": "## What's new in ${version}\n\n${changelog}\n\n**Full diff:** ${compareUrl}\n\n`npm i ${name}@${version}`"
  }
}
```

| Variable | Valor |
| --- | --- |
| `${changelog}` | la sección del changelog de esta versión **sin** su encabezado (se genera aunque `changelog.enabled` sea `false`) |
| `${version}`, `${name}`, `${date}` | versión, nombre del paquete, `YYYY-MM-DD` |
| `${tagName}`, `${previousTag}` | tag nuevo, tag anterior |
| `${compareUrl}` | `https://github.com/<owner>/<repo>/compare/<previousTag>...<tagName>` |

El mismo texto se rellena de antemano en el formulario del navegador cuando no hay token disponible.
