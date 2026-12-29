import { CONFIG_SCHEMA, DEFAULT_CONFIG, SCHEMA_URL, type Schema } from './config.ts';

/** What every option does, by dotted path. A test makes sure none is missing. */
export const DESCRIPTIONS: Readonly<Record<string, string>> = {
  $schema: 'URL of this JSON Schema, so editors can validate and complete the file.',
  preid: 'Prerelease identifier used by prerelease bumps (1.0.0 → 1.0.1-beta.0).',
  ecosystem:
    'What is released. "auto" uses the first it finds: a versioned package.json, go.mod, Cargo.toml, pyproject.toml, then pom.xml or build.gradle.',
  packageManager:
    'Which tool publishes the npm package ("yarn" is Yarn 2 or newer). "auto" detects it from the packageManager field or the lockfile.',
  git: 'Git steps of a release.',
  'git.commit': 'Commit the changed files.',
  'git.tag': 'Create an annotated tag.',
  'git.push': 'Push the commit and the tag (skipped without a remote).',
  'git.requireCleanDir': 'Abort when the working tree has uncommitted changes.',
  'git.requireBranch': 'Only allow releasing from this branch; false disables the check.',
  'git.commitMessage': 'Commit message template. Variables: ${name}, ${version}, ${latestVersion}.',
  'git.tagName': 'Tag name template. Variables: ${name}, ${version}, ${latestVersion}.',
  'git.tagAnnotation': 'Tag annotation template. Variables: ${name}, ${version}, ${latestVersion}.',
  npm: 'Publishing to npm.',
  'npm.publish': 'Publish the package after tagging.',
  'npm.tag': 'npm dist-tag to publish under; false derives it from the prerelease id (or "latest").',
  'npm.access':
    'Access level passed to publish; "public" is needed for the first publish of a scoped package.',
  changelog: 'The CHANGELOG file.',
  'changelog.enabled': 'Write a new section to the changelog on every release.',
  'changelog.file': 'Changelog path, relative to the package.',
  'changelog.header': 'Top-level heading used when the file has to be created.',
  'changelog.heading':
    'Heading of each release. Variables: ${version}, ${date}, ${tagName}, ${previousVersion}, ${previousTag}.',
  'changelog.style':
    'Ready-made section titles: "plain" text, "emoji", or "badges" (colored images from img.shields.io). sections, breakingTitle and otherTitle override them.',
  'changelog.sections': 'Which commit types are listed, in order. Types that are not listed are left out.',
  'changelog.breakingTitle': 'Title of the section with breaking changes.',
  'changelog.otherTitle': 'Title for commits that are not conventional; false leaves them out.',
  'changelog.showHash': 'Show the short commit hash after each entry.',
  'changelog.commitUrl': 'Link template for commit hashes, e.g. "https://github.com/me/repo/commit/${hash}".',
  github: 'GitHub releases.',
  'github.release': 'Create a GitHub release for the tag, with the changelog section as notes.',
  'github.draft': 'Create the release as a draft.',
  'github.releaseName': 'Release title template.',
  'github.notes':
    'Release notes template. Variables: ${changelog}, ${version}, ${name}, ${date}, ${tagName}, ${previousTag}, ${compareUrl}.',
  'github.tokenEnv': 'Environment variable holding the token (GH_TOKEN and the gh CLI are fallbacks).',
  'github.repo': '"owner/name"; false takes it from the git remote.',
  go: 'Go modules.',
  'go.warmProxy': 'After pushing the tag, ask the Go module proxy for the new version.',
  rust: 'Rust crates.',
  'rust.publish': 'Run cargo publish after pushing.',
  python: 'Python packages.',
  'python.publish': 'Build and upload to PyPI after pushing (Poetry, uv, or build and twine).',
  java: 'Maven and Gradle projects.',
  'java.publish':
    'Run "mvn deploy" or "gradle publish" after pushing. The build file must define where to publish.',
  mobile:
    'Native app versions (Capacitor, React Native, ...): the version name and build number are updated with every release.',
  'mobile.android':
    'build.gradle (or build.gradle.kts) whose versionCode and versionName are updated; false skips Android. Ignored when the file does not exist.',
  'mobile.ios':
    'Xcode project.pbxproj whose MARKETING_VERSION and CURRENT_PROJECT_VERSION are updated; false skips iOS. Ignored when the file does not exist.',
  'mobile.versionCode':
    'How the build number is chosen: "increment" adds 1 to the current one, "semver" uses major * 1,000,000 + minor * 1,000 + patch (never lower than current + 1).',
  hooks: 'Shell commands run around a release. Variables: ${name}, ${version}, ${tagName}.',
  'hooks.beforeBump': 'Run before any file changes (tests, type checks); a failure changes nothing.',
  'hooks.afterBump': 'Run after the version and the changelog were written, before the commit (builds).',
  'hooks.afterRelease': 'Run at the end of a release (notifications).',
};

type Json = Record<string, unknown>;

function convert(schema: Schema, path: string, defaults: unknown): Json {
  const base: Json = {};
  const description = DESCRIPTIONS[path];
  if (description) base['description'] = description;
  if (defaults !== undefined) base['default'] = defaults;
  const text = { type: 'string', minLength: 1 };
  switch (schema.type) {
    case 'boolean':
      return { type: 'boolean', ...base };
    case 'string':
      return { ...text, ...base };
    case 'strings':
      return { type: 'array', items: { type: 'string' }, ...base };
    case 'stringOrFalse':
      return { anyOf: [text, { const: false }], ...base };
    case 'oneOf':
      return { enum: [...schema.values], ...base };
    case 'oneOfOrFalse':
      return { enum: [...schema.values, false], ...base };
    case 'sections':
      return {
        type: 'array',
        items: {
          type: 'object',
          properties: { type: text, title: text },
          required: ['type', 'title'],
          additionalProperties: false,
        },
        ...base,
      };
    case 'object': {
      const properties: Json = {};
      for (const [key, child] of Object.entries(schema.fields)) {
        const childDefaults =
          typeof defaults === 'object' && defaults !== null ? (defaults as Json)[key] : undefined;
        properties[key] = convert(child, path ? `${path}.${key}` : key, childDefaults);
      }
      return { type: 'object', properties, additionalProperties: false, ...base };
    }
  }
}

/** Every dotted option path of the config schema. */
export function optionPaths(schema: Schema = CONFIG_SCHEMA, prefix = ''): string[] {
  if (schema.type !== 'object') return [];
  return Object.entries(schema.fields).flatMap(([key, child]) => {
    const path = prefix ? `${prefix}.${key}` : key;
    return [path, ...optionPaths(child, path)];
  });
}

/** JSON Schema (draft-07) of `.shipeasy.json`, generated from the same schema that validates it. */
export function jsonSchema(): Json {
  const root = convert(CONFIG_SCHEMA, '', DEFAULT_CONFIG);
  delete root['description'];
  delete root['default'];
  return {
    $schema: 'http://json-schema.org/draft-07/schema#',
    $id: SCHEMA_URL,
    title: 'shipeasy configuration',
    description: 'Options of .shipeasy.json (or the "shipeasy" key of package.json).',
    ...root,
  };
}
