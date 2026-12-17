# shipeasy

Zero-dependency, type-safe release automation for npm packages — a small, modular alternative to `release-it`.

One command bumps the version, writes the changelog, commits, tags, pushes and publishes.

```sh
npx shipeasy            # next version inferred from Conventional Commits
npx shipeasy minor      # major | minor | patch | premajor | preminor | prepatch | prerelease
npx shipeasy 2.0.0      # explicit version
npx shipeasy --dry-run  # show the plan, change nothing
```

## What it does

1. **Preflight** — git repo, clean working directory, optional required branch, tag not taken.
2. **Version** — explicit version, release type, or `auto`: breaking → major, `feat` → minor, otherwise patch (from commits since the last tag).
3. **Hooks** — `beforeBump` shell commands (tests, build…).
4. **Files** — `package.json` (+ `package-lock.json`) version, `CHANGELOG.md` section; formatting is preserved.
5. **Hooks** — `afterBump`.
6. **Git** — commit, annotated tag, `git push --follow-tags` (skipped when there is no remote).
7. **npm** — `npm publish` (prereleases go to a dist-tag named after the preid).
8. **Hooks** — `afterRelease`.

Before anything changes it prints the plan and asks for confirmation (`--yes` / `--ci` to skip; dry runs never prompt).

## Options

| Flag | Meaning |
| --- | --- |
| `-d, --dry-run` | Print every step, change nothing |
| `-y, --yes`, `--ci` | No confirmation prompt |
| `--preid <id>` | Prerelease identifier (default `beta`) |
| `--tag <tag>` | npm dist-tag |
| `-c, --config <file>` | Config file |
| `--no-git` / `--no-push` / `--no-npm` / `--no-changelog` | Skip a stage |
| `--verbose` | Print every command |

## Configuration

`.shipeasy.json`, or a `"shipeasy"` key in `package.json`. Every option is optional; unknown keys are rejected.

```jsonc
{
  "preid": "beta",
  "git": {
    "commit": true,
    "tag": true,
    "push": true,
    "requireCleanDir": true,
    "requireBranch": false,            // e.g. "main"
    "commitMessage": "chore(release): v${version}",
    "tagName": "v${version}",
    "tagAnnotation": "Release ${version}"
  },
  "npm": { "publish": true, "tag": false, "access": false },   // access: "public" | "restricted"
  "changelog": { "enabled": true, "file": "CHANGELOG.md" },
  "hooks": {
    "beforeBump": ["npm test"],
    "afterBump": ["npm run build"],
    "afterRelease": []
  }
}
```

Templates may use `${version}`, `${latestVersion}`, `${name}` (and `${tagName}` in hooks).

## API

```ts
import { release } from 'shipeasy';

const result = await release({ increment: 'minor', dryRun: true });
console.log(result.version);
```

## Layout

| Module | Responsibility |
| --- | --- |
| `semver.ts` | parse / compare / increment |
| `conventional.ts` | commit parsing, bump recommendation |
| `changelog.ts` | render and insert changelog sections |
| `config.ts` | defaults, validation, layering, loading |
| `exec.ts` | process runner; writes are skipped in dry-run |
| `git.ts`, `pkg.ts` | git operations, package.json edits |
| `version.ts` | decides the next version |
| `release.ts` | the pipeline |
| `cli.ts`, `bin.ts` | argument parsing and entry point |

## Releasing shipeasy with shipeasy

```sh
npm run release:dry   # build, then preview
npm run release       # build, test, bump, tag, push, publish
```

## Development

Requires Node ≥ 22.18 for development (tests run TypeScript natively); the published package runs on Node ≥ 20.

```sh
npm test && npm run typecheck && npm run build
```
