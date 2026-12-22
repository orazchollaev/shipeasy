// Publishes the config JSON Schema at /schema.json (copied from the package root on every build).
import { copyFileSync, existsSync } from 'node:fs';

const source = new URL('../../schema.json', import.meta.url);
if (!existsSync(source)) throw new Error('../schema.json not found: run `pnpm schema` in the repository root.');
copyFileSync(source, new URL('../public/schema.json', import.meta.url));
