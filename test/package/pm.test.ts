import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { detectPackageManager, publishCommand } from '../../src/package/pm.ts';

describe('package manager', () => {
  it('detects from config, packageManager field, lockfile, else npm', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'shipeasy-pm-'));
    try {
      const plain = '{"name":"a","version":"1.0.0"}';
      assert.equal(detectPackageManager(dir, 'auto', plain), 'npm');
      assert.equal(detectPackageManager(dir, 'pnpm', plain), 'pnpm');
      assert.equal(detectPackageManager(dir, 'auto', '{"packageManager":"pnpm@9.1.0"}'), 'pnpm');
      assert.equal(detectPackageManager(dir, 'auto', '{"packageManager":"npm@10.0.0"}'), 'npm');
      await writeFile(join(dir, 'pnpm-lock.yaml'), '');
      assert.equal(detectPackageManager(dir, 'auto', plain), 'pnpm');
      assert.equal(detectPackageManager(dir, 'npm', plain), 'npm');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });

  it('builds publish commands', () => {
    assert.deepEqual(publishCommand('npm', { tag: undefined, access: false }), {
      file: 'npm',
      args: ['publish'],
    });
    assert.deepEqual(publishCommand('pnpm', { tag: 'beta', access: 'public' }), {
      file: 'pnpm',
      args: ['publish', '--no-git-checks', '--tag', 'beta', '--access', 'public'],
    });
  });
});
