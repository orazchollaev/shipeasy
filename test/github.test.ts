import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { createGithubRelease, parseGithubRepo } from '../src/github.ts';

describe('parseGithubRepo', () => {
  it('understands the usual remote formats', () => {
    const expected = { owner: 'me', repo: 'my.repo' };
    for (const url of [
      'https://github.com/me/my.repo.git',
      'https://github.com/me/my.repo',
      'https://user:tok@github.com/me/my.repo.git',
      'git@github.com:me/my.repo.git',
      'ssh://git@github.com/me/my.repo.git',
      'me/my.repo',
    ]) {
      assert.deepEqual(parseGithubRepo(url), expected, url);
    }
    assert.equal(parseGithubRepo('https://gitlab.com/me/repo.git'), null);
    assert.equal(parseGithubRepo('nonsense'), null);
  });
});

describe('createGithubRelease', () => {
  const input = { owner: 'me', repo: 'r', token: 'tok', tagName: 'v1.0.0', name: 'v1.0.0', body: 'notes', draft: false, prerelease: false };

  it('posts the release and returns its url', async () => {
    let seen: { url: string; init: RequestInit } | undefined;
    const fakeFetch = (async (url: string, init: RequestInit) => {
      seen = { url, init };
      return new Response(JSON.stringify({ html_url: 'https://github.com/me/r/releases/tag/v1.0.0' }), { status: 201 });
    }) as unknown as typeof fetch;
    const url = await createGithubRelease({ ...input, fetch: fakeFetch });
    assert.equal(url, 'https://github.com/me/r/releases/tag/v1.0.0');
    assert.equal(seen?.url, 'https://api.github.com/repos/me/r/releases');
    assert.equal((seen?.init.headers as Record<string, string>)['Authorization'], 'Bearer tok');
    assert.deepEqual(JSON.parse(String(seen?.init.body)), {
      tag_name: 'v1.0.0', name: 'v1.0.0', body: 'notes', draft: false, prerelease: false,
    });
  });

  it('reports API errors', async () => {
    const fakeFetch = (async () => new Response(JSON.stringify({ message: 'Bad credentials' }), { status: 401 })) as unknown as typeof fetch;
    await assert.rejects(createGithubRelease({ ...input, fetch: fakeFetch }), /401 Bad credentials.*token/);
  });
});
