import { ShipeasyError } from '../core/errors.ts';

export interface GithubRepo {
  readonly owner: string;
  readonly repo: string;
}

/** Understands https, ssh (`git@github.com:o/r.git`) and `ssh://` remotes, plus plain `owner/repo`. */
export function parseGithubRepo(input: string): GithubRepo | null {
  const text = input.trim();
  const m =
    /^(?:https?:\/\/(?:[^@/]+@)?github\.com\/|git@github\.com:|ssh:\/\/git@github\.com\/)([\w.-]+)\/([\w.-]+?)(?:\.git)?\/?$/.exec(
      text,
    ) ?? /^([\w.-]+)\/([\w.-]+)$/.exec(text);
  return m && m[1] && m[2] ? { owner: m[1], repo: m[2] } : null;
}

export interface CreateReleaseInput extends GithubRepo {
  token: string;
  tagName: string;
  name: string;
  body: string;
  draft: boolean;
  prerelease: boolean;
  /** Injectable for tests. */
  fetch?: typeof fetch;
}

/** Creates a GitHub release for an existing tag and returns its web URL. */
export async function createGithubRelease(input: CreateReleaseInput): Promise<string> {
  const doFetch = input.fetch ?? fetch;
  const response = await doFetch(`https://api.github.com/repos/${input.owner}/${input.repo}/releases`, {
    method: 'POST',
    headers: {
      Accept: 'application/vnd.github+json',
      Authorization: `Bearer ${input.token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'shipeasy',
      'X-GitHub-Api-Version': '2022-11-28',
    },
    body: JSON.stringify({
      tag_name: input.tagName,
      name: input.name,
      body: input.body,
      draft: input.draft,
      prerelease: input.prerelease,
    }),
  });
  const payload = (await response.json().catch(() => ({}))) as { html_url?: unknown; message?: unknown };
  if (!response.ok) {
    const hint =
      response.status === 401 || response.status === 403
        ? ' (check the token and its "contents: write" permission)'
        : '';
    throw new ShipeasyError(
      `GitHub release failed: ${response.status} ${String(payload.message ?? response.statusText)}${hint}`,
    );
  }
  return typeof payload.html_url === 'string'
    ? payload.html_url
    : `https://github.com/${input.owner}/${input.repo}/releases/tag/${input.tagName}`;
}

export interface NewReleaseUrlInput extends GithubRepo {
  tagName: string;
  name: string;
  body: string;
  prerelease: boolean;
}

/** URLs beyond this length are rejected by some browsers/servers, so long notes are cut. */
const MAX_URL_LENGTH = 7000;

/** Link to GitHub's "new release" form with tag, title and notes prefilled. */
export function newReleaseUrl(input: NewReleaseUrlInput): string {
  const build = (body: string): string => {
    const params = new URLSearchParams({ tag: input.tagName, title: input.name });
    if (body) params.set('body', body);
    if (input.prerelease) params.set('prerelease', '1');
    return `https://github.com/${input.owner}/${input.repo}/releases/new?${params.toString()}`;
  };
  let body = input.body;
  let url = build(body);
  while (url.length > MAX_URL_LENGTH && body.length > 0) {
    body = body.slice(0, Math.floor(body.length * 0.8)).replace(/\n[^\n]*$/, '');
    url = build(body ? `${body}\n\n…(truncated)` : '');
  }
  return url;
}
