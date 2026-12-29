import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { ShipeasyError } from '../core/errors.ts';
import { isValid } from '../core/semver.ts';
import type { Project } from './project.ts';
import { getString, setLockedVersion, setString } from './toml.ts';

export async function readRustProject(cwd: string): Promise<Project> {
  const path = join(cwd, 'Cargo.toml');
  if (!existsSync(path)) throw new ShipeasyError(`No Cargo.toml found in ${cwd}`);
  const text = await readFile(path, 'utf8');
  const name = getString(text, 'package', 'name');
  const current = getString(text, 'package', 'version');
  if (!name) throw new ShipeasyError('Cargo.toml has no [package] name. Run shipeasy inside a crate.');
  if (!current || !isValid(current)) {
    throw new ShipeasyError(
      'Cargo.toml needs a semver "version" in [package] (version.workspace is not supported).',
    );
  }
  return {
    name,
    version: current,
    private: /^publish\s*=\s*(?:false|\[\s*\])/m.test(text),
    async plan(version) {
      const changes = [
        {
          file: 'Cargo.toml',
          text: setString(text, 'package', 'version', version),
          summary: `Cargo.toml: ${current} → ${version}`,
        },
      ];
      if (existsSync(join(cwd, 'Cargo.lock'))) {
        const lock = await readFile(join(cwd, 'Cargo.lock'), 'utf8');
        const next = setLockedVersion(lock, name, current, version);
        if (next !== lock) changes.push({ file: 'Cargo.lock', text: next, summary: 'Cargo.lock' });
      }
      return changes;
    },
    publish: (_version, dirty) => [{ file: 'cargo', args: ['publish', ...(dirty ? ['--allow-dirty'] : [])] }],
    check: { file: 'cargo', args: ['--version'] },
  };
}
