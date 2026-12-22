import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { run } from '../../src/cli/cli.ts';
import { SCHEMA_URL, parseConfig } from '../../src/config/config.ts';
import { buildInitConfig, init } from '../../src/commands/init.ts';
import { createLogger } from '../../src/system/logger.ts';

const logger = createLogger({ color: false, write: () => {} });

describe('buildInitConfig', () => {
  const facts = {
    name: 'demo',
    scripts: {},
    packageManager: 'npm' as const,
    remote: undefined,
    branch: undefined,
  };

  it('stays empty for a bare project', () => {
    assert.deepEqual(buildInitConfig(facts), {});
  });

  it('derives hooks from scripts using the detected package manager', () => {
    const cfg = buildInitConfig({
      ...facts,
      packageManager: 'pnpm',
      scripts: { typecheck: 'tsc', test: 'vitest', build: 'tsup' },
    });
    assert.deepEqual(cfg.hooks, {
      beforeBump: ['pnpm run typecheck', 'pnpm test'],
      afterBump: ['pnpm run build'],
    });
  });

  it('ignores the placeholder npm test script', () => {
    const cfg = buildInitConfig({ ...facts, scripts: { test: 'echo "Error: no test specified" && exit 1' } });
    assert.equal(cfg.hooks, undefined);
  });

  it('enables GitHub releases for github remotes, access for scoped packages, branch guard for main', () => {
    const cfg = buildInitConfig({
      ...facts,
      name: '@me/demo',
      remote: 'git@github.com:me/demo.git',
      branch: 'main',
    });
    assert.deepEqual(cfg, {
      git: { requireBranch: 'main' },
      npm: { access: 'public' },
      github: { release: true },
    });
    assert.equal(buildInitConfig({ ...facts, remote: 'https://gitlab.com/me/demo.git' }).github, undefined);
    assert.equal(buildInitConfig({ ...facts, branch: 'feature/x' }).git, undefined);
  });
});

describe('init', () => {
  let dir = '';
  beforeEach(async () => {
    dir = await mkdtemp(join(tmpdir(), 'shipeasy-init-'));
    await writeFile(
      join(dir, 'package.json'),
      JSON.stringify({ name: '@me/demo', version: '1.0.0', scripts: { test: 'node --test', build: 'tsc' } }),
    );
    execFileSync('git', ['init', '-q', '-b', 'main'], { cwd: dir });
    execFileSync('git', ['remote', 'add', 'origin', 'https://github.com/me/demo.git'], { cwd: dir });
  });
  afterEach(() => rm(dir, { recursive: true, force: true }));

  it('writes a valid .shipeasy.json from the project setup', async () => {
    await init({ cwd: dir, logger });
    const written: unknown = JSON.parse(await readFile(join(dir, '.shipeasy.json'), 'utf8'));
    assert.deepEqual(parseConfig(written, 'test'), {
      $schema: SCHEMA_URL,
      git: { requireBranch: 'main' },
      npm: { access: 'public' },
      github: { release: true },
      hooks: { beforeBump: ['npm test'], afterBump: ['npm run build'] },
    });
  });

  it('refuses to overwrite unless forced', async () => {
    await writeFile(join(dir, '.shipeasy.json'), '{"preid":"rc"}');
    await assert.rejects(init({ cwd: dir, logger }), /already exists/);
    assert.equal(await readFile(join(dir, '.shipeasy.json'), 'utf8'), '{"preid":"rc"}');
    await init({ cwd: dir, logger, force: true });
    assert.notEqual(await readFile(join(dir, '.shipeasy.json'), 'utf8'), '{"preid":"rc"}');
  });

  it('is available as `shipeasy init`', async () => {
    assert.equal(await run(['init'], { logger, cwd: dir }), 0);
    assert.equal(await run(['init'], { logger, cwd: dir }), 1); // exists
    assert.equal(await run(['init', '--force'], { logger, cwd: dir }), 0);
    assert.equal(await run(['init', 'extra'], { logger, cwd: dir }), 1);
  });

  it('fails clearly without a package.json', async () => {
    await rm(join(dir, 'package.json'));
    await assert.rejects(init({ cwd: dir, logger }), /No package.json/);
  });
});
