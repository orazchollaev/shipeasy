#!/usr/bin/env node
import { run } from './cli.ts';

// `shipeasy | head` closes the pipe early. Losing the output must not stop a release halfway.
for (const stream of [process.stdout, process.stderr]) {
  stream.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code !== 'EPIPE') throw error;
  });
}

process.exitCode = await run(process.argv.slice(2));
