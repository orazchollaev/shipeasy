// Writes schema.json (the JSON Schema of .shipeasy.json) from the config definition.
import { writeFileSync } from 'node:fs';
import { jsonSchema } from '../src/config/json-schema.ts';

const target = new URL('../schema.json', import.meta.url);
writeFileSync(target, `${JSON.stringify(jsonSchema(), null, 2)}\n`);
console.log('wrote schema.json');
