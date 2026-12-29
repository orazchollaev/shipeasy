import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { init } from '../../src/commands/init.ts';
import { releaseWorkspaces } from '../../src/commands/release-workspaces.ts';
import { release } from '../../src/commands/release.ts';
import { undo } from '../../src/commands/undo.ts';
import { createExecutor, type Executor } from '../../src/system/exec.ts';
import { createLogger } from '../../src/system/logger.ts';

const lines: string[] = [];
const logger = createLogger({ color: false, write: (l) => void lines.push(l) });
let dir = '';
let calls: string[] = [];
let failing = '';
const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
const read = (file: string) => readFile(join(dir, file), 'utf8');

/** Real git; every other tool is recorded, and fails when its command line starts with `failing`. */
const executor = (): Executor => {
  const real = createExecutor({ cwd: dir, dryRun: false, logger });
  const fake = (file: string, args: readonly string[]): Promise<string> => {
    const line = [file, ...args].join(' ');
    calls.push(line);
    return failing && line.startsWith(failing)
      ? Promise.reject(new Error(`${line} failed`))
      : Promise.resolve('');
  };
  return {
    ...real,
    read: (file, args) => (file === 'git' ? real.read(file, args) : fake(file, args)),
    write: (file, args) => (file === 'git' ? real.write(file, args) : fake(file, args)),
  };
};
const start = async (files: Record<string, string>, message: string): Promise<void> => {
  for (const [file, text] of Object.entries(files)) await writeFile(join(dir, file), text);
  git('add', '.');
  git('commit', '-m', message);
};

beforeEach(async () => {
  calls = [];
  failing = '';
  lines.length = 0;
  dir = await mkdtemp(join(tmpdir(), 'shipeasy-lang-'));
  git('init', '-q', '-b', 'main');
  git('config', 'user.email', 'test@example.com');
  git('config', 'user.name', 'Test');
  git('config', 'commit.gpgsign', 'false');
  git('config', 'tag.gpgsign', 'false');
  git('config', 'core.autocrlf', 'false');
});
afterEach(() => rm(dir, { recursive: true, force: true }));

const CARGO = '[package]\nname = "app"\nversion = "1.0.0"\n';
const LOCK = '[[package]]\nname = "app"\nversion = "1.0.0"\n';

describe('release (Rust, Python, Java)', () => {
  it('releases a crate; a git-ignored lockfile stays out of the commit', async () => {
    await start({ 'Cargo.toml': CARGO, '.gitignore': 'Cargo.lock\n' }, 'feat: first');
    await writeFile(join(dir, 'Cargo.lock'), LOCK);
    const result = await release({ cwd: dir, logger, executor: executor() });
    assert.equal(result.version, '1.1.0');
    assert.equal(result.published, true);
    assert.match(await read('Cargo.toml'), /version = "1\.1\.0"/);
    assert.deepEqual(calls, ['cargo --version', 'cargo publish']);
    assert.equal(git('status', '--porcelain'), '');
    assert.equal(git('tag'), 'v1.1.0');
  });

  it('resumes after a failed publish without bumping again, then undoes with a note', async () => {
    await start({ 'Cargo.toml': CARGO, 'Cargo.lock': LOCK }, 'fix: bug');
    failing = 'cargo publish';
    await assert.rejects(release({ cwd: dir, logger, executor: executor() }), /cargo publish failed/);
    failing = '';
    const result = await release({ cwd: dir, logger, executor: executor(), resume: true });
    assert.equal(result.version, '1.0.1');
    assert.match(await read('Cargo.lock'), /version = "1\.0\.1"/);
    const undone = await undo({ cwd: dir, logger, executor: executor() });
    assert.match(undone.notes.join(), /cargo yank app@1\.0\.1/);
    assert.equal(await read('Cargo.toml'), CARGO);
  });

  it('stops before any change when the publishing tool is missing', async () => {
    await start({ 'Cargo.toml': CARGO }, 'fix: bug');
    failing = 'cargo --version';
    await assert.rejects(release({ cwd: dir, logger, executor: executor() }), /Cannot publish/);
    assert.equal(await read('Cargo.toml'), CARGO);
    const result = await release({
      cwd: dir,
      logger,
      executor: executor(),
      config: { rust: { publish: false } },
    });
    assert.equal(result.published, false);
  });

  it('writes Python prereleases in PEP 440 form and tags them in semver', async () => {
    await start({ 'pyproject.toml': '[project]\nname = "a"\nversion = "1.0.0"\n', 'uv.lock': '' }, 'feat: x');
    const run = (increment?: string) =>
      release({ cwd: dir, logger, executor: executor(), ...(increment && { increment }) });
    assert.equal((await run('preminor')).tagName, 'v1.1.0-beta.0');
    assert.match(await read('pyproject.toml'), /version = "1\.1\.0b0"/);
    assert.deepEqual(calls.slice(-2), ['uv build', 'uv publish dist/*-1.1.0b0[-.]*']);
    git('commit', '--allow-empty', '-m', 'fix: y');
    assert.equal((await run()).version, '1.1.0-beta.1');
  });

  it('releases a Maven SNAPSHOT as its final version and publishes only when asked', async () => {
    const pom = (v: string) => `<project><artifactId>app</artifactId><version>${v}</version></project>\n`;
    await start({ 'pom.xml': pom('1.2.1-SNAPSHOT') }, 'fix: bug');
    const first = await release({ cwd: dir, logger, executor: executor() });
    assert.equal(first.version, '1.2.1');
    assert.equal(first.published, false);
    assert.deepEqual(calls, []);
    await start({ 'pom.xml': pom('1.2.2-SNAPSHOT') }, 'feat: more');
    const second = await release({
      cwd: dir,
      logger,
      executor: executor(),
      config: { java: { publish: true } },
    });
    assert.equal(second.version, '1.3.0');
    assert.deepEqual(calls, ['mvn --version', 'mvn --batch-mode deploy']);
  });

  it('refuses --workspaces; init works without a package.json', async () => {
    await start({ 'Cargo.toml': CARGO }, 'feat: x');
    await assert.rejects(releaseWorkspaces({ cwd: dir, logger }), /not with rust projects/);
    assert.deepEqual((await init({ cwd: dir, logger })).hooks, { beforeBump: ['cargo test'] });
  });
});
