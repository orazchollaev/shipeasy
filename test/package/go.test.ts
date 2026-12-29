import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { detectEcosystem } from '../../src/package/project.ts';
import { parseGoWork, parseModulePath, setModuleMajor, versionFromTag } from '../../src/package/go.ts';

describe('go helpers', () => {
  it('reads the module path', () => {
    assert.equal(parseModulePath('module github.com/me/app\n\ngo 1.22\n'), 'github.com/me/app');
    assert.equal(parseModulePath('// c\nmodule "example.com/x/v2"\n'), 'example.com/x/v2');
    assert.equal(parseModulePath('go 1.22\n'), undefined);
  });

  it('extracts the version from a tag using the tag template', () => {
    assert.equal(versionFromTag('v1.2.3', 'v${version}', 'm'), '1.2.3');
    assert.equal(versionFromTag('api/v1.2.3-beta.0', 'api/v${version}', 'm'), '1.2.3-beta.0');
    assert.equal(versionFromTag('m@2.0.0', '${name}@${version}', 'm'), '2.0.0');
    assert.equal(versionFromTag('v1.x', 'v${version}', 'm'), undefined);
    assert.equal(versionFromTag('other/v1.0.0', 'v${version}', 'm'), undefined);
  });

  it('only changes the module path for major 2+', () => {
    const mod = 'module github.com/me/app\n\ngo 1.22\n';
    assert.equal(setModuleMajor(mod, '1.4.0'), undefined);
    const v2 = setModuleMajor(mod, '2.0.0');
    assert.deepEqual(v2, {
      text: 'module github.com/me/app/v2\n\ngo 1.22\n',
      from: 'github.com/me/app',
      to: 'github.com/me/app/v2',
    });
    assert.equal(setModuleMajor(v2?.text ?? '', '2.1.0'), undefined);
    assert.equal(setModuleMajor(v2?.text ?? '', '3.0.0')?.to, 'github.com/me/app/v3');
    assert.equal(setModuleMajor('module a.com/x/v2\n', '1.0.0')?.to, 'a.com/x');
  });

  it('parses go.work use directives', () => {
    const text = 'go 1.22\n\nuse ./api\nuse (\n\t./libs/core // shared\n\t"./tools"\n\t.\n)\n';
    assert.deepEqual(parseGoWork(text), ['api', 'libs/core', 'tools', '.']);
  });

  it('detects the ecosystem', async () => {
    const dir = await mkdtemp(join(tmpdir(), 'shipeasy-eco-'));
    try {
      assert.equal(detectEcosystem(dir, 'auto'), 'npm');
      await writeFile(join(dir, 'go.mod'), 'module x\n');
      assert.equal(detectEcosystem(dir, 'auto'), 'go');
      await writeFile(join(dir, 'package.json'), '{"private":true}'); // tooling only: no name/version
      assert.equal(detectEcosystem(dir, 'auto'), 'go');
      await writeFile(join(dir, 'package.json'), '{"name":"a","version":"1.0.0"}');
      assert.equal(detectEcosystem(dir, 'auto'), 'npm');
      assert.equal(detectEcosystem(dir, 'go'), 'go');
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
