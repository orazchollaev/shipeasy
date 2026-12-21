import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { insertSection, renderSection } from '../../src/core/changelog.ts';
import { DEFAULT_CONFIG, resolveConfig } from '../../src/config/config.ts';
import { parseCommit, parseCommits, recommendBump } from '../../src/core/conventional.ts';

const raw = (subject: string, body = '', hash = 'abcdef1234567') => ({ hash, subject, body });

describe('parseCommit', () => {
  it('parses type, scope and description', () => {
    assert.deepEqual(parseCommit(raw('feat(cli): add --yes')), {
      hash: 'abcdef1234567',
      type: 'feat',
      scope: 'cli',
      description: 'add --yes',
      breaking: false,
    });
  });

  it('detects breaking changes via "!" and via footer', () => {
    assert.equal(parseCommit(raw('refactor!: drop node 18')).breaking, true);
    assert.equal(parseCommit(raw('fix: x', 'BREAKING CHANGE: api removed')).breaking, true);
  });

  it('keeps non-conventional subjects', () => {
    const c = parseCommit(raw('Fix the thing'));
    assert.equal(c.type, null);
    assert.equal(c.description, 'Fix the thing');
  });
});

describe('recommendBump', () => {
  const bump = (...subjects: string[]) => recommendBump(parseCommits(subjects.map((s) => raw(s))));
  it('maps commits to bumps', () => {
    assert.equal(bump(), undefined);
    assert.equal(bump('fix: a', 'chore: b'), 'patch');
    assert.equal(bump('fix: a', 'feat: b'), 'minor');
    assert.equal(bump('feat: a', 'fix!: b'), 'major');
    assert.equal(bump('random message'), 'patch');
  });
});

describe('changelog', () => {
  const commits = parseCommits([
    raw('feat(api): add thing', '', 'aaaaaaa1'),
    raw('fix: crash on start', '', 'bbbbbbb2'),
    raw('chore: bump deps', '', 'ccccccc3'),
    raw('feat!: new config format', '', 'ddddddd4'),
    raw('Merge branch main', '', 'eeeeeee5'),
    raw('tweak stuff', '', 'fffffff6'),
  ]);

  const ctx = {
    version: '1.0.0',
    date: '2026-01-02',
    tagName: 'v1.0.0',
    previousVersion: '0.9.0',
    previousTag: 'v0.9.0',
  };

  it('is fully configurable', () => {
    const cfg = resolveConfig({
      changelog: {
        heading: '## [${version}](https://x/compare/${previousTag}...${tagName}) - ${date}',
        sections: [
          { type: 'fix', title: 'Fixed' },
          { type: 'chore', title: 'Maintenance' },
        ],
        breakingTitle: 'Breaking',
        otherTitle: false,
        commitUrl: 'https://x/commit/${hash}',
      },
    }).changelog;
    const out = renderSection(ctx, commits, cfg);
    assert.match(out, /^## \[1\.0\.0\]\(https:\/\/x\/compare\/v0\.9\.0\.\.\.v1\.0\.0\) - 2026-01-02/);
    assert.match(out, /### Breaking/);
    assert.match(out, /### Fixed\n\n- crash on start \(\[bbbbbbb\]\(https:\/\/x\/commit\/bbbbbbb2\)\)/);
    assert.match(out, /### Maintenance\n\n- bump deps/);
    assert.doesNotMatch(out, /Features|Other Changes|tweak stuff/);
  });

  it('can hide hashes', () => {
    const out = renderSection(ctx, commits, { ...DEFAULT_CONFIG.changelog, showHash: false });
    assert.match(out, /- crash on start\n/);
  });

  it('renders grouped sections and hides housekeeping', () => {
    const out = renderSection(ctx, commits, DEFAULT_CONFIG.changelog);
    assert.match(out, /^## 1\.0\.0 \(2026-01-02\)/);
    assert.match(out, /### BREAKING CHANGES\n\n- new config format \(ddddddd\)/);
    assert.match(out, /### Features\n\n- \*\*api:\*\* add thing \(aaaaaaa\)/);
    assert.match(out, /### Bug Fixes\n\n- crash on start \(bbbbbbb\)/);
    assert.match(out, /### Other Changes\n\n- tweak stuff/);
    assert.doesNotMatch(out, /bump deps|Merge branch/);
  });

  it('creates a changelog when none exists', () => {
    assert.equal(insertSection(undefined, '## 1.0.0'), '# Changelog\n\n## 1.0.0\n');
    assert.equal(insertSection(undefined, '## 1.0.0', '# Releases'), '# Releases\n\n## 1.0.0\n');
  });

  it('inserts new sections right below the heading', () => {
    const existing = '# Changelog\n\n## 0.1.0 (x)\n\n- old\n';
    assert.equal(
      insertSection(existing, '## 0.2.0 (y)'),
      '# Changelog\n\n## 0.2.0 (y)\n\n## 0.1.0 (x)\n\n- old\n',
    );
  });

  it('adds a heading to headerless files', () => {
    assert.equal(insertSection('old stuff\n', '## 1.0.0'), '# Changelog\n\n## 1.0.0\n\nold stuff\n');
  });
});
