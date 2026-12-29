import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { releaseWorkspaces } from '../../src/commands/release-workspaces.ts';
import { release } from '../../src/commands/release.ts';
import { createExecutor, type Executor } from '../../src/system/exec.ts';
import { createLogger } from '../../src/system/logger.ts';

const lines: string[] = [];
const logger = createLogger({ color: false, write: (l) => void lines.push(l) });

let dir = '';
const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
const commit = (msg: string) => git('commit', '--allow-empty', '-m', msg);

const goCalls: string[] = [];
/** Real git; `go` calls are recorded (and may be made to fail). */
const makeExecutor =
  (failGo = false) =>
  (cwd: string): Executor => {
    const real = createExecutor({ cwd, dryRun: false, logger });
    return {
      ...real,
      write(file, args) {
        if (file === 'go') {
          goCalls.push(`${cwd.split(/[\\/]/).pop()}: go ${args.join(' ')}`);
          return failGo ? Promise.reject(new Error('proxy unreachable\nmore')) : Promise.resolve('');
        }
        return real.write(file, args);
      },
    };
  };
const base = { git: { push: false } };

async function pushRemote(): Promise<string> {
  const remote = await mkdtemp(join(tmpdir(), 'shipeasy-go-remote-'));
  execFileSync('git', ['init', '-q', '--bare', '-b', 'main'], { cwd: remote });
  git('remote', 'add', 'origin', remote);
  return remote;
}

beforeEach(async () => {
  lines.length = 0;
  goCalls.length = 0;
  dir = await mkdtemp(join(tmpdir(), 'shipeasy-go-'));
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'tag.gpgsign', 'false');
  await writeFile(join(dir, 'go.mod'), 'module github.com/me/app\n\ngo 1.22\n');
  git('add', '.');
  commit('chore: init');
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('release (Go module)', () => {
  it('takes the version from the last tag and releases by tagging', async () => {
    git('tag', 'v1.2.0');
    commit('feat: new thing');
    const result = await release({ cwd: dir, logger, executor: makeExecutor()(dir), config: base });
    assert.equal(result.previousVersion, '1.2.0');
    assert.equal(result.version, '1.3.0');
    assert.equal(result.tagName, 'v1.3.0');
    assert.equal(git('tag', '--list', 'v1.3.0'), 'v1.3.0');
    assert.match(await readFile(join(dir, 'CHANGELOG.md'), 'utf8'), /## 1\.3\.0/);
    assert.equal(await readFile(join(dir, 'go.mod'), 'utf8'), 'module github.com/me/app\n\ngo 1.22\n');
    assert.equal(git('status', '--porcelain'), '');
    assert.deepEqual(goCalls, []); // nothing is pushed, so nothing to warm
  });

  it('starts at v0.1.0 when there is no tag yet', async () => {
    commit('feat: first');
    const result = await release({ cwd: dir, logger, executor: makeExecutor()(dir), config: base });
    assert.equal(result.previousVersion, '0.0.0');
    assert.equal(result.version, '0.1.0');
  });

  it('puts /v2 in the module path for a major bump and warns about imports', async () => {
    git('tag', 'v1.9.0');
    commit('feat!: break everything');
    const result = await release({ cwd: dir, logger, executor: makeExecutor()(dir), config: base });
    assert.equal(result.version, '2.0.0');
    assert.match(await readFile(join(dir, 'go.mod'), 'utf8'), /^module github\.com\/me\/app\/v2$/m);
    assert.ok(lines.some((l) => l.includes('update the import paths')));
    assert.equal(git('status', '--porcelain'), '');
  });

  it('rewrites the imports for a new major, except those of nested modules', async () => {
    const source = (path: string) =>
      `package main\n\nimport "${path}/a"\nimport (\n\t"fmt"\n\tx "${path}/b"\n\t"github.com/me/app/api/c"\n\t"github.com/me/apple"\n)\n\nvar s = "github.com/me/app/b"\n`;
    await mkdir(join(dir, 'api'));
    await writeFile(join(dir, 'api', 'go.mod'), 'module github.com/me/app/api\n');
    await writeFile(join(dir, 'main.go'), source('github.com/me/app'));
    git('add', '.');
    git('tag', 'v1.0.0');
    commit('feat!: break everything');
    await release({ cwd: dir, logger, executor: makeExecutor()(dir), config: base });
    assert.equal(await readFile(join(dir, 'main.go'), 'utf8'), source('github.com/me/app/v2'));
    assert.equal(git('status', '--porcelain'), '');
  });

  it('pushes the tag and warms the Go proxy; a proxy failure only warns', async () => {
    const remote = await pushRemote();
    try {
      git('tag', 'v1.0.0');
      commit('fix: bug');
      const ok = await release({ cwd: dir, logger, executor: makeExecutor()(dir) });
      assert.equal(ok.published, true);
      assert.equal(
        execFileSync('git', ['tag', '--list', 'v1.0.1'], { cwd: remote, encoding: 'utf8' }).trim(),
        'v1.0.1',
      );
      assert.deepEqual(goCalls, [`${dir.split(/[\\/]/).pop()}: go list -m github.com/me/app@v1.0.1`]);

      commit('fix: again');
      const warn = await release({ cwd: dir, logger, executor: makeExecutor(true)(dir) });
      assert.equal(warn.version, '1.0.2');
      assert.ok(lines.some((l) => l.includes('Could not warm the Go proxy: proxy unreachable')));
    } finally {
      await rm(remote, { recursive: true, force: true });
    }
  });

  it('can skip the proxy warm-up and never runs npm', async () => {
    const remote = await pushRemote();
    try {
      commit('fix: bug');
      await release({
        cwd: dir,
        logger,
        executor: makeExecutor()(dir),
        config: { go: { warmProxy: false } },
      });
      assert.deepEqual(goCalls, []);
    } finally {
      await rm(remote, { recursive: true, force: true });
    }
  });

  it('needs git.tag', async () => {
    await assert.rejects(release({ cwd: dir, logger, config: { git: { tag: false } } }), /enable git\.tag/);
  });

  it('dry run changes nothing', async () => {
    git('tag', 'v1.0.0');
    commit('feat!: x');
    const result = await release({ cwd: dir, logger, dryRun: true });
    assert.equal(result.version, '2.0.0');
    assert.equal(git('tag', '--list', 'v2.0.0'), '');
    assert.match(await readFile(join(dir, 'go.mod'), 'utf8'), /module github\.com\/me\/app\n/);
  });
});

describe('releaseWorkspaces (go.work)', () => {
  beforeEach(async () => {
    await mkdir(join(dir, 'api'));
    await mkdir(join(dir, 'libs/core'), { recursive: true });
    await writeFile(join(dir, 'api/go.mod'), 'module github.com/me/app/api\n');
    await writeFile(join(dir, 'libs/core/go.mod'), 'module github.com/me/app/libs/core\n');
    await writeFile(join(dir, 'go.work'), 'go 1.22\n\nuse (\n\t.\n\t./api\n\t./libs/core\n)\n');
    git('add', '.');
    commit('chore: workspace');
    git('tag', 'v1.0.0');
    git('tag', 'api/v0.3.0');
    git('tag', 'libs/core/v2.0.0');
  });

  it('releases each module with its own directory-prefixed tag', async () => {
    await writeFile(join(dir, 'api/handler.go'), 'package api\n');
    git('add', '.');
    commit('feat(api): handler');
    const results = await releaseWorkspaces({
      cwd: dir,
      logger,
      createExecutor: makeExecutor(),
      config: base,
    });
    assert.deepEqual(
      results.map((r) => `${r.name}@${r.version}`),
      ['github.com/me/app/api@0.4.0'],
    );
    assert.equal(results[0]?.tagName, 'api/v0.4.0');
    assert.equal(git('tag', '--list', 'api/v0.4.0'), 'api/v0.4.0');
    assert.match(await readFile(join(dir, 'api/CHANGELOG.md'), 'utf8'), /## 0\.4\.0/);
    assert.equal(git('status', '--porcelain'), '');
  });

  it('versions the root module by plain vX.Y.Z', async () => {
    await writeFile(join(dir, 'main.go'), 'package main\n');
    git('add', '.');
    commit('fix: root');
    const results = await releaseWorkspaces({
      cwd: dir,
      logger,
      createExecutor: makeExecutor(),
      config: base,
    });
    assert.ok(results.some((r) => r.tagName === 'v1.0.1'));
  });
});
