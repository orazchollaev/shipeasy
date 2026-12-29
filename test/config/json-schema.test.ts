import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';
import { DEFAULT_CONFIG, SCHEMA_URL, parseConfig } from '../../src/config/config.ts';
import { DESCRIPTIONS, jsonSchema, optionPaths } from '../../src/config/json-schema.ts';

const committed = JSON.parse(readFileSync(new URL('../../schema.json', import.meta.url), 'utf8')) as unknown;

type Node = {
  type?: string;
  properties?: Record<string, Node>;
  additionalProperties?: boolean;
  default?: unknown;
  enum?: unknown[];
};
const schema = jsonSchema() as Node;
const at = (path: string): Node | undefined =>
  path.split('.').reduce<Node | undefined>((node, key) => node?.properties?.[key], schema);

describe('config JSON Schema', () => {
  it('schema.json is up to date (run `pnpm schema`)', () => {
    assert.deepEqual(committed, jsonSchema());
  });

  it('describes every option', () => {
    const missing = optionPaths().filter((path) => !DESCRIPTIONS[path]);
    assert.deepEqual(missing, []);
    const unknown = Object.keys(DESCRIPTIONS).filter((path) => !optionPaths().includes(path));
    assert.deepEqual(unknown, []);
  });

  it('has a node and the default for every option', () => {
    assert.equal(schema.additionalProperties, false);
    assert.equal(at('git.commitMessage')?.default, DEFAULT_CONFIG.git.commitMessage);
    assert.equal(at('npm.access')?.default, false);
    assert.deepEqual(at('ecosystem')?.enum, ['auto', 'npm', 'go', 'rust', 'python', 'java']);
    assert.equal(at('git')?.additionalProperties, false);
    for (const path of optionPaths()) assert.ok(at(path), path);
  });

  it('is published at the documented URL', () => {
    assert.equal((committed as { $id: string }).$id, SCHEMA_URL);
  });

  it('accepts $schema in a config file', () => {
    assert.doesNotThrow(() => parseConfig({ $schema: SCHEMA_URL, git: { push: false } }, 'test'));
    assert.throws(() => parseConfig({ $schema: '' }, 'test'), /\$schema/);
  });
});
