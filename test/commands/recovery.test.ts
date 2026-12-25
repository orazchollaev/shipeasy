import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import { chmod, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { run } from '../../src/cli/cli.ts';
import { release } from '../../src/commands/release.ts';
import { undo } from '../../src/commands/undo.ts';
import { createExecutor, type Executor } from '../../src/system/exec.ts';
import { createLogger } from '../../src/system/logger.ts';

const lines: string[] = [];
const logger = createLogger({ color: false, write: (l) => void lines.push(l) });

let dir = '';
const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
const commit = (msg: string) => git('commit', '--allow-empty', '-m', msg);
const journalFile = () => join(dir, '.git', 'shipeasy', 'root.json');
const readJournal = async () => JSON.parse(await readFile(journalFile(), 'utf8'));

/** Real git; npm calls are recorded, and publishing can be made to fail. */
function makeExecutor(options: { failPublish?: boolean } = {}) {
  const npmCalls: string[][] = [];
  const real = createExecutor({ cwd: dir, dryRun: false, logger });
  const executor: Executor = {
    ...real,
    write(file, args) {
      if (file === 'npm' || file === 'pnpm') {
        npmCalls.push([file, ...args]);
        if (options.failPublish && args[0] === 'publish')
          return Promise.reject(new Error('publish failed (OTP)'));
        return Promise.resolve('');
      }
      return real.write(file, args);
    },
  };
  return { executor, npmCalls };
}

const local = { git: { push: false }, npm: { publish: false } };

beforeEach(async () => {
  lines.length = 0;
  dir = await mkdtemp(join(tmpdir(), 'shipeasy-rec-'));
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'tag.gpgsign', 'false');
  await writeFile(
    join(dir, 'package.json'),
    JSON.stringify({ name: 'demo', version: '1.0.0' }, null, 2) + '\n',
  );
  git('add', '.');
  commit('chore: init');
  git('tag', 'v1.0.0');
  commit('feat: add widgets');
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('resume', () => {
  it('continues an interrupted release from the step it stopped at', async () => {
    const config = { git: { push: false } };
    const first = makeExecutor({ failPublish: true });
    await assert.rejects(release({ cwd: dir, logger, executor: first.executor, config }), /publish failed/);
    assert.ok(lines.some((l) => l.includes('--resume')));

    const journal = await readJournal();
    assert.deepEqual(journal.done, ['bump', 'afterBump', 'commit', 'tag', 'push']);
    assert.equal(journal.completed, false);
    assert.equal(git('tag', '--list', 'v1.1.0'), 'v1.1.0');

    // a fresh release is refused until this one is resumed or undone
    await assert.rejects(
      release({ cwd: dir, logger, executor: makeExecutor().executor, config }),
      /did not finish/,
    );

    const second = makeExecutor();
    const result = await release({ cwd: dir, logger, executor: second.executor, config, resume: true });
    assert.equal(result.version, '1.1.0');
    assert.deepEqual(second.npmCalls, [['npm', 'publish']]);
    assert.equal(git('tag', '--list', 'v1.1.*'), 'v1.1.0'); // not released twice
    assert.equal(git('log', '--format=%s', '--grep=chore(release)').split('\n').length, 1);
    assert.equal((await readJournal()).completed, true);
    assert.equal(JSON.parse(await readFile(join(dir, 'package.json'), 'utf8')).version, '1.1.0');
  });

  it('refuses when there is nothing to resume', async () => {
    await assert.rejects(release({ cwd: dir, logger, resume: true, config: local }), /Nothing to resume/);
    await release({ cwd: dir, logger, executor: makeExecutor().executor, config: local });
    await assert.rejects(release({ cwd: dir, logger, resume: true, config: local }), /Nothing to resume/);
  });

  it('a failing beforeBump hook leaves nothing to resume', async () => {
    const config = { ...local, hooks: { beforeBump: ['node -e process.exit(1)'] } };
    await assert.rejects(release({ cwd: dir, logger, config }), /Hook failed/);
    assert.equal(existsSync(journalFile()), false);
    await release({ cwd: dir, logger, executor: makeExecutor().executor, config: local }); // free to retry
  });
});

describe('resume after the bump step was cut short', () => {
  const gradle = 'android/app/build.gradle';

  // A read-only file fails the write for a normal user (not for root, which ignores permissions).
  it(
    'writes the whole changelog and the native versions, once',
    { skip: process.getuid?.() === 0 },
    async () => {
      await mkdir(join(dir, 'android/app'), { recursive: true });
      await writeFile(join(dir, gradle), 'defaultConfig {\n    versionCode 68\n    versionName "1.0.0"\n}\n');
      git('add', '.');
      commit('fix: tweak');
      await chmod(join(dir, gradle), 0o444);

      const config = { git: { push: false }, npm: { publish: false } };
      await assert.rejects(release({ cwd: dir, logger, executor: makeExecutor().executor, config }));
      assert.equal(existsSync(join(dir, 'CHANGELOG.md')), false); // stopped before the changelog

      await chmod(join(dir, gradle), 0o644);
      await release({ cwd: dir, logger, executor: makeExecutor().executor, config, resume: true });

      assert.equal(
        await readFile(join(dir, gradle), 'utf8'),
        'defaultConfig {\n    versionCode 69\n    versionName "1.1.0"\n}\n',
      );
      const changelog = await readFile(join(dir, 'CHANGELOG.md'), 'utf8');
      assert.match(changelog, /add widgets/);
      assert.match(changelog, /tweak/);
      assert.equal((changelog.match(/## 1\.1\.0/g) ?? []).length, 1);
      assert.equal(git('status', '--porcelain'), '');
    },
  );
});

describe('undo', () => {
  it('puts the files back after an interruption before the commit', async () => {
    const config = { ...local, hooks: { afterBump: ['node -e process.exit(1)'] } };
    await assert.rejects(release({ cwd: dir, logger, config }), /Hook failed/);
    assert.notEqual(git('status', '--porcelain'), '');

    const result = await undo({ cwd: dir, logger });
    assert.equal(result.version, '1.1.0');
    assert.equal(git('status', '--porcelain'), '');
    assert.equal(existsSync(join(dir, 'CHANGELOG.md')), false);
    assert.equal(JSON.parse(await readFile(join(dir, 'package.json'), 'utf8')).version, '1.0.0');
    assert.equal(existsSync(journalFile()), false);
  });

  it('rolls back a finished local release: tag, commit and files', async () => {
    const before = git('rev-parse', 'HEAD');
    await release({ cwd: dir, logger, executor: makeExecutor().executor, config: local });
    assert.equal(git('tag', '--list', 'v1.1.0'), 'v1.1.0');

    await undo({ cwd: dir, logger });
    assert.equal(git('rev-parse', 'HEAD'), before);
    assert.equal(git('tag', '--list', 'v1.1.0'), '');
    assert.equal(git('status', '--porcelain'), '');
    assert.equal(existsSync(join(dir, 'CHANGELOG.md')), false);
    await assert.rejects(undo({ cwd: dir, logger }), /Nothing to undo/);
    // the same release can be made again
    assert.equal(
      (await release({ cwd: dir, logger, executor: makeExecutor().executor, config: local })).version,
      '1.1.0',
    );
  });

  it('after a push: deletes the remote tag and reverts the commit instead of rewriting history', async () => {
    const remote = await mkdtemp(join(tmpdir(), 'shipeasy-rec-remote-'));
    try {
      execFileSync('git', ['init', '-q', '--bare', '-b', 'main'], { cwd: remote });
      git('remote', 'add', 'origin', remote);
      const onRemote = (...a: string[]) => execFileSync('git', a, { cwd: remote, encoding: 'utf8' }).trim();

      await release({
        cwd: dir,
        logger,
        executor: makeExecutor().executor,
        config: { npm: { publish: false } },
      });
      assert.equal(onRemote('tag', '--list', 'v1.1.0'), 'v1.1.0');

      await undo({ cwd: dir, logger });
      assert.equal(onRemote('tag', '--list', 'v1.1.0'), '');
      assert.equal(git('tag', '--list', 'v1.1.0'), '');
      assert.match(onRemote('log', '-1', '--format=%s', 'main'), /^Revert "chore\(release\): v1\.1\.0"/);
      assert.equal(JSON.parse(await readFile(join(dir, 'package.json'), 'utf8')).version, '1.0.0');
      assert.equal(git('status', '--porcelain'), '');
    } finally {
      await rm(remote, { recursive: true, force: true });
    }
  });

  it('can deprecate a version that is already on npm; otherwise it explains why not', async () => {
    const config = { git: { push: false } };
    const a = makeExecutor();
    await release({ cwd: dir, logger, executor: a.executor, config });
    const plain = await undo({ cwd: dir, logger, executor: makeExecutor().executor });
    assert.ok(plain.notes.some((n) => n.includes('already on npm')));

    const b = makeExecutor();
    commit('fix: another');
    await release({ cwd: dir, logger, executor: b.executor, config });
    const c = makeExecutor();
    await undo({ cwd: dir, logger, executor: c.executor, deprecate: true });
    assert.equal(c.npmCalls.length, 1);
    assert.deepEqual(c.npmCalls[0]?.slice(0, 3), ['npm', 'deprecate', 'demo@1.1.0']);
  });

  it('refuses when other commits were made after the release', async () => {
    await release({ cwd: dir, logger, executor: makeExecutor().executor, config: local });
    commit('fix: later work');
    await assert.rejects(undo({ cwd: dir, logger }), /HEAD is not the release commit/);
  });

  it('asks before undoing, and a dry run changes nothing', async () => {
    await release({ cwd: dir, logger, executor: makeExecutor().executor, config: local });
    await assert.rejects(undo({ cwd: dir, logger, confirm: async () => false }), /aborted/);
    assert.equal(git('tag', '--list', 'v1.1.0'), 'v1.1.0');
    await undo({ cwd: dir, logger, dryRun: true });
    assert.equal(git('tag', '--list', 'v1.1.0'), 'v1.1.0');
    assert.equal(existsSync(journalFile()), true);
  });

  it('works from the CLI', async () => {
    await release({ cwd: dir, logger, executor: makeExecutor().executor, config: local });
    assert.equal(await run(['undo', '--yes'], { logger, cwd: dir }), 0);
    assert.equal(git('tag', '--list', 'v1.1.0'), '');
    assert.equal(await run(['undo', '--yes'], { logger, cwd: dir }), 1);
    assert.equal(await run(['--resume'], { logger, cwd: dir }), 1);
  });
});
