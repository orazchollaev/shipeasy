# Changelog

## 0.8.0 (2027-01-02)

### Features

- **cli:** ask major or minor for breaking changes and add brand colors (c0c6e69)

### Documentation

- compare install size instead of speed (d331b7f)

## 0.7.0 (2026-12-29)

### Features

- **go:** rewrite imports on a major release and support init (36feeb3)
- support Rust, Python and Java projects (97f786c)
- support Yarn and Bun and detect the package manager in monorepos (13d2193)
- add ready-made changelog styles (plain, emoji, badges) (21a9690)

### Documentation

- cover the new languages in the remaining guides (4c43f3a)
- add a what's new page built from CHANGELOG.md (7fe82f6)

## 0.6.0 (2026-12-28)

### Features

- name the package in workspace release titles and accept exact versions (bf79423)

## 0.5.2 (2026-12-25)

### Bug Fixes

- **cli:** finish the release when the output pipe is closed early (6b31762)

### Documentation

- animate the header logo on hover (c86e665)
- compare shipeasy with other release tools and add a release-it guide (63e6e4e)
- new logo, colors and brand assets for the READMEs and site (3fe35de)

## 0.5.1 (2026-12-25)

### Bug Fixes

- keep the changelog and native versions when a bump is resumed (931ff4a)

## 0.5.0 (2026-12-25)

### Features

- update native app versions for Capacitor and React Native projects (8b56b07)

### Documentation

- describe the mobile app versions in the READMEs (1c3998b)
- add a mobile apps page and the mobile options in five languages (c3c020a)

## 0.4.0 (2026-12-22)

### Features

- publish a JSON Schema for .shipeasy.json (b705500)
- resume an interrupted release and undo a finished one (cef1c22)

### Documentation

- describe resume, undo and editor support in the READMEs (d12fa6e)
- add a resume and undo page, the JSON Schema and the new flags (6669b71)

## 0.3.1 (2026-12-21)

### Features

- **docs:** rebuild the docs site on Astro Starlight with pnpm (c61f7cc)

### Documentation

- describe the Astro docs site in the README (55c4f0e)

## 0.3.0 (2026-12-21)

### Features

- add Go module support (019c9b1)
- **docs:** redesign the docs site (3b08e8c)
- **docs:** deploy to Firebase Hosting and add Firebase Analytics (fe3f56f)
- add monorepo support with --workspaces (66c5f81)
- **docs:** minimal redesign, light/dark theme and five languages (ca336e7)

### Documentation

- add a Go modules page and the new options in five languages (85ae098)
- add a monorepos page and the new workspace flags in five languages (5f1afc7)

## 0.2.0 (2026-12-17)

### Features

- **github:** separate release notes template (github.notes) (df0a138)
- **init:** add `shipeasy init` to create .shipeasy.json (063b6f9)

### Refactoring

- split src and tests into modular folders (95aed00)

### Documentation

- add Vite documentation site (deployable on Vercel, excluded from the npm package) (887fc3b)
- document init and the release notes template (163ea79)

## 0.1.1 (2026-12-17)

### Features

- **github:** open the prefilled new-release page when there is no token (cf337c3)
- **github:** create a GitHub release with the changelog as notes (5c23024)

### Bug Fixes

- **git:** set upstream on the first push (b2334bc)

## 0.1.0 (2026-12-17)

### Features

- pnpm support, configurable changelog, full docs (09af02a)
- initial MVP of shipeasy (bfd61fb)

### Bug Fixes

- normalise line endings (1a9ea81)
