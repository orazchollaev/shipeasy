import { readFile } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { ShipeasyError } from '../core/errors.ts';

export interface GitConfig {
  commit: boolean;
  tag: boolean;
  push: boolean;
  requireCleanDir: boolean;
  /** Only allow releasing from this branch; `false` disables the check. */
  requireBranch: string | false;
  commitMessage: string;
  tagName: string;
  tagAnnotation: string;
}

export interface NpmConfig {
  publish: boolean;
  /** npm dist-tag. `false` = derive from the prerelease id (or `latest`). */
  tag: string | false;
  access: 'public' | 'restricted' | false;
}

export interface GithubConfig {
  /** Create a GitHub release for the tag (notes = the changelog section). */
  release: boolean;
  draft: boolean;
  /** Release title template. */
  releaseName: string;
  /**
   * Template of the release notes (the body). Variables: changelog (this version's changelog
   * section without its heading), version, name, date, tagName, previousTag, compareUrl.
   */
  notes: string;
  /** Environment variable holding the token (GH_TOKEN and the `gh` CLI are fallbacks). */
  tokenEnv: string;
  /** "owner/name"; `false` = taken from the git remote. */
  repo: string | false;
}

export interface ChangelogSection {
  /** Conventional-commit type, e.g. "feat". */
  type: string;
  title: string;
}

export interface ChangelogConfig {
  /** Write a new section to the changelog on every release. */
  enabled: boolean;
  file: string;
  /** Top-level heading used when the file has to be created. */
  header: string;
  /** Heading of each release. Variables: version, date, tagName, previousVersion, previousTag. */
  heading: string;
  /** Ready-made section titles; `sections`, `breakingTitle` and `otherTitle` override them. */
  style: 'plain' | 'emoji' | 'badges';
  /** Which commit types are listed, in order. Types not listed are left out. */
  sections: ChangelogSection[];
  breakingTitle: string;
  /** Title for non-conventional commits; `false` leaves them out. */
  otherTitle: string | false;
  showHash: boolean;
  /** Link template for commit hashes, e.g. "https://github.com/me/repo/commit/${hash}". */
  commitUrl: string | false;
}

export interface GoConfig {
  /** After pushing the tag, ask the Go module proxy for it so it is available right away. */
  warmProxy: boolean;
}

export interface PublishConfig {
  /** Publish to the registry after pushing. */
  publish: boolean;
}

export interface MobileSettings {
  /** build.gradle of the Android app; false skips Android. Only used when the file exists. */
  android: string | false;
  /** project.pbxproj of the iOS app; false skips iOS. Only used when the file exists. */
  ios: string | false;
  /** Build number: `increment` (previous + 1) or `semver` (major * 1,000,000 + minor * 1,000 + patch). */
  versionCode: 'increment' | 'semver';
}

export interface HooksConfig {
  /** Shell commands run before any file is changed. */
  beforeBump: string[];
  /** Run after package.json and the changelog were written, before the commit. */
  afterBump: string[];
  afterRelease: string[];
}

export interface ShipeasyConfig {
  preid: string;
  /** What is being released. `auto` looks for package.json, go.mod, Cargo.toml, pyproject.toml, pom.xml, build.gradle. */
  ecosystem: 'auto' | 'npm' | 'go' | 'rust' | 'python' | 'java';
  /** Which tool publishes the npm package. `auto` detects it. */
  packageManager: 'auto' | 'npm' | 'pnpm' | 'yarn' | 'bun';
  git: GitConfig;
  npm: NpmConfig;
  changelog: ChangelogConfig;
  github: GithubConfig;
  go: GoConfig;
  rust: PublishConfig;
  python: PublishConfig;
  java: PublishConfig;
  mobile: MobileSettings;
  hooks: HooksConfig;
}

export type DeepPartial<T> = {
  [K in keyof T]?: T[K] extends readonly unknown[] ? T[K] : T[K] extends object ? DeepPartial<T[K]> : T[K];
};

/** A config file; `$schema` only points editors at the JSON Schema. */
export type ConfigInput = DeepPartial<ShipeasyConfig> & { $schema?: string };

/** Where the JSON Schema of the config file is published. */
export const SCHEMA_URL = 'https://shipeasy.web.app/schema.json';

export const DEFAULT_CONFIG: Readonly<ShipeasyConfig> = {
  preid: 'beta',
  ecosystem: 'auto',
  packageManager: 'auto',
  git: {
    commit: true,
    tag: true,
    push: true,
    requireCleanDir: true,
    requireBranch: false,
    commitMessage: 'chore(release): v${version}',
    tagName: 'v${version}',
    tagAnnotation: 'Release ${version}',
  },
  npm: { publish: true, tag: false, access: false },
  changelog: {
    enabled: true,
    file: 'CHANGELOG.md',
    header: '# Changelog',
    heading: '## ${version} (${date})',
    style: 'plain',
    sections: [
      { type: 'feat', title: 'Features' },
      { type: 'fix', title: 'Bug Fixes' },
      { type: 'perf', title: 'Performance' },
      { type: 'refactor', title: 'Refactoring' },
      { type: 'docs', title: 'Documentation' },
      { type: 'revert', title: 'Reverts' },
    ],
    breakingTitle: 'BREAKING CHANGES',
    otherTitle: 'Other Changes',
    showHash: true,
    commitUrl: false,
  },
  github: {
    release: false,
    draft: false,
    releaseName: 'v${version}',
    notes: '${changelog}',
    tokenEnv: 'GITHUB_TOKEN',
    repo: false,
  },
  go: { warmProxy: true },
  rust: { publish: true },
  python: { publish: true },
  // Needs a repository and credentials set up in the build file, which most Java apps do not have.
  java: { publish: false },
  mobile: {
    android: 'android/app/build.gradle',
    ios: 'ios/App/App.xcodeproj/project.pbxproj',
    versionCode: 'increment',
  },
  hooks: { beforeBump: [], afterBump: [], afterRelease: [] },
};

// ---------------------------------------------------------------------------
// Runtime validation of untrusted JSON (the one place types are asserted)
// ---------------------------------------------------------------------------

export type Schema =
  | { readonly type: 'boolean' }
  | { readonly type: 'string' }
  | { readonly type: 'strings' }
  | { readonly type: 'stringOrFalse' }
  | { readonly type: 'oneOf'; readonly values: readonly string[] }
  | { readonly type: 'oneOfOrFalse'; readonly values: readonly string[] }
  | { readonly type: 'sections' }
  | { readonly type: 'object'; readonly fields: Readonly<Record<string, Schema>> };

const bool: Schema = { type: 'boolean' };
const str: Schema = { type: 'string' };
const strings: Schema = { type: 'strings' };

export const CONFIG_SCHEMA: Schema = {
  type: 'object',
  fields: {
    $schema: str,
    preid: str,
    ecosystem: { type: 'oneOf', values: ['auto', 'npm', 'go', 'rust', 'python', 'java'] },
    packageManager: { type: 'oneOf', values: ['auto', 'npm', 'pnpm', 'yarn', 'bun'] },
    git: {
      type: 'object',
      fields: {
        commit: bool,
        tag: bool,
        push: bool,
        requireCleanDir: bool,
        requireBranch: { type: 'stringOrFalse' },
        commitMessage: str,
        tagName: str,
        tagAnnotation: str,
      },
    },
    npm: {
      type: 'object',
      fields: {
        publish: bool,
        tag: { type: 'stringOrFalse' },
        access: { type: 'oneOfOrFalse', values: ['public', 'restricted'] },
      },
    },
    changelog: {
      type: 'object',
      fields: {
        enabled: bool,
        file: str,
        header: str,
        heading: str,
        style: { type: 'oneOf', values: ['plain', 'emoji', 'badges'] },
        sections: { type: 'sections' },
        breakingTitle: str,
        otherTitle: { type: 'stringOrFalse' },
        showHash: bool,
        commitUrl: { type: 'stringOrFalse' },
      },
    },
    github: {
      type: 'object',
      fields: {
        release: bool,
        draft: bool,
        releaseName: str,
        notes: str,
        tokenEnv: str,
        repo: { type: 'stringOrFalse' },
      },
    },
    go: { type: 'object', fields: { warmProxy: bool } },
    rust: { type: 'object', fields: { publish: bool } },
    python: { type: 'object', fields: { publish: bool } },
    java: { type: 'object', fields: { publish: bool } },
    mobile: {
      type: 'object',
      fields: {
        android: { type: 'stringOrFalse' },
        ios: { type: 'stringOrFalse' },
        versionCode: { type: 'oneOf', values: ['increment', 'semver'] },
      },
    },
    hooks: {
      type: 'object',
      fields: { beforeBump: strings, afterBump: strings, afterRelease: strings },
    },
  },
};

function check(schema: Schema, value: unknown, path: string, source: string): void {
  const fail = (expected: string): never => {
    throw new ShipeasyError(`Invalid config in ${source}: "${path}" must be ${expected}.`);
  };
  switch (schema.type) {
    case 'boolean':
      if (typeof value !== 'boolean') fail('a boolean');
      return;
    case 'string':
      if (typeof value !== 'string' || value === '') fail('a non-empty string');
      return;
    case 'strings':
      if (!Array.isArray(value) || !value.every((v) => typeof v === 'string')) {
        fail('an array of strings');
      }
      return;
    case 'stringOrFalse':
      if (value !== false && (typeof value !== 'string' || value === '')) {
        fail('a non-empty string or false');
      }
      return;
    case 'oneOf':
      if (!(typeof value === 'string' && schema.values.includes(value))) {
        fail(`one of ${schema.values.map((v) => `"${v}"`).join(', ')}`);
      }
      return;
    case 'sections':
      if (
        !Array.isArray(value) ||
        !value.every(
          (v) =>
            isPlainObject(v) &&
            typeof v['type'] === 'string' &&
            typeof v['title'] === 'string' &&
            Object.keys(v).length === 2,
        )
      ) {
        fail('an array of { "type": string, "title": string }');
      }
      return;
    case 'oneOfOrFalse':
      if (value !== false && !(typeof value === 'string' && schema.values.includes(value))) {
        fail(`one of ${schema.values.map((v) => `"${v}"`).join(', ')} or false`);
      }
      return;
    case 'object': {
      if (typeof value !== 'object' || value === null || Array.isArray(value)) fail('an object');
      for (const [key, child] of Object.entries(value as Record<string, unknown>)) {
        const childSchema = schema.fields[key];
        const childPath = path ? `${path}.${key}` : key;
        if (!childSchema) {
          throw new ShipeasyError(`Invalid config in ${source}: unknown option "${childPath}".`);
        }
        check(childSchema, child, childPath, source);
      }
    }
  }
}

/** Validates arbitrary JSON and narrows it to {@link ConfigInput}. */
export function parseConfig(input: unknown, source: string): ConfigInput {
  check(CONFIG_SCHEMA, input, '', source);
  return input as ConfigInput;
}

// ---------------------------------------------------------------------------
// Merging and loading
// ---------------------------------------------------------------------------

type Json = Record<string, unknown>;
const isPlainObject = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);

function mergeInto(target: Json, patch: Json): Json {
  for (const [key, value] of Object.entries(patch)) {
    if (value === undefined) continue;
    const current = target[key];
    target[key] =
      isPlainObject(value) && isPlainObject(current)
        ? mergeInto({ ...current }, value)
        : Array.isArray(value)
          ? [...value]
          : value;
  }
  return target;
}

/** Emoji and badge color of each section title, by commit type. */
const TITLE_MARKS: Readonly<Record<string, readonly [emoji: string, color: string]>> = {
  breaking: ['💥', 'd1242f'],
  feat: ['✨', '1a7f37'],
  fix: ['🐛', 'bc4c00'],
  perf: ['⚡', '8250df'],
  refactor: ['♻️', '0e7490'],
  docs: ['📚', '0969da'],
  revert: ['⏪', '6e7781'],
  other: ['📦', '57606a'],
};

/** The default section titles, decorated for a changelog style. */
function styleLayer(style: ChangelogConfig['style'] | undefined): ConfigInput {
  if (style !== 'emoji' && style !== 'badges') return {};
  const decorate = (type: string, title: string): string => {
    const [emoji, color] = TITLE_MARKS[type]!;
    return style === 'emoji'
      ? `${emoji} ${title}`
      : `![${title}](https://img.shields.io/badge/${title.replaceAll(' ', '_')}-${color}?style=for-the-badge)`;
  };
  const { sections, breakingTitle, otherTitle } = DEFAULT_CONFIG.changelog;
  return {
    changelog: {
      sections: sections.map(({ type, title }) => ({ type, title: decorate(type, title) })),
      breakingTitle: decorate('breaking', breakingTitle),
      otherTitle: otherTitle && decorate('other', otherTitle),
    },
  };
}

/** Layers partial configs over the defaults; later layers win. Arrays are replaced, not concatenated. */
export function resolveConfig(...layers: readonly ConfigInput[]): ShipeasyConfig {
  const base = structuredClone(DEFAULT_CONFIG) as unknown as Json;
  const style = layers.map((layer) => layer.changelog?.style).findLast((s) => s !== undefined);
  for (const layer of [styleLayer(style), ...layers]) mergeInto(base, layer as Json);
  return base as unknown as ShipeasyConfig;
}

async function readJson(path: string): Promise<unknown | undefined> {
  let text: string;
  try {
    text = await readFile(path, 'utf8');
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') return undefined;
    throw error;
  }
  try {
    return JSON.parse(text);
  } catch (error) {
    throw new ShipeasyError(`Could not parse ${path}: ${(error as Error).message}`);
  }
}

/** Reads `--config <file>`, else `.shipeasy.json`, else the `"shipeasy"` key of package.json. */
export async function loadConfig(cwd: string, explicitPath?: string): Promise<ConfigInput> {
  if (explicitPath) {
    const path = resolve(cwd, explicitPath);
    const json = await readJson(path);
    if (json === undefined) throw new ShipeasyError(`Config file not found: ${path}`);
    return parseConfig(json, explicitPath);
  }
  const rc = await readJson(join(cwd, '.shipeasy.json'));
  if (rc !== undefined) return parseConfig(rc, '.shipeasy.json');

  const pkg = await readJson(join(cwd, 'package.json'));
  if (isPlainObject(pkg) && pkg['shipeasy'] !== undefined) {
    return parseConfig(pkg['shipeasy'], 'package.json "shipeasy"');
  }
  return {};
}
