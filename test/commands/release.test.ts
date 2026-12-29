import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { parseBumpAnswer, run } from '../../src/cli/cli.ts';
import { createExecutor, type Executor } from '../../src/system/exec.ts';
import { createLogger } from '../../src/system/logger.ts';
import { release } from '../../src/commands/release.ts';
import { undo } from '../../src/commands/undo.ts';

const lines: string[] = [];
const logger = createLogger({ color: false, write: (l) => void lines.push(l) });

let dir = '';
const git = (...args: string[]) => execFileSync('git', args, { cwd: dir, encoding: 'utf8' }).trim();
const commit = (msg: string) => git('commit', '--allow-empty', '-m', msg);

/** Real git, but npm calls are recorded instead of executed. */
function recordingExecutor(dryRun = false) {
  const npmCalls: string[][] = [];
  const real = createExecutor({ cwd: dir, dryRun, logger });
  const executor: Executor = {
    ...real,
    write(file, args) {
      if (file === 'npm' || file === 'pnpm') {
        npmCalls.push([file, ...args]);
        return Promise.resolve('');
      }
      return real.write(file, args);
    },
  };
  return { executor, npmCalls };
}

beforeEach(async () => {
  lines.length = 0;
  dir = await mkdtemp(join(tmpdir(), 'shipeasy-rel-'));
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
  commit('feat(core): add widgets');
  commit('fix: handle nulls');
});

afterEach(async () => {
  await rm(dir, { recursive: true, force: true });
});

describe('release (real git repo)', () => {
  it('bumps, writes the changelog, commits, tags and publishes', async () => {
    const { executor, npmCalls } = recordingExecutor();
    const result = await release({
      cwd: dir,
      logger,
      executor,
      config: { git: { push: false }, npm: { access: 'public' } },
      now: () => new Date('2026-03-04T00:00:00Z'),
    });

    assert.equal(result.version, '1.1.0'); // feat → minor
    assert.equal(result.tagName, 'v1.1.0');
    assert.equal(JSON.parse(await readFile(join(dir, 'package.json'), 'utf8')).version, '1.1.0');

    const changelog = await readFile(join(dir, 'CHANGELOG.md'), 'utf8');
    assert.match(changelog, /^# Changelog\n\n## 1\.1\.0 \(2026-03-04\)/);
    assert.match(changelog, /\*\*core:\*\* add widgets/);
    assert.match(changelog, /handle nulls/);

    assert.equal(git('log', '-1', '--format=%s'), 'chore(release): v1.1.0');
    assert.equal(git('tag', '--list', 'v1.1.0'), 'v1.1.0');
    assert.equal(git('status', '--porcelain'), '');
    assert.deepEqual(npmCalls, [['npm', 'publish', '--access', 'public']]);
  });

  it('updates the changelog on every release, newest first, using the configured format', async () => {
    const config = {
      git: { push: false },
      npm: { publish: false },
      changelog: { header: '# Releases', heading: '## v${version}', showHash: false },
    };
    await release({ cwd: dir, logger, config });
    commit('fix: second round');
    await release({ cwd: dir, logger, config });
    const text = await readFile(join(dir, 'CHANGELOG.md'), 'utf8');
    assert.match(text, /^# Releases\n\n## v1\.1\.1\n\n### Bug Fixes\n\n- second round\n\n## v1\.1\.0/);
    assert.equal((text.match(/^# Releases/gm) ?? []).length, 1);
    assert.equal(git('tag', '--list', 'v1.1.1'), 'v1.1.1');
  });

  it('leaves the changelog alone when disabled', async () => {
    await release({
      cwd: dir,
      logger,
      config: { git: { push: false }, npm: { publish: false }, changelog: { enabled: false } },
    });
    assert.equal(git('ls-files', 'CHANGELOG.md'), '');
  });

  it('publishes with pnpm when the project uses it', async () => {
    await writeFile(join(dir, 'pnpm-lock.yaml'), 'lockfileVersion: 9\n');
    git('add', '.');
    commit('chore: add pnpm');
    const { executor, npmCalls } = recordingExecutor();
    await release({
      cwd: dir,
      logger,
      executor,
      config: { git: { push: false }, npm: { access: 'public' } },
    });
    assert.deepEqual(npmCalls, [['pnpm', 'publish', '--no-git-checks', '--access', 'public']]);
  });

  it('honours packageManager from config over detection', async () => {
    const { executor, npmCalls } = recordingExecutor();
    await release({ cwd: dir, logger, executor, config: { packageManager: 'pnpm', git: { push: false } } });
    assert.equal(npmCalls[0]?.[0], 'pnpm');
  });

  it('pushes commit and tag, setting the upstream on the first push', async () => {
    const remoteDir = await mkdtemp(join(tmpdir(), 'shipeasy-remote-'));
    try {
      execFileSync('git', ['init', '-q', '--bare', '-b', 'main'], { cwd: remoteDir });
      git('remote', 'add', 'origin', remoteDir);
      const result = await release({ cwd: dir, logger, config: { npm: { publish: false } } });
      assert.equal(result.pushed, true);
      const remote = (...a: string[]) => execFileSync('git', a, { cwd: remoteDir, encoding: 'utf8' }).trim();
      assert.equal(remote('tag', '--list', 'v1.1.0'), 'v1.1.0');
      assert.equal(remote('log', '-1', '--format=%s', 'main'), 'chore(release): v1.1.0');
      // second release: upstream already set
      commit('fix: again');
      assert.equal((await release({ cwd: dir, logger, config: { npm: { publish: false } } })).pushed, true);
      assert.equal(remote('tag', '--list', 'v1.1.1'), 'v1.1.1');
    } finally {
      await rm(remoteDir, { recursive: true, force: true });
    }
  });

  describe('GitHub release', () => {
    const calls: { url: string; body: Record<string, unknown> }[] = [];
    const fakeFetch = (async (url: string, init: RequestInit) => {
      calls.push({ url, body: JSON.parse(String(init.body)) });
      return new Response(JSON.stringify({ html_url: 'https://github.com/me/demo/releases/tag/x' }), {
        status: 201,
      });
    }) as unknown as typeof fetch;
    const base = {
      git: { push: false },
      npm: { publish: false },
      github: { release: true, repo: 'me/demo' },
    };
    beforeEach(() => void (calls.length = 0));

    it('creates a release whose notes are the changelog section', async () => {
      const result = await release({
        cwd: dir,
        logger,
        config: base,
        env: { GITHUB_TOKEN: 't' },
        fetch: fakeFetch,
      });
      assert.equal(result.githubRelease, 'https://github.com/me/demo/releases/tag/x');
      assert.equal(calls.length, 1);
      assert.equal(calls[0]?.url, 'https://api.github.com/repos/me/demo/releases');
      assert.equal(calls[0]?.body['tag_name'], 'v1.1.0');
      assert.equal(calls[0]?.body['prerelease'], false);
      const notes = String(calls[0]?.body['body']);
      assert.match(notes, /### Features/);
      assert.doesNotMatch(notes, /^## 1\.1\.0/);
    });

    it('marks prereleases and works with the changelog file disabled', async () => {
      await release({
        cwd: dir,
        logger,
        increment: 'prerelease',
        env: { GH_TOKEN: 't' },
        fetch: fakeFetch,
        config: { ...base, changelog: { enabled: false } },
      });
      assert.equal(calls[0]?.body['prerelease'], true);
      assert.equal(git('ls-files', 'CHANGELOG.md'), '');
    });

    it('opens the prefilled "new release" page in the browser when there is no token', async () => {
      const opened: string[] = [];
      const result = await release({
        cwd: dir,
        logger,
        config: base,
        env: {},
        fetch: fakeFetch,
        openUrl: (url) => {
          opened.push(url);
          return Promise.resolve(true);
        },
      });
      assert.equal(calls.length, 0); // no API call
      assert.equal(result.githubReleaseVia, 'browser');
      assert.equal(opened.length, 1);
      const url = new URL(opened[0]!);
      assert.equal(url.origin + url.pathname, 'https://github.com/me/demo/releases/new');
      assert.equal(url.searchParams.get('tag'), 'v1.1.0');
      assert.equal(url.searchParams.get('title'), 'v1.1.0');
      assert.match(url.searchParams.get('body') ?? '', /### Features/);
      assert.equal(git('tag', '--list', 'v1.1.0'), 'v1.1.0'); // the release itself still happened
    });

    it('renders the release notes from their own template', async () => {
      await release({
        cwd: dir,
        logger,
        env: { GITHUB_TOKEN: 't' },
        fetch: fakeFetch,
        config: {
          ...base,
          github: {
            ...base.github,
            releaseName: '${name} ${version}',
            notes: '## What is new in ${version}\n\n${changelog}\n\nFull diff: ${compareUrl}',
          },
        },
      });
      assert.equal(calls[0]?.body['name'], 'demo 1.1.0');
      const notes = String(calls[0]?.body['body']);
      assert.match(notes, /^## What is new in 1\.1\.0\n\n### Features/);
      assert.match(notes, /Full diff: https:\/\/github\.com\/me\/demo\/compare\/v1\.0\.0\.\.\.v1\.1\.0$/);
    });

    it('does not open a browser in a dry run', async () => {
      const opened: string[] = [];
      await release({
        cwd: dir,
        logger,
        dryRun: true,
        config: base,
        env: {},
        openUrl: (u) => {
          opened.push(u);
          return Promise.resolve(true);
        },
      });
      assert.equal(opened.length, 0);
      assert.ok(lines.some((l) => l.includes('open in browser')));
    });

    it('fails when the repository cannot be determined', async () => {
      await assert.rejects(
        release({
          cwd: dir,
          logger,
          config: { ...base, github: { release: true } },
          env: { GITHUB_TOKEN: 't' },
        }),
        /could not determine the GitHub repository/,
      );
    });

    it('does not call the API in a dry run', async () => {
      await release({
        cwd: dir,
        logger,
        dryRun: true,
        config: base,
        env: { GITHUB_TOKEN: 't' },
        fetch: fakeFetch,
      });
      assert.equal(calls.length, 0);
      assert.ok(lines.some((l) => l.includes('create GitHub release')));
    });
  });

  it('dry-run changes nothing', async () => {
    const before = git('rev-parse', 'HEAD');
    const { executor, npmCalls } = recordingExecutor(true);
    const result = await release({ cwd: dir, logger, executor, dryRun: true, increment: 'major' });

    assert.equal(result.version, '2.0.0');
    assert.equal(JSON.parse(await readFile(join(dir, 'package.json'), 'utf8')).version, '1.0.0');
    assert.equal(git('rev-parse', 'HEAD'), before);
    assert.equal(git('tag', '--list', 'v2.0.0'), '');
    assert.deepEqual(npmCalls, [['npm', 'publish']]); // recorded by the test double, never executed
    assert.ok(lines.some((l) => l.includes('[dry-run]')));
  });

  it('refuses a dirty working directory', async () => {
    await writeFile(join(dir, 'dirty.txt'), 'x');
    await assert.rejects(release({ cwd: dir, logger, config: { npm: { publish: false } } }), /not clean/);
  });

  it('refuses when nothing changed since the last tag', async () => {
    git('tag', '-d', 'v1.0.0');
    commit('chore: nothing');
    git('tag', 'v1.0.0');
    await assert.rejects(
      release({ cwd: dir, logger, config: { npm: { publish: false } } }),
      /Nothing to release/,
    );
  });

  it('refuses an existing tag', async () => {
    git('tag', 'v1.0.1');
    await assert.rejects(
      release({ cwd: dir, logger, increment: 'patch', config: { npm: { publish: false } } }),
      /already exists/,
    );
  });

  it('enforces requireBranch', async () => {
    await assert.rejects(
      release({ cwd: dir, logger, config: { git: { requireBranch: 'release' }, npm: { publish: false } } }),
      /must be made from "release"/,
    );
  });

  it('publishes prereleases under their preid dist-tag and runs hooks', async () => {
    const { executor, npmCalls } = recordingExecutor();
    const marker = join(dir, 'hook.txt');
    const result = await release({
      cwd: dir,
      logger,
      executor,
      increment: 'prerelease',
      config: {
        git: { push: false, commit: false, tag: false, requireCleanDir: false },
        changelog: { enabled: false },
        hooks: { beforeBump: [`node -e "require('fs').writeFileSync('hook.txt','v\${version}')"`] },
      },
    });
    assert.equal(result.version, '1.0.1-beta.0');
    assert.deepEqual(npmCalls, [['npm', 'publish', '--tag', 'beta']]);
    assert.equal(await readFile(marker, 'utf8'), 'v1.0.1-beta.0');
  });

  it('asks major or minor for a breaking change, but not with --yes or in a dry run', async () => {
    commit('feat(api)!: drop v1');
    const asked: string[] = [];
    const io = {
      logger,
      cwd: dir,
      confirm: () => Promise.resolve(true),
      chooseBump: (c: { name: string; commits: readonly { description: string }[] }) => {
        asked.push(`${c.name}: ${c.commits.map((x) => x.description).join()}`);
        return Promise.resolve('minor' as const);
      },
    };
    assert.equal(await run(['--dry-run', '--no-npm'], io), 0);
    assert.deepEqual(asked, []);
    assert.equal(await run(['--no-npm'], io), 0);
    assert.deepEqual(asked, ['demo: drop v1']);
    assert.equal(git('tag', '--list', 'v1.1.0'), 'v1.1.0');

    commit('feat!: again');
    assert.equal(await run(['--yes', '--no-npm'], io), 0);
    assert.equal(asked.length, 1);
    assert.equal(git('tag', '--list', 'v2.0.0'), 'v2.0.0');
  });

  it('reads the answer to "major or minor?"', () => {
    assert.equal(parseBumpAnswer('', 'minor'), 'minor');
    assert.equal(parseBumpAnswer(' 1 ', 'major'), 'minor');
    assert.equal(parseBumpAnswer('Major', 'minor'), 'major');
    assert.equal(parseBumpAnswer('y', 'minor'), undefined);
  });

  it('aborts when the confirmation is declined', async () => {
    await assert.rejects(
      release({
        cwd: dir,
        logger,
        confirm: () => Promise.resolve(false),
        config: { npm: { publish: false } },
      }),
      /aborted/,
    );
    assert.equal(git('tag', '--list', 'v1.1.0'), '');
  });
});

describe('cli', () => {
  it('prints help and version', async () => {
    assert.equal(await run(['--help'], { logger }), 0);
    assert.equal(await run(['--version'], { logger }), 0);
    assert.ok(lines.some((l) => l.includes('Usage')));
    assert.ok(lines.some((l) => /^\d+\.\d+\.\d+/.test(l)));
  });

  it('maps flags and returns exit codes', async () => {
    assert.equal(await run(['--dry-run', '--no-npm', '--no-push'], { logger, cwd: dir }), 0);
    assert.equal(await run(['bogus', '--dry-run'], { logger, cwd: dir }), 1);
    assert.equal(await run(['a', 'b'], { logger, cwd: dir }), 1);
    assert.equal(await run(['--unknown-flag'], { logger, cwd: dir }), 1);
    assert.equal(
      await run(['--yes', '--no-npm', '--no-push', '--no-changelog', 'patch'], { logger, cwd: dir }),
      0,
    );
    assert.equal(git('tag', '--list', 'v1.0.1'), 'v1.0.1');
  });
});

describe('release (Capacitor app)', () => {
  const gradle = 'android/app/build.gradle';
  const pbx = 'ios/App/App.xcodeproj/project.pbxproj';

  beforeEach(async () => {
    await mkdir(join(dir, 'android/app'), { recursive: true });
    await mkdir(join(dir, 'ios/App/App.xcodeproj'), { recursive: true });
    await writeFile(join(dir, gradle), 'defaultConfig {\n    versionCode 5\n    versionName "1.0.0"\n}\n');
    await writeFile(join(dir, pbx), 'CURRENT_PROJECT_VERSION = 5;\nMARKETING_VERSION = 1.0.0;\n');
    git('add', '.');
    commit('chore: add native projects');
  });

  const config = { git: { push: false }, npm: { publish: false } };

  it('bumps the Android and iOS version and build number in the release commit', async () => {
    await release({ cwd: dir, logger, config });
    assert.equal(
      await readFile(join(dir, gradle), 'utf8'),
      'defaultConfig {\n    versionCode 6\n    versionName "1.1.0"\n}\n',
    );
    assert.equal(
      await readFile(join(dir, pbx), 'utf8'),
      'CURRENT_PROJECT_VERSION = 6;\nMARKETING_VERSION = 1.1.0;\n',
    );
    assert.equal(git('status', '--porcelain'), '');
    assert.match(git('show', '--stat', '--format=', 'HEAD'), /android\/app\/build\.gradle/);
  });

  it('can derive the version code from the version, and skip a platform', async () => {
    await release({
      cwd: dir,
      logger,
      config: { ...config, mobile: { versionCode: 'semver', ios: false } },
    });
    assert.match(await readFile(join(dir, gradle), 'utf8'), /versionCode 1001000/);
    assert.match(await readFile(join(dir, pbx), 'utf8'), /MARKETING_VERSION = 1\.0\.0;/);
  });

  it('shows the change in the plan and writes nothing in a dry run', async () => {
    await release({ cwd: dir, logger, dryRun: true, config });
    assert.ok(lines.some((l) => l.includes('versionCode 5 → 6, versionName 1.0.0 → 1.1.0')));
    assert.match(await readFile(join(dir, gradle), 'utf8'), /versionCode 5/);
  });

  it('is rolled back by undo', async () => {
    await release({ cwd: dir, logger, config });
    await undo({ cwd: dir, logger });
    assert.match(await readFile(join(dir, gradle), 'utf8'), /versionCode 5/);
  });
});
