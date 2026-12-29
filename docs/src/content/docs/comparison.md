---
title: "Comparison"
description: "How shipeasy compares with release-it, semantic-release, Changesets, np and release-please, and when one of them is the better choice."
tableOfContents: false
---

These tools solve the same problem in different ways. The biggest difference is where the version number comes from and who starts the release.

| Tool | You release by | The version comes from |
| --- | --- | --- |
| **shipeasy** | running one command, locally or in CI | commits, or your choice |
| [release-it](https://github.com/release-it/release-it) | running one command, locally or in CI | your choice, or commits with a plugin |
| [semantic-release](https://semantic-release.org) | pushing to the release branch; CI does the rest | commits |
| [Changesets](https://changesets.dev) | merging change files, then versioning and publishing | the change file written for each change |
| [np](https://github.com/sindresorhus/np) | answering prompts on your machine | your choice |
| [release-please](https://github.com/googleapis/release-please) | merging a release pull request on GitHub | commits |

## Features

| | shipeasy | release-it | semantic-release | Changesets | np | release-please |
| --- | --- | --- | --- | --- | --- | --- |
| Writes a changelog file | Yes | Plugin | Plugin | Yes | No | Yes |
| Publishes to npm | Yes | Yes | Yes | Yes | Yes | No |
| Monorepos | Yes | Plugin | Community | Yes | No | Yes |
| Other than npm | Go, Rust, Python, Java, app versions | Plugins | Plugins | Versions only | No | Many languages |
| GitLab releases | No | Yes | Plugin | No | No | No |
| Plugin system | No | Yes | Yes | No | No | Built-in only |
| Undo a finished release | Yes | No | No | No | No | No |

"No" means the tool's own documentation does not describe it. np does roll back by itself when publishing fails.

## Install size

shipeasy installs one package and nothing else. The next smallest tool is about 10× larger, and release-it about 150×.

| | Version | Packages installed | Size | Node.js |
| --- | --- | --- | --- | --- |
| **shipeasy** | 0.7.0 | 1 | 0.2 MB | 20 or newer |
| Changesets | 3.2.0 | 40 | 2.2 MB | 22.11 or newer |
| release-it | 21.3.0 | 151 | 30 MB | 22.22 or newer |
| release-please | 17.13.1 | 163 | 91 MB | 22 or newer |
| np | 12.1.1 | 356 | 38 MB | 22 or newer |
| semantic-release | 26.0.3 | 427 | 52 MB | 26.13 or newer |

Measured in December 2026 on Windows, by running `npm install <package>` in an empty project and counting everything in `node_modules`. Release-please is usually run as a GitHub Action, and np is often installed globally, so they may not add this to your project.

## Which one to choose

- **shipeasy**: you want one command that does the whole release, a preview first, and no extra dependencies. Good for packages in npm, Go, Rust, Python and Java, and small monorepos.
- **release-it**: you need GitLab, or a plugin for something unusual.
- **semantic-release**: every merge should be released without anyone deciding.
- **Changesets**: a larger monorepo with many contributors, where release notes are written by hand with each pull request.
- **np**: you publish a single npm package from your own machine and want guided prompts and many safety checks.
- **release-please**: your team wants to review each release as a pull request on GitHub, or you use a language shipeasy does not support.

shipeasy is also the youngest of these. Its first version came out in December 2026, while the others have years of use behind them. If a long track record matters most to you, pick one of them.

Coming from release-it? See [Migrate from release-it](/migrate-from-release-it/).
