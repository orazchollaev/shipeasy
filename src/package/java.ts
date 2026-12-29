import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { basename, join, posix } from 'node:path';
import { ShipeasyError } from '../core/errors.ts';
import { isValid } from '../core/semver.ts';
import type { NativeChange } from './native.ts';
import type { Command, Project } from './project.ts';

interface Span {
  readonly start: number;
  readonly end: number;
  readonly value: string;
}

/** The text of every element at `path` (`project/parent/version`), with its position. */
export function findXml(xml: string, path: string): Span[] {
  const found: Span[] = [];
  const stack: string[] = [];
  let start = 0;
  const tags = /<!--[\s\S]*?-->|<!\[CDATA\[[\s\S]*?\]\]>|<(\/?)([\w:.-]+)[^>]*?(\/?)>/g;
  for (const m of xml.matchAll(tags)) {
    if (!m[2] || m[3]) continue;
    if (!m[1]) {
      stack.push(m[2]);
      start = m.index + m[0].length;
    } else {
      if (stack.join('/') === path) {
        found.push({ start, end: m.index, value: xml.slice(start, m.index).trim() });
      }
      stack.pop();
    }
  }
  return found;
}

/** `1.0-SNAPSHOT` → `1.0.0-SNAPSHOT`: Java versions often leave out the patch number. */
function toSemver(version: string, file: string): string {
  const m = /^(\d+)(?:\.(\d+))?(?:\.(\d+))?(-[\w.-]+)?$/.exec(version);
  const semver = m && `${m[1]}.${m[2] ?? 0}.${m[3] ?? 0}${m[4] ?? ''}`;
  if (!semver || !isValid(semver)) throw new ShipeasyError(`${file}: "${version}" is not a semver version.`);
  return semver;
}

/** The project's wrapper script when there is one, else the installed tool. */
function tool(cwd: string, wrapper: string, windows: string, installed: string): string {
  if (process.platform === 'win32') return existsSync(join(cwd, windows)) ? windows : installed;
  return existsSync(join(cwd, wrapper)) ? `./${wrapper}` : installed;
}

export async function readJavaProject(cwd: string): Promise<Project> {
  return existsSync(join(cwd, 'pom.xml')) ? readMaven(cwd) : readGradle(cwd);
}

/** pom.xml and the poms of its modules, by path relative to `cwd`. */
async function readPoms(
  cwd: string,
  file = 'pom.xml',
  poms = new Map<string, string>(),
): Promise<Map<string, string>> {
  if (poms.has(file) || !existsSync(join(cwd, file))) return poms;
  const xml = await readFile(join(cwd, file), 'utf8');
  poms.set(file, xml);
  for (const { value } of findXml(xml, 'project/modules/module')) {
    const path = posix.join(posix.dirname(file), value);
    await readPoms(cwd, path.endsWith('.xml') ? path : `${path}/pom.xml`, poms);
  }
  return poms;
}

async function readMaven(cwd: string): Promise<Project> {
  const poms = await readPoms(cwd);
  const root = poms.get('pom.xml') ?? '';
  const name = findXml(root, 'project/artifactId')[0]?.value;
  let own = findXml(root, 'project/version')[0];
  // <version>${revision}</version>: the number is in <properties>.
  const property = /^\$\{([\w.-]+)\}$/.exec(own?.value ?? '')?.[1];
  if (property) own = findXml(root, `project/properties/${property}`)[0];
  if (!name || !own) {
    throw new ShipeasyError(
      'pom.xml needs its own <artifactId> and <version>. Run shipeasy where the version is set (the parent pom).',
    );
  }
  const { value: current, start } = own;
  const mvn = tool(cwd, 'mvnw', 'mvnw.cmd', 'mvn');
  return {
    name,
    version: toSemver(current, 'pom.xml'),
    private: false,
    async plan(version) {
      const artifacts = new Set(
        [...poms.values()].map((xml) => findXml(xml, 'project/artifactId')[0]?.value),
      );
      const changes: NativeChange[] = [];
      for (const [file, xml] of poms) {
        const parentIsOurs = artifacts.has(findXml(xml, 'project/parent/artifactId')[0]?.value);
        const spans = [
          ...findXml(xml, 'project/version'),
          ...(parentIsOurs ? findXml(xml, 'project/parent/version') : []),
        ].filter((s) => s.value === current);
        if (file === 'pom.xml' && !spans.some((s) => s.start === start)) spans.push(own);
        if (spans.length === 0) continue;
        const text = spans
          .sort((a, b) => b.start - a.start)
          .reduce((t, s) => t.slice(0, s.start) + version + t.slice(s.end), xml);
        changes.push({ file, text, summary: `${file}: ${current} → ${version}` });
      }
      return changes;
    },
    publish: () => [{ file: mvn, args: ['--batch-mode', 'deploy'] }],
    check: { file: mvn, args: ['--version'] },
  };
}

const GRADLE_VERSION: Readonly<Record<string, RegExp>> = {
  'gradle.properties': /^(version[ \t]*[=:][ \t]*)([^\s]+)/m,
  'build.gradle': /^(version[ \t]*=?[ \t]*["'])([^"'\n]+)/m,
  'build.gradle.kts': /^(version[ \t]*=[ \t]*")([^"\n]+)/m,
};

async function readGradle(cwd: string): Promise<Project> {
  const read = async (file: string): Promise<string> =>
    existsSync(join(cwd, file)) ? readFile(join(cwd, file), 'utf8') : '';
  const settings = (await read('settings.gradle')) || (await read('settings.gradle.kts'));
  const name = /rootProject\.name\s*=\s*["']([^"']+)/.exec(settings)?.[1] ?? basename(cwd);
  for (const [file, pattern] of Object.entries(GRADLE_VERSION)) {
    const text = await read(file);
    const current = pattern.exec(text)?.[2];
    if (!current) continue;
    const gradle = tool(cwd, 'gradlew', 'gradlew.bat', 'gradle');
    const publish: Command[] = [{ file: gradle, args: ['publish'] }];
    return {
      name,
      version: toSemver(current, file),
      private: false,
      plan: async (version) => [
        {
          file,
          text: text.replace(pattern, (_all, before: string) => before + version),
          summary: `${file}: ${current} → ${version}`,
        },
      ],
      publish: () => publish,
      check: { file: gradle, args: ['--version'] },
    };
  }
  throw new ShipeasyError(
    'No version found. Shipeasy reads <version> in pom.xml, or a top-level `version` in gradle.properties or build.gradle(.kts).',
  );
}
