import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { run } from '../../src/cli/cli.ts';
import { releaseWorkspaces } from '../../src/commands/release-workspaces.ts';
import { createExecutor, type Executor } from '../../src/system/exec.ts';
import { createLogger } from '../../src/system/logger.ts';
import { findWorkspaceDirs, sortByDependencies, workspacePatterns } from '../../src/package/workspaces.ts';

const lines: string[] = [];
const logger = createLogger({ color: false, write: (l) => void lines.push(l) });

let dir = '';
const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
const json = async (path: string) => JSON.parse(await readFile(join(dir, path), 'utf8'));
const writePkg = (path: string, data: object) =>
  mkdir(join(dir, path), { recursive: true }).then(() =>
    writeFile(join(dir, path, 'package.json'), JSON.stringify(data, null, 2) + '\n'),
  );
const touch = async (path: string, text = 'x') => {
  await writeFile(join(dir, path), text + Math.random());
  git('add', '.');
};
const commit = (msg: string) => git('commit', '-m', msg);

const npmCalls: string[] = [];
const makeExecutor = (cwd: string): Executor => {
  const real = createExecutor({ cwd, dryRun: false, logger });
  return {
    ...real,
    write(file, args) {
      if (file === 'npm' || file === 'pnpm') {
        npmCalls.push(`${cwd.split(/[\\/]/).pop()}: ${file} ${args.join(' ')}`);
        return Promise.resolve('');
      }
      return real.write(file, args);
    },
  };
};
const base = { git: { push: false } };

beforeEach(async () => {
  lines.length = 0;
  npmCalls.length = 0;
  dir = await mkdtemp(join(tmpdir(), 'shipeasy-ws-'));
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'tag.gpgsign', 'false');
  await writeFile(
    join(dir, 'package.json'),
    JSON.stringify({ name: 'root', private: true, workspaces: ['packages/*'] }) + '\n',
  );
  await writePkg('packages/core', { name: '@me/core', version: '1.0.0' });
  await writePkg('packages/cli', {
    name: '@me/cli',
    version: '0.5.0',
    dependencies: { '@me/core': '^1.0.0' },
  });
  await writePkg('packages/utils', { name: '@me/utils', version: '2.0.1' });
  await writePkg('packages/docs', { name: 'docs', version: '0.0.1', private: true });
  git('add', '.');
  commit('chore: init');
  for (const [n, v] of [
    ['@me/core', '1.0.0'],
    ['@me/cli', '0.5.0'],
    ['@me/utils', '2.0.1'],
  ] as const)
    git('tag', `${n}@${v}`);
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('workspace discovery', () => {
  it('reads package.json workspaces and pnpm-workspace.yaml', async () => {
    assert.deepEqual(await workspacePatterns(dir), ['packages/*']);
    await writeFile(
      join(dir, 'pnpm-workspace.yaml'),
      "packages:\n  - 'apps/*'\n  - \"libs/**\"\n  - '!libs/skip'\nother: 1\n",
    );
    assert.deepEqual(await workspacePatterns(dir), ['apps/*', 'libs/**', '!libs/skip']);
  });

  it('expands *, ** and negations', async () => {
    await writePkg('libs/a/deep', { name: 'deep', version: '1.0.0' });
    await writePkg('libs/skip', { name: 'skip', version: '1.0.0' });
    const found = await findWorkspaceDirs(dir, ['packages/*', 'libs/**', '!libs/skip']);
    const rel = found.map((d) => d.slice(dir.length + 1).replace(/\\/g, '/'));
    assert.deepEqual(rel, [
      'libs/a/deep',
      'packages/cli',
      'packages/core',
      'packages/docs',
      'packages/utils',
    ]);
  });

  it('sorts dependencies first and rejects cycles', () => {
    const pkgs = [
      { name: 'a', dependencies: ['b'] },
      { name: 'b', dependencies: [] },
    ];
    assert.deepEqual(
      sortByDependencies(pkgs).map((p) => p.name),
      ['b', 'a'],
    );
    assert.throws(
      () =>
        sortByDependencies([
          { name: 'a', dependencies: ['b'] },
          { name: 'b', dependencies: ['a'] },
        ]),
      /cycle/,
    );
  });
});

describe('releaseWorkspaces', () => {
  it('releases only the changed package, with its own tag and changelog', async () => {
    await touch('packages/utils/a.txt');
    commit('fix(utils): trim input');
    const results = await releaseWorkspaces({
      cwd: dir,
      logger,
      createExecutor: makeExecutor,
      config: { ...base },
    });

    assert.deepEqual(
      results.map((r) => `${r.name}@${r.version}`),
      ['@me/utils@2.0.2'],
    );
    assert.equal((await json('packages/utils/package.json')).version, '2.0.2');
    assert.equal((await json('packages/core/package.json')).version, '1.0.0');
    assert.match(await readFile(join(dir, 'packages/utils/CHANGELOG.md'), 'utf8'), /## 2\.0\.2/);
    assert.equal(git('tag', '--list', '@me/utils@2.0.2'), '@me/utils@2.0.2');
    assert.equal(git('log', '-1', '--format=%s'), 'chore(release): @me/utils@2.0.2');
    assert.equal(git('status', '--porcelain'), '');
    assert.deepEqual(npmCalls, ['utils: npm publish']);
  });

  it('gives each package its own bump and releases dependents with updated ranges', async () => {
    await touch('packages/core/a.txt');
    commit('feat(core)!: new api');
    const results = await releaseWorkspaces({
      cwd: dir,
      logger,
      createExecutor: makeExecutor,
      config: { ...base },
    });

    // core first (major), then cli follows with a patch and the new range
    assert.deepEqual(
      results.map((r) => `${r.name}@${r.version}`),
      ['@me/core@2.0.0', '@me/cli@0.5.1'],
    );
    assert.equal((await json('packages/cli/package.json')).dependencies['@me/core'], '^2.0.0');
    assert.equal((await json('packages/utils/package.json')).version, '2.0.1');
    assert.deepEqual(npmCalls, ['core: npm publish', 'cli: npm publish']);
    assert.equal(git('status', '--porcelain'), '');
  });

  it('asks about every breaking package before it releases the first one', async () => {
    await touch('packages/core/a.txt');
    await touch('packages/cli/a.txt');
    commit('feat!: new api');
    const events: string[] = [];
    const results = await releaseWorkspaces({
      cwd: dir,
      logger,
      createExecutor: makeExecutor,
      config: { ...base },
      chooseBump: async ({ name, current, recommended }) => {
        events.push(`${name}@${current} ${recommended}`);
        return name === '@me/cli' ? 'major' : 'minor';
      },
      confirm: async () => (events.push('confirm'), true),
    });
    assert.equal(events.at(-1), 'confirm');
    assert.deepEqual(events.sort(), ['@me/cli@0.5.0 minor', '@me/core@1.0.0 major', 'confirm']);
    assert.deepEqual(
      results.map((r) => `${r.name}@${r.version}`),
      ['@me/core@1.1.0', '@me/cli@1.0.0'],
    );
  });

  it('ignores commits that only touch other packages or private ones', async () => {
    await touch('packages/docs/a.txt');
    commit('feat(docs): new page');
    await assert.rejects(
      releaseWorkspaces({ cwd: dir, logger, createExecutor: makeExecutor, config: { ...base } }),
      /Nothing to release/,
    );
  });

  it('--filter limits the packages; an explicit type bumps all of them', async () => {
    const some = await releaseWorkspaces({
      cwd: dir,
      logger,
      createExecutor: makeExecutor,
      increment: 'minor',
      filter: ['@me/utils'],
      config: { ...base },
    });
    assert.deepEqual(
      some.map((r) => r.version),
      ['2.1.0'],
    );

    await assert.rejects(
      releaseWorkspaces({ cwd: dir, logger, filter: ['nope'] }),
      /Unknown workspace package: nope/,
    );
    await assert.rejects(releaseWorkspaces({ cwd: dir, logger, increment: 'huge' }), /release type/);
  });

  it('sets an exact version; dependents still get a patch', async () => {
    const results = await releaseWorkspaces({
      cwd: dir,
      logger,
      createExecutor: makeExecutor,
      increment: '3.0.0',
      filter: ['@me/core'],
      config: { ...base },
    });
    assert.deepEqual(
      results.map((r) => `${r.name}@${r.version}`),
      ['@me/core@3.0.0', '@me/cli@0.5.1'],
    );
    assert.equal((await json('packages/cli/package.json')).dependencies['@me/core'], '^3.0.0');

    await assert.rejects(
      releaseWorkspaces({ cwd: dir, logger, createExecutor: makeExecutor, increment: '2.5.0' }),
      /must be greater than @me\/core@3\.0\.0/,
    );
    assert.equal(git('tag', '--list', '*@2.5.0'), '');
  });

  it('names the package in the GitHub release title, unless the config has a title', async () => {
    git('remote', 'add', 'origin', 'https://github.com/me/repo.git');
    const plan = async (github: object) => {
      lines.length = 0;
      await releaseWorkspaces({
        cwd: dir,
        logger,
        dryRun: true,
        increment: 'minor',
        filter: ['@me/utils'],
        config: { github: { release: true, ...github } },
        env: { GITHUB_TOKEN: 'x' },
      });
      return lines.join('\n');
    };
    assert.match(await plan({}), /GitHub release v2\.1\.0@me\/utils /);
    assert.match(await plan({ releaseName: '${name} ${version}' }), /GitHub release @me\/utils 2\.1\.0 /);
  });

  it('dry run changes nothing', async () => {
    await touch('packages/core/a.txt');
    commit('fix(core): bug');
    const results = await releaseWorkspaces({ cwd: dir, logger, dryRun: true, config: { ...base } });
    assert.deepEqual(
      results.map((r) => r.version),
      ['1.0.1', '0.5.1'],
    );
    assert.equal((await json('packages/core/package.json')).version, '1.0.0');
    assert.equal(git('tag', '--list', '@me/core@1.0.1'), '');
  });

  it('asks once and aborts when declined', async () => {
    await touch('packages/core/a.txt');
    commit('fix(core): bug');
    let asked = 0;
    await assert.rejects(
      releaseWorkspaces({
        cwd: dir,
        logger,
        createExecutor: makeExecutor,
        confirm: async () => (asked++, false),
      }),
      /aborted/,
    );
    assert.equal(asked, 1);
    assert.equal(git('tag', '--list', '@me/core@1.0.1'), '');
  });

  it('works through the CLI with --workspaces', async () => {
    await touch('packages/utils/a.txt');
    commit('feat(utils): more');
    assert.equal(
      await run(['--workspaces', '--dry-run', '--no-git', '--no-npm', '--filter', '@me/utils'], {
        logger,
        cwd: dir,
      }),
      0,
    );
    assert.ok(lines.some((l) => l.includes('Workspace release plan')));
    assert.equal(await run(['--filter', 'x'], { logger, cwd: dir }), 1);
  });
});
