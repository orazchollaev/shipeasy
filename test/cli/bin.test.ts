import assert from 'node:assert/strict';
import { execFileSync, spawn } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';

const bin = fileURLToPath(new URL('../../src/cli/bin.ts', import.meta.url));

let dir = '';
const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'shipeasy-bin-'));
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'tag.gpgsign', 'false');
  await writeFile(join(dir, 'package.json'), '{ "name": "demo", "version": "1.0.0" }\n');
  git('add', '.');
  git('commit', '-m', 'feat: add widgets');
});

afterEach(() => rm(dir, { recursive: true, force: true, maxRetries: 5 }));

describe('closed output pipe', () => {
  it('finishes the release when the reader goes away (shipeasy | head)', async () => {
    const child = spawn(process.execPath, [bin, '--yes', '--no-npm'], { cwd: dir });
    let stderr = '';
    child.stderr.on('data', (chunk) => (stderr += String(chunk)));
    // Like `head`: read the first output, then close the pipe while the release is still running.
    child.stdout.once('data', () => child.stdout.destroy());
    const code = await new Promise((resolve) => child.on('close', resolve));

    assert.equal(code, 0, stderr);
    assert.equal(git('tag'), 'v1.1.0');
    assert.equal(git('log', '-1', '--format=%s'), 'chore(release): v1.1.0');
    assert.equal(git('status', '--porcelain'), '');
    assert.match(await readFile(join(dir, 'CHANGELOG.md'), 'utf8'), /add widgets/);
  });
});
