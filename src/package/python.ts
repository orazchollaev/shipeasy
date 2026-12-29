import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ShipeasyError } from '../core/errors.ts';
import { parse } from '../core/semver.ts';
import type { Command, Project } from './project.ts';
import { getString, hasTable, setLockedVersion, setString } from './toml.ts';

const PHASES: Readonly<Record<string, string>> = {
  a: 'alpha',
  alpha: 'alpha',
  b: 'beta',
  beta: 'beta',
  c: 'rc',
  rc: 'rc',
  pre: 'rc',
  preview: 'rc',
};

/** PEP 440 → semver: `1.0` → `1.0.0`, `1.0.0b2` → `1.0.0-beta.2`. */
export function fromPep440(version: string): string | undefined {
  const m = /^(\d+)(?:\.(\d+))?(?:\.(\d+))?(?:[-._]?(alpha|a|beta|b|preview|pre|rc|c)[-._]?(\d*))?$/i.exec(
    version,
  );
  if (!m) return undefined;
  const core = [m[1], m[2] ?? 0, m[3] ?? 0].map(Number).join('.');
  return m[4] ? `${core}-${PHASES[m[4].toLowerCase()]}.${Number(m[5])}` : core;
}

/** semver → PEP 440: `1.0.0-beta.2` → `1.0.0b2`. */
export function toPep440(version: string): string {
  const v = parse(version);
  const core = v && `${v.major}.${v.minor}.${v.patch}`;
  if (core && v.prerelease.length === 0) return core;
  const [id, n = 0, ...rest] = v?.prerelease ?? [];
  const phase = { alpha: 'a', beta: 'b', rc: 'rc' }[String(id)];
  if (!phase || typeof n !== 'number' || rest.length > 0) {
    throw new ShipeasyError(`Python cannot express ${version}: prereleases must be alpha, beta or rc.`);
  }
  return `${core}${phase}${n}`;
}

const python = process.platform === 'win32' ? 'python' : 'python3';

export async function readPythonProject(cwd: string): Promise<Project> {
  const path = join(cwd, 'pyproject.toml');
  if (!existsSync(path)) throw new ShipeasyError(`No pyproject.toml found in ${cwd}`);
  const text = await readFile(path, 'utf8');
  const table = getString(text, 'project', 'version') === undefined ? 'tool.poetry' : 'project';
  const name = getString(text, 'project', 'name') ?? getString(text, 'tool.poetry', 'name');
  const current = getString(text, table, 'version');
  if (!name) throw new ShipeasyError('pyproject.toml has no project name.');
  if (current === undefined) {
    throw new ShipeasyError(
      'pyproject.toml has no "version" in [project] or [tool.poetry] (dynamic versions are not supported).',
    );
  }
  const semver = fromPep440(current);
  if (!semver) throw new ShipeasyError(`pyproject.toml: unsupported version "${current}".`);

  const poetry = hasTable(text, 'tool.poetry') || existsSync(join(cwd, 'poetry.lock'));
  const uv = existsSync(join(cwd, 'uv.lock')) || hasTable(text, 'tool.uv');
  const publish = (version: string): Command[] => {
    if (poetry) return [{ file: 'poetry', args: ['publish', '--build', '--no-interaction'] }];
    // Only this version: dist/ may still hold older builds. uv and twine expand the glob themselves.
    const files = `dist/*-${toPep440(version)}[-.]*`;
    return uv
      ? [
          { file: 'uv', args: ['build'] },
          { file: 'uv', args: ['publish', files] },
        ]
      : [
          { file: python, args: ['-m', 'build'] },
          { file: python, args: ['-m', 'twine', 'upload', '--non-interactive', files] },
        ];
  };

  return {
    name,
    version: semver,
    private: text.includes('Private :: Do Not Upload'),
    async plan(version) {
      const next = toPep440(version);
      const changes = [
        {
          file: 'pyproject.toml',
          text: setString(text, table, 'version', next),
          summary: `pyproject.toml: ${current} → ${next}`,
        },
      ];
      if (existsSync(join(cwd, 'uv.lock'))) {
        const lock = await readFile(join(cwd, 'uv.lock'), 'utf8');
        const normalized = name.toLowerCase().replace(/[-_.]+/g, '-');
        // uv may keep the version as written or normalize it.
        const updated = [current, toPep440(semver)].reduce(
          (l, from) => setLockedVersion(l, normalized, from, next),
          lock,
        );
        if (updated !== lock) changes.push({ file: 'uv.lock', text: updated, summary: 'uv.lock' });
      }
      return changes;
    },
    publish,
    check: poetry
      ? { file: 'poetry', args: ['--version'] }
      : uv
        ? { file: 'uv', args: ['--version'] }
        : { file: python, args: ['-c', 'import build, twine'] },
  };
}
