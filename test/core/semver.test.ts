import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { compare, gt, increment, isReleaseType, isValid, parse } from '../../src/core/semver.ts';

describe('semver.parse', () => {
  it('parses plain and prerelease versions', () => {
    assert.deepEqual(parse('1.2.3'), { major: 1, minor: 2, patch: 3, prerelease: [] });
    assert.deepEqual(parse('v1.2.3-beta.4+build.5'), {
      major: 1,
      minor: 2,
      patch: 3,
      prerelease: ['beta', 4],
    });
  });

  it('rejects invalid input', () => {
    for (const bad of ['1.2', '01.2.3', 'x', '1.2.3-', '']) assert.equal(isValid(bad), false, bad);
  });
});

describe('semver.compare', () => {
  it('orders versions by precedence', () => {
    const ordered = [
      '1.0.0-alpha',
      '1.0.0-alpha.1',
      '1.0.0-alpha.beta',
      '1.0.0-beta',
      '1.0.0-beta.2',
      '1.0.0-beta.11',
      '1.0.0-rc.1',
      '1.0.0',
      '1.0.1',
      '1.1.0',
      '2.0.0',
    ];
    for (let i = 0; i < ordered.length - 1; i++) {
      assert.equal(compare(ordered[i]!, ordered[i + 1]!), -1, `${ordered[i]} < ${ordered[i + 1]}`);
      assert.equal(compare(ordered[i + 1]!, ordered[i]!), 1);
    }
    assert.equal(compare('1.2.3', '1.2.3'), 0);
    assert.ok(gt('0.2.0', '0.1.9'));
  });
});

describe('semver.increment', () => {
  const cases: [string, Parameters<typeof increment>[1], string | undefined, string][] = [
    ['0.1.0', 'patch', undefined, '0.1.1'],
    ['0.1.0', 'minor', undefined, '0.2.0'],
    ['0.1.0', 'major', undefined, '1.0.0'],
    ['1.2.3-beta.1', 'patch', undefined, '1.2.3'],
    ['1.2.0-beta.1', 'minor', undefined, '1.2.0'],
    ['1.0.0-beta.1', 'major', undefined, '1.0.0'],
    ['1.2.3', 'premajor', 'beta', '2.0.0-beta.0'],
    ['1.2.3', 'preminor', 'rc', '1.3.0-rc.0'],
    ['1.2.3', 'prepatch', undefined, '1.2.4-0'],
    ['1.2.3', 'prerelease', 'beta', '1.2.4-beta.0'],
    ['1.2.4-beta.0', 'prerelease', 'beta', '1.2.4-beta.1'],
    ['1.2.4-beta.1', 'prerelease', 'rc', '1.2.4-rc.0'],
    ['1.2.4-beta', 'prerelease', undefined, '1.2.4-beta.0'],
  ];
  for (const [from, type, preid, to] of cases) {
    it(`${from} + ${type}${preid ? `(${preid})` : ''} = ${to}`, () => {
      assert.equal(increment(from, type, preid), to);
    });
  }

  it('rejects invalid versions and prerelease ids', () => {
    assert.throws(() => increment('nope', 'patch'), /Invalid semver/);
    assert.throws(() => increment('1.0.0', 'prepatch', 'bad id'), /Invalid prerelease/);
  });

  it('recognises release types', () => {
    assert.ok(isReleaseType('prerelease'));
    assert.ok(!isReleaseType('auto'));
  });
});
