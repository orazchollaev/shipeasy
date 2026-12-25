import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { nextBuildNumber, updateGradle, updatePbxproj } from '../../src/package/native.ts';

const groovy = `android {
    defaultConfig {
        applicationId "com.example.app"
        minSdkVersion rootProject.ext.minSdkVersion
        versionCode 7
        versionName "1.0.4"
        testInstrumentationRunner "androidx.test.runner.AndroidJUnitRunner"
    }
}
`;

describe('build numbers', () => {
  it('increments, or derives from the version without ever going down', () => {
    assert.equal(nextBuildNumber(7, '1.1.0', 'increment'), 8);
    assert.equal(nextBuildNumber(7, '1.2.3', 'semver'), 1_002_003);
    assert.equal(nextBuildNumber(12, '1.2.3-beta.0', 'semver'), 1_002_003);
    assert.equal(nextBuildNumber(9_000_000, '1.2.3', 'semver'), 9_000_001); // already higher
  });
});

describe('build.gradle', () => {
  it('updates versionCode and versionName (Groovy)', () => {
    const result = updateGradle(groovy, '1.1.0', 'increment');
    assert.ok(result);
    assert.match(result.text, /versionCode 8\n/);
    assert.match(result.text, /versionName "1\.1\.0"\n/);
    assert.equal(result.text.replace('versionCode 8', 'versionCode 7').replace('1.1.0', '1.0.4'), groovy);
    assert.equal(result.summary, 'versionCode 7 → 8, versionName 1.0.4 → 1.1.0');
  });

  it('understands the Kotlin DSL and single quotes', () => {
    const kts = updateGradle('versionCode = 41\nversionName = "2.0"\n', '2.1.0', 'increment');
    assert.equal(kts?.text, 'versionCode = 42\nversionName = "2.1.0"\n');
    assert.equal(updateGradle("versionName '1.0'\n", '1.0.1', 'increment')?.text, "versionName '1.0.1'\n");
  });

  it('keeps prerelease versions in versionName and leaves unrelated files alone', () => {
    assert.match(
      updateGradle(groovy, '1.2.0-beta.0', 'increment')?.text ?? '',
      /versionName "1\.2\.0-beta\.0"/,
    );
    assert.equal(updateGradle('apply plugin: "com.android.application"\n', '1.0.0', 'increment'), undefined);
  });
});

describe('project.pbxproj', () => {
  const pbx = `buildSettings = {\n\t\t\t\tCURRENT_PROJECT_VERSION = 3;\n\t\t\t\tMARKETING_VERSION = 1.0;\n};\nbuildSettings = {\n\t\t\t\tCURRENT_PROJECT_VERSION = 3;\n\t\t\t\tMARKETING_VERSION = 1.0;\n};\n`;

  it('updates every build configuration', () => {
    const result = updatePbxproj(pbx, '1.4.0', 'increment');
    assert.equal((result?.text.match(/CURRENT_PROJECT_VERSION = 4;/g) ?? []).length, 2);
    assert.equal((result?.text.match(/MARKETING_VERSION = 1\.4\.0;/g) ?? []).length, 2);
  });

  it('drops the prerelease tag, which the App Store rejects', () => {
    assert.match(updatePbxproj(pbx, '1.4.0-beta.2', 'increment')?.text ?? '', /MARKETING_VERSION = 1\.4\.0;/);
    assert.equal(updatePbxproj('nothing here', '1.0.0', 'increment'), undefined);
  });
});
