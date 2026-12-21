---
title: "GitHub releases"
description: "Turn it on and every release also appears under your repository's Releases tab, with the changelog section of that version as the notes:"
---

Turn it on and every release also appears under your repository's **Releases** tab, with the changelog section of that version as the notes:

```json
{ "github": { "release": true } }
```

(or `shipeasy --github-release` for a single run).

How it works:

- It runs **after** the push and the publish, so a failed publish never leaves a GitHub release behind. It uses the GitHub REST API through Node's built-in `fetch` — no extra dependency.
- **Token:** read from the environment variable named by `github.tokenEnv` (default `GITHUB_TOKEN`), then `GH_TOKEN`, then `gh auth token` if the GitHub CLI is installed. The token needs permission to write repository contents (classic: `repo`; fine-grained: *Contents: Read and write*).
- **Repository:** taken from the `origin` remote (`https://github.com/me/repo.git` or `git@github.com:me/repo.git`), or set `github.repo` to `"me/repo"`.
- **No token? Your browser opens instead.** After the push, shipeasy opens GitHub's *new release* page in your default browser with the tag, title, pre-release flag and notes already filled in — you only press **Publish release**. The link is also printed, in case no browser can be launched (very long notes are shortened to keep the link usable). In CI there is no token problem to solve: set `GITHUB_TOKEN` there.
- An unknown repository aborts *before* anything is changed (in a dry run it is only a warning).
- Versions with a prerelease part (`1.0.0-beta.0`) are marked as *pre-release* on GitHub.
- The release needs the tag on GitHub, so keep `git.tag` and `git.push` enabled.
- With `--dry-run` no API call is made and no browser is opened.

```jsonc
{
  "github": {
    "release": true,
    "draft": false,                  // true = create a draft you publish by hand
    "releaseName": "v${version}",    // title; variables: version, name
    "notes": "${changelog}",         // release body template, see below
    "tokenEnv": "GITHUB_TOKEN",
    "repo": false                    // or "me/repo"
  }
}
```

## Release notes template

The text of a GitHub release does not have to be the changelog verbatim. `github.notes` is its own template (default `${changelog}`), independent of `changelog.*`, so the file and the GitHub page can look different:

```json
{
  "github": {
    "releaseName": "${name} ${version}",
    "notes": "## What's new in ${version}\n\n${changelog}\n\n**Full diff:** ${compareUrl}\n\n`npm i ${name}@${version}`"
  }
}
```

| Variable | Value |
| --- | --- |
| `${changelog}` | this version's changelog section **without** its heading (built even if `changelog.enabled` is `false`) |
| `${version}`, `${name}`, `${date}` | version, package name, `YYYY-MM-DD` |
| `${tagName}`, `${previousTag}` | new tag, previous tag |
| `${compareUrl}` | `https://github.com/<owner>/<repo>/compare/<previousTag>...<tagName>` |

The same text is prefilled in the browser form when no token is available.
