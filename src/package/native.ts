import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { MobileSettings } from '../config/config.ts';
import { parse } from '../core/semver.ts';

/** How the build number (Android `versionCode`, iOS `CURRENT_PROJECT_VERSION`) is chosen. */
export type BuildNumberStrategy = 'increment' | 'semver';

export interface NativeChange {
  /** Path relative to the package directory. */
  readonly file: string;
  readonly text: string;
  /** One line for the release plan; left out when another line covers it. */
  readonly summary?: string;
}

/** `1.2.3-beta.0` → `[1, 2, 3]`; undefined when it is not semver. */
function core(version: string): [number, number, number] | undefined {
  const v = parse(version);
  return v ? [v.major, v.minor, v.patch] : undefined;
}

/** The next build number. Store releases must always increase it, so it never goes down. */
export function nextBuildNumber(current: number, version: string, strategy: BuildNumberStrategy): number {
  if (strategy === 'increment') return current + 1;
  const [major = 0, minor = 0, patch = 0] = core(version) ?? [];
  return Math.max(major * 1_000_000 + minor * 1_000 + patch, current + 1);
}

// Groovy: `versionCode 5` / `versionName "1.0"`; Kotlin DSL: `versionCode = 5` / `versionName = "1.0"`.
const GRADLE_CODE = /(\bversionCode\s*=?\s*)(\d+)/;
const GRADLE_NAME = /(\bversionName\s*=?\s*)(["'])([^"']*)\2/;

/** Updates versionCode and versionName in a build.gradle; undefined when it has neither. */
export function updateGradle(
  text: string,
  version: string,
  strategy: BuildNumberStrategy,
): { text: string; summary: string } | undefined {
  const parts: string[] = [];
  let next = text;
  const code = GRADLE_CODE.exec(next);
  if (code?.[2]) {
    const to = nextBuildNumber(Number(code[2]), version, strategy);
    next = next.replace(GRADLE_CODE, `$1${to}`);
    parts.push(`versionCode ${code[2]} → ${to}`);
  }
  const name = GRADLE_NAME.exec(next);
  if (name?.[3] !== undefined) {
    next = next.replace(GRADLE_NAME, `$1$2${version}$2`);
    parts.push(`versionName ${name[3]} → ${version}`);
  }
  return parts.length > 0 ? { text: next, summary: parts.join(', ') } : undefined;
}

/**
 * Updates MARKETING_VERSION and CURRENT_PROJECT_VERSION in an Xcode project (every build
 * configuration). The App Store only accepts numeric versions, so prerelease tags are dropped.
 */
export function updatePbxproj(
  text: string,
  version: string,
  strategy: BuildNumberStrategy,
): { text: string; summary: string } | undefined {
  const parts: string[] = [];
  let next = text;
  const build = /CURRENT_PROJECT_VERSION = (\d+);/.exec(next);
  if (build?.[1]) {
    const to = nextBuildNumber(Number(build[1]), version, strategy);
    next = next.replace(/CURRENT_PROJECT_VERSION = \d+;/g, `CURRENT_PROJECT_VERSION = ${to};`);
    parts.push(`build ${build[1]} → ${to}`);
  }
  const marketing = /MARKETING_VERSION = ([^;]+);/.exec(next);
  if (marketing?.[1]) {
    const to = (core(version) ?? [0, 0, 0]).join('.');
    next = next.replace(/MARKETING_VERSION = [^;]+;/g, `MARKETING_VERSION = ${to};`);
    parts.push(`version ${marketing[1].trim()} → ${to}`);
  }
  return parts.length > 0 ? { text: next, summary: parts.join(', ') } : undefined;
}

/** The native project files that exist and need the new version. */
export async function planNativeVersions(
  cwd: string,
  config: MobileSettings,
  version: string,
): Promise<NativeChange[]> {
  const changes: NativeChange[] = [];
  const targets: [string | false, typeof updateGradle][] = [
    [config.android, updateGradle],
    [config.ios, updatePbxproj],
  ];
  for (const [file, update] of targets) {
    if (!file || !existsSync(join(cwd, file))) continue;
    const result = update(await readFile(join(cwd, file), 'utf8'), version, config.versionCode);
    if (result) changes.push({ file, text: result.text, summary: `${file}: ${result.summary}` });
  }
  return changes;
}
