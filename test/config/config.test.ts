import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { DEFAULT_CONFIG, loadConfig, parseConfig, resolveConfig } from '../../src/config/config.ts';
import { render } from '../../src/core/template.ts';

describe('config', () => {
  it('returns defaults without layers and never mutates them', () => {
    const cfg = resolveConfig();
    assert.deepEqual(cfg, DEFAULT_CONFIG);
    cfg.hooks.beforeBump.push('x');
    assert.deepEqual(DEFAULT_CONFIG.hooks.beforeBump, []);
  });

  it('merges layers deeply; later layers win; arrays are replaced', () => {
    const cfg = resolveConfig(
      { git: { push: false }, hooks: { afterBump: ['a', 'b'] } },
      { git: { tag: false }, hooks: { afterBump: ['c'] } },
    );
    assert.equal(cfg.git.push, false);
    assert.equal(cfg.git.tag, false);
    assert.equal(cfg.git.commit, true);
    assert.deepEqual(cfg.hooks.afterBump, ['c']);
  });

  it('validates input strictly', () => {
    assert.throws(() => parseConfig({ git: { push: 'yes' } }, 'test'), /"git.push" must be a boolean/);
    assert.throws(() => parseConfig({ nope: 1 }, 'test'), /unknown option "nope"/);
    assert.throws(() => parseConfig({ npm: { access: 'secret' } }, 'test'), /"npm.access" must be one of/);
    assert.throws(() => parseConfig([], 'test'), /must be an object/);
    assert.deepEqual(parseConfig({ npm: { access: 'public', tag: false } }, 'test'), {
      npm: { access: 'public', tag: false },
    });
  });

  it('validates the changelog and packageManager options', () => {
    assert.throws(() => parseConfig({ packageManager: 'deno' }, 't'), /"packageManager" must be one of/);
    assert.throws(
      () => parseConfig({ changelog: { sections: [{ type: 'feat' }] } }, 't'),
      /"changelog.sections"/,
    );
    assert.throws(() => parseConfig({ changelog: { sections: 'feat' } }, 't'), /"changelog.sections"/);
    assert.deepEqual(
      parseConfig(
        {
          packageManager: 'pnpm',
          changelog: { sections: [{ type: 'feat', title: 'New' }], otherTitle: false },
        },
        't',
      ),
      {
        packageManager: 'pnpm',
        changelog: { sections: [{ type: 'feat', title: 'New' }], otherTitle: false },
      },
    );
  });

  it('styles the changelog titles; explicit titles win', () => {
    const emoji = resolveConfig({ changelog: { style: 'emoji', otherTitle: false } }).changelog;
    assert.deepEqual(emoji.sections[0], { type: 'feat', title: '✨ Features' });
    assert.equal(emoji.breakingTitle, '💥 BREAKING CHANGES');
    assert.equal(emoji.otherTitle, false);

    const badges = resolveConfig(
      { changelog: { style: 'emoji' } },
      { changelog: { style: 'badges' } },
    ).changelog;
    assert.equal(
      badges.sections[1]?.title,
      '![Bug Fixes](https://img.shields.io/badge/Bug_Fixes-bc4c00?style=for-the-badge)',
    );
    assert.equal(badges.sections.length, DEFAULT_CONFIG.changelog.sections.length);

    const sections = [{ type: 'feat', title: 'New' }];
    assert.deepEqual(
      resolveConfig({ changelog: { style: 'badges', sections } }).changelog.sections,
      sections,
    );
    assert.deepEqual(resolveConfig({ changelog: { style: 'plain' } }), DEFAULT_CONFIG);
    assert.throws(
      () => parseConfig({ changelog: { style: 'neon' } }, 't'),
      /"changelog.style" must be one of/,
    );
  });

  it('validates github options', () => {
    assert.throws(() => parseConfig({ github: { notes: 1 } }, 't'), /"github.notes"/);
    assert.deepEqual(parseConfig({ github: { notes: '${changelog}', repo: 'a/b' } }, 't'), {
      github: { notes: '${changelog}', repo: 'a/b' },
    });
  });

  it('loads .shipeasy.json, then package.json "shipeasy", else {}', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'shipeasy-cfg-'));
    try {
      assert.deepEqual(await loadConfig(dir), {});
      await writeFile(join(dir, 'package.json'), JSON.stringify({ shipeasy: { preid: 'rc' } }));
      assert.deepEqual(await loadConfig(dir), { preid: 'rc' });
      await writeFile(join(dir, '.shipeasy.json'), JSON.stringify({ preid: 'alpha' }));
      assert.deepEqual(await loadConfig(dir), { preid: 'alpha' });
      await assert.rejects(loadConfig(dir, 'missing.json'), /not found/);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});

describe('render', () => {
  it('substitutes known placeholders only', () => {
    assert.equal(render('v${version} ${nope}', { version: '1.0.0' }), 'v1.0.0 ${nope}');
  });
});
