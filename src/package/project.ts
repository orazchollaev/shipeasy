import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { readJavaProject } from './java.ts';
import type { NativeChange } from './native.ts';
import { parsePackage } from './pkg.ts';
import { readPythonProject } from './python.ts';
import { readRustProject } from './rust.ts';

export type Ecosystem = 'npm' | 'go' | 'rust' | 'python' | 'java';

export interface Command {
  readonly file: string;
  readonly args: readonly string[];
}

/** A project whose version lives in a file other than package.json. */
export interface Project {
  readonly name: string;
  /** Always semver, even when the file spells it differently (`1.0b1`, `1.0-SNAPSHOT`). */
  readonly version: string;
  readonly private: boolean;
  /** The files that change for a new version. Throws when the ecosystem cannot express it. */
  plan(version: string): Promise<NativeChange[]>;
  /** The commands that publish the version; `dirty` when the release was not committed. */
  publish(version: string, dirty: boolean): readonly Command[];
  /** Fails when the publishing tool is not installed. */
  readonly check: Command;
}

const JAVA_FILES = ['pom.xml', 'build.gradle', 'build.gradle.kts'];

/** `auto`: a versioned package.json, else go.mod, Cargo.toml, pyproject.toml, then Maven or Gradle. */
export function detectEcosystem(cwd: string, configured: Ecosystem | 'auto'): Ecosystem {
  if (configured !== 'auto') return configured;
  const has = (file: string): boolean => existsSync(join(cwd, file));
  if (has('package.json')) {
    try {
      parsePackage(readFileSync(join(cwd, 'package.json'), 'utf8'));
      return 'npm';
    } catch {
      // a tooling-only package.json (no name/version) does not make this an npm package
    }
  }
  if (has('go.mod')) return 'go';
  if (has('Cargo.toml')) return 'rust';
  if (has('pyproject.toml')) return 'python';
  return JAVA_FILES.some(has) ? 'java' : 'npm';
}

export function readProject(cwd: string, ecosystem: 'rust' | 'python' | 'java'): Promise<Project> {
  if (ecosystem === 'rust') return readRustProject(cwd);
  return ecosystem === 'python' ? readPythonProject(cwd) : readJavaProject(cwd);
}
