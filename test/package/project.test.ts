import assert from 'node:assert/strict';
import { mkdir, mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { afterEach, beforeEach, describe, it } from 'node:test';
import { findXml } from '../../src/package/java.ts';
import { detectEcosystem, readProject } from '../../src/package/project.ts';
import { fromPep440, toPep440 } from '../../src/package/python.ts';

let dir = '';
const put = async (files: Record<string, string>): Promise<void> => {
  for (const [file, text] of Object.entries(files)) {
    await mkdir(dirname(join(dir, file)), { recursive: true });
    await writeFile(join(dir, file), text);
  }
};
/** Planned file contents by name. */
const plan = async (ecosystem: 'rust' | 'python' | 'java', version: string) =>
  Object.fromEntries(
    (await (await readProject(dir, ecosystem)).plan(version)).map((c) => [c.file, c.text] as const),
  );

beforeEach(async () => {
  dir = await mkdtemp(join(tmpdir(), 'shipeasy-project-'));
});
afterEach(() => rm(dir, { recursive: true, force: true }));

describe('detectEcosystem', () => {
  it('finds each language; a versioned package.json wins', async () => {
    assert.equal(detectEcosystem(dir, 'auto'), 'npm');
    await put({ 'build.gradle.kts': '' });
    assert.equal(detectEcosystem(dir, 'auto'), 'java');
    await put({ 'pyproject.toml': '' });
    assert.equal(detectEcosystem(dir, 'auto'), 'python');
    await put({ 'Cargo.toml': '' });
    assert.equal(detectEcosystem(dir, 'auto'), 'rust');
    await put({ 'package.json': '{"private":true}' });
    assert.equal(detectEcosystem(dir, 'auto'), 'rust');
    await put({ 'package.json': '{"name":"a","version":"1.0.0"}' });
    assert.equal(detectEcosystem(dir, 'auto'), 'npm');
    assert.equal(detectEcosystem(dir, 'python'), 'python');
  });
});

describe('Rust', () => {
  const cargo = (version: string) =>
    `[package]\r\nname = "app" # c\r\nversion = "${version}" # keep\r\n\r\n[dependencies.serde]\r\nversion = "1.0.0"\r\n`;
  const lock = (version: string) =>
    `version = 4\n\n[[package]]\nname = "app"\nversion = "${version}"\n\n[[package]]\nname = "dep"\nversion = "1.0.0"\n`;

  it('changes only the version of the crate', async () => {
    await put({ 'Cargo.toml': cargo('1.0.0'), 'Cargo.lock': lock('1.0.0') });
    const project = await readProject(dir, 'rust');
    assert.deepEqual([project.name, project.version, project.private], ['app', '1.0.0', false]);
    assert.deepEqual(await plan('rust', '1.1.0'), {
      'Cargo.toml': cargo('1.1.0'),
      'Cargo.lock': lock('1.1.0'),
    });
    assert.deepEqual(project.publish('1.1.0', true), [{ file: 'cargo', args: ['publish', '--allow-dirty'] }]);
  });

  it('knows unpublished crates and refuses inherited versions', async () => {
    await put({ 'Cargo.toml': '[package]\nname = "a"\nversion = "0.1.0"\npublish = false\n' });
    assert.equal((await readProject(dir, 'rust')).private, true);
    await put({ 'Cargo.toml': '[package]\nname = "a"\nversion.workspace = true\n' });
    await assert.rejects(readProject(dir, 'rust'), /version\.workspace is not supported/);
  });
});

describe('Python', () => {
  it('converts between PEP 440 and semver', () => {
    for (const [pep, semver] of [
      ['1.2.3', '1.2.3'],
      ['1.0', '1.0.0'],
      ['1.0.0b2', '1.0.0-beta.2'],
      ['1.0.0-alpha.1', '1.0.0-alpha.1'],
      ['1.0.0rc1', '1.0.0-rc.1'],
    ] as const) {
      assert.equal(fromPep440(pep), semver);
    }
    assert.equal(fromPep440('1.0.0.dev1'), undefined);
    assert.equal(toPep440('1.0.0-beta.2'), '1.0.0b2');
    assert.equal(toPep440('2.0.0'), '2.0.0');
    assert.throws(() => toPep440('1.0.0-next.0'), /must be alpha, beta or rc/);
  });

  it('updates pyproject.toml and uv.lock and publishes only this version', async () => {
    const toml = (v: string) =>
      `[build-system]\nrequires = []\n\n[project]\nname = "My_App"\nversion = '${v}'\n`;
    const lock = (v: string) =>
      `[[package]]\nname = "my-app"\nversion = "${v}"\nsource = { editable = "." }\n`;
    await put({ 'pyproject.toml': toml('1.0.0'), 'uv.lock': lock('1.0.0') });
    assert.deepEqual(await plan('python', '1.1.0-beta.0'), {
      'pyproject.toml': toml('1.1.0b0'),
      'uv.lock': lock('1.1.0b0'),
    });
    assert.deepEqual((await readProject(dir, 'python')).publish('1.1.0', false), [
      { file: 'uv', args: ['build'] },
      { file: 'uv', args: ['publish', 'dist/*-1.1.0[-.]*'] },
    ]);
  });

  it('reads Poetry projects; refuses dynamic versions', async () => {
    await put({ 'pyproject.toml': '[tool.poetry]\nname = "a"\nversion = "0.1.0"\n' });
    assert.deepEqual(await plan('python', '0.2.0'), {
      'pyproject.toml': '[tool.poetry]\nname = "a"\nversion = "0.2.0"\n',
    });
    assert.equal((await readProject(dir, 'python')).check.file, 'poetry');
    await put({ 'pyproject.toml': '[project]\nname = "a"\ndynamic = ["version"]\n' });
    await assert.rejects(readProject(dir, 'python'), /dynamic versions are not supported/);
  });
});

describe('Java', () => {
  const pom = (v: string, extra = '') =>
    `<?xml version="1.0"?>\n<project xmlns="x">\n  <!-- <version>9</version> -->\n  <artifactId>app</artifactId>\n  <version>${v}</version>\n${extra}  <dependencies><dependency><artifactId>d</artifactId><version>1.0-SNAPSHOT</version></dependency></dependencies>\n</project>\n`;
  const child = (v: string) =>
    `<project><parent><artifactId>app</artifactId><version>${v}</version></parent><artifactId>core</artifactId></project>`;

  it('finds elements by path only', () => {
    assert.deepEqual(
      findXml('<a><b/><c x="1">1</c><b><c>2</c></b></a>', 'a/c').map((s) => s.value),
      ['1'],
    );
  });

  it('updates a Maven project and the parent version of its modules', async () => {
    const modules = '  <modules><module>core</module></modules>\n';
    await put({ 'pom.xml': pom('1.0-SNAPSHOT', modules), 'core/pom.xml': child('1.0-SNAPSHOT') });
    assert.equal((await readProject(dir, 'java')).version, '1.0.0-SNAPSHOT');
    assert.deepEqual(await plan('java', '1.0.0'), {
      'pom.xml': pom('1.0.0', modules),
      'core/pom.xml': child('1.0.0'),
    });
  });

  it('follows ${revision}', async () => {
    const text = (v: string) => pom('${revision}', `  <properties><revision>${v}</revision></properties>\n`);
    await put({ 'pom.xml': text('1.2.0') });
    assert.deepEqual(await plan('java', '1.3.0'), { 'pom.xml': text('1.3.0') });
  });

  it('reads Gradle versions, not the ones of plugins', async () => {
    const gradle = (v: string) => `plugins {\n  id 'x' version '9.9.9'\n}\nversion = '${v}'\n`;
    await put({ 'build.gradle': gradle('1.0.0'), 'settings.gradle': "rootProject.name = 'demo'\n" });
    assert.equal((await readProject(dir, 'java')).name, 'demo');
    assert.deepEqual(await plan('java', '1.0.1'), { 'build.gradle': gradle('1.0.1') });
    await put({ 'gradle.properties': 'org.gradle.caching=true\nversion=2.0.0\n' });
    assert.deepEqual(await plan('java', '2.1.0'), {
      'gradle.properties': 'org.gradle.caching=true\nversion=2.1.0\n',
    });
  });
});
