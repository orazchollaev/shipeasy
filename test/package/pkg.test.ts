import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { parsePackage, setLockVersion, setVersion } from '../../src/package/pkg.ts';
import { resolveVersion } from '../../src/core/version.ts';
import { parseCommits } from '../../src/core/conventional.ts';

describe('pkg', () => {
  it('validates package.json', () => {
    assert.throws(() => parsePackage('{'), /not valid JSON/);
    assert.throws(() => parsePackage('{"version":"1.0.0"}'), /"name"/);
    assert.throws(() => parsePackage('{"name":"a","version":"x"}'), /semver/);
    assert.equal(parsePackage('{"name":"a","version":"1.0.0","private":true}').private, true);
  });

  it('keeps indentation and line endings when bumping', () => {
    assert.equal(
      setVersion('{\n    "name": "a",\n    "version": "1.0.0"\n}\n', '1.1.0'),
      '{\n    "name": "a",\n    "version": "1.1.0"\n}\n',
    );
    assert.equal(
      setVersion('{\r\n\t"name": "a",\r\n\t"version": "1.0.0"\r\n}', '2.0.0'),
      '{\r\n\t"name": "a",\r\n\t"version": "2.0.0"\r\n}',
    );
  });

  it('updates both version fields of a lockfile', () => {
    const lock =
      JSON.stringify(
        { name: 'a', version: '1.0.0', packages: { '': { name: 'a', version: '1.0.0' } } },
        null,
        2,
      ) + '\n';
    const out = JSON.parse(setLockVersion(lock, '1.1.0'));
    assert.equal(out.version, '1.1.0');
    assert.equal(out.packages[''].version, '1.1.0');
  });
});

describe('resolveVersion', () => {
  const commits = (...s: string[]) =>
    parseCommits(s.map((subject, i) => ({ hash: `h${i}`, subject, body: '' })));
  const base = { current: '0.1.0', preid: 'beta' };

  it('uses release types and explicit versions', () => {
    assert.equal(resolveVersion({ ...base, increment: 'minor', commits: [] }).version, '0.2.0');
    assert.equal(resolveVersion({ ...base, increment: 'v1.0.0', commits: [] }).version, '1.0.0');
    assert.throws(() => resolveVersion({ ...base, increment: '0.1.0', commits: [] }), /greater than/);
    assert.throws(() => resolveVersion({ ...base, increment: 'huge', commits: [] }), /neither a semver/);
  });

  it('derives the bump from commits when auto', () => {
    assert.equal(
      resolveVersion({ ...base, increment: undefined, commits: commits('feat: x') }).version,
      '0.2.0',
    );
    assert.equal(resolveVersion({ ...base, increment: 'auto', commits: commits('fix: x') }).version, '0.1.1');
    assert.throws(() => resolveVersion({ ...base, increment: undefined, commits: [] }), /Nothing to release/);
  });

  it('continues a prerelease line when auto', () => {
    assert.equal(
      resolveVersion({
        current: '1.0.0-beta.0',
        preid: 'beta',
        increment: undefined,
        commits: commits('fix: x'),
      }).version,
      '1.0.0-beta.1',
    );
  });
});
