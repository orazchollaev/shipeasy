/**
 * Compares shipeasy with release-it: `pnpm benchmark`.
 *
 * Installs the latest published version of both in a temporary directory and lets them do the same
 * work: 10 commits since the last tag, version bump, changelog, commit, tag and a push to a local
 * bare repository. Nothing is published to npm and no network is used while measuring.
 */
import { execFileSync, spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { cpus, tmpdir } from 'node:os';
import { join } from 'node:path';

const RUNS = 7;
const root = mkdtempSync(join(tmpdir(), 'shipeasy-bench-'));
const modules = join(root, 'node_modules');

const tools = {
  shipeasy: {
    bin: join(modules, 'shipeasy/dist/cli/bin.js'),
    configFile: '.shipeasy.json',
    config: { npm: { publish: false } } as object,
    dryRun: ['--dry-run'],
    release: ['--yes'],
  },
  'release-it': {
    bin: join(modules, 'release-it/bin/release-it.js'),
    configFile: '.release-it.json',
    config: {
      npm: { publish: false },
      git: { commitMessage: 'chore(release): v${version}' },
      plugins: {
        [join(modules, '@release-it/conventional-changelog/index.js').replaceAll('\\', '/')]: {
          preset: 'conventionalcommits',
          infile: 'CHANGELOG.md',
        },
      },
    } as object,
    dryRun: ['--dry-run', '--ci'],
    release: ['--ci'],
  },
};
type Tool = keyof typeof tools;
const names = Object.keys(tools) as Tool[];

const git = (cwd: string, ...args: string[]): string =>
  execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' });

let count = 0;
function createRepo(name: Tool): string {
  const dir = join(root, 'repos', String(count++));
  mkdirSync(dir, { recursive: true });
  git(root, 'init', '-q', '--bare', `${dir}.git`);
  git(dir, 'init', '-q', '-b', 'main');
  for (const [key, value] of [
    ['user.name', 'bench'],
    ['user.email', 'bench@example.com'],
    ['commit.gpgsign', 'false'],
    ['tag.gpgsign', 'false'],
  ] as const) {
    git(dir, 'config', key, value);
  }
  writeFileSync(join(dir, 'package.json'), '{ "name": "bench", "version": "1.2.3" }\n');
  writeFileSync(join(dir, tools[name].configFile), JSON.stringify(tools[name].config));
  git(dir, 'add', '.');
  git(dir, 'commit', '-q', '-m', 'chore: init');
  git(dir, 'tag', '-a', 'v1.2.3', '-m', 'v1.2.3');
  for (let i = 0; i < 10; i++) {
    git(dir, 'commit', '-q', '--allow-empty', '-m', `${i % 2 ? 'fix' : 'feat'}: change ${i}`);
  }
  git(dir, 'remote', 'add', 'origin', `${dir}.git`);
  git(dir, 'push', '-q', '-u', 'origin', 'main', '--tags');
  return dir;
}

function time(name: Tool, cwd: string, args: string[]): number {
  const start = performance.now();
  const result = spawnSync(process.execPath, [tools[name].bin, ...args], { cwd, encoding: 'utf8' });
  const ms = performance.now() - start;
  if (result.status !== 0) throw new Error(`${name} ${args.join(' ')} failed:\n${result.stderr}`);
  return ms;
}

/** Runs both tools in turn, swapping who goes first, and returns the median of each. */
function measure(run: (name: Tool) => number): Record<Tool, number> {
  const samples: Record<Tool, number[]> = { shipeasy: [], 'release-it': [] };
  for (let i = -1; i < RUNS; i++) {
    for (const name of i % 2 ? names : names.toReversed()) {
      const ms = run(name);
      if (i >= 0) samples[name].push(ms); // the first round only warms up the disk cache
    }
  }
  const median = (values: number[]) => values.sort((a, b) => a - b)[Math.floor(values.length / 2)] ?? NaN;
  return { shipeasy: median(samples.shipeasy), 'release-it': median(samples['release-it']) };
}

try {
  writeFileSync(join(root, 'package.json'), '{ "private": true }');
  const packages = 'shipeasy@latest release-it@latest @release-it/conventional-changelog@latest';
  console.log(`Installing ${packages} ...`);
  execFileSync(`npm install --ignore-scripts --no-audit --no-fund ${packages}`, {
    cwd: root,
    shell: true,
    stdio: 'pipe',
  });
  const version = (name: Tool): string =>
    (JSON.parse(readFileSync(join(modules, name, 'package.json'), 'utf8')) as { version: string }).version;

  const dry = { shipeasy: createRepo('shipeasy'), 'release-it': createRepo('release-it') };
  const results = {
    'Start (--version)': measure((name) => time(name, dry[name], ['--version'])),
    'Dry run': measure((name) => time(name, dry[name], tools[name].dryRun)),
    'Full release': measure((name) => {
      const dir = createRepo(name);
      const ms = time(name, dir, tools[name].release);
      if (!git(dir, 'ls-remote', '--tags', 'origin').includes('refs/tags/v1.3.0')) {
        throw new Error(`${name} did not push v1.3.0`);
      }
      return ms;
    }),
  };

  console.log(`\n${cpus()[0]?.model.trim()}, ${process.platform}, Node ${process.version}`);
  console.log(`Median of ${RUNS} runs\n`);
  console.log(`| | shipeasy ${version('shipeasy')} | release-it ${version('release-it')} | |`);
  console.log('| --- | --- | --- | --- |');
  for (const [label, r] of Object.entries(results)) {
    const seconds = (ms: number) => `${(ms / 1000).toFixed(2)} s`;
    const ratio = (r['release-it'] / r.shipeasy).toFixed(1);
    console.log(`| ${label} | ${seconds(r.shipeasy)} | ${seconds(r['release-it'])} | ${ratio}x |`);
  }
} finally {
  rmSync(root, { recursive: true, force: true, maxRetries: 5 });
}
