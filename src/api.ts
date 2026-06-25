/* ════════════════════════════════════════
   GitHub API Layer
   ════════════════════════════════════════ */

const BASE = 'https://api.github.com';

/* ── Types ── */

export interface GitHubUser {
  login: string;
  avatar_url: string;
  name: string | null;
  bio: string | null;
  public_repos: number;
  followers: number;
  following: number;
  html_url: string;
  created_at: string;
  location: string | null;
  blog: string | null;
  twitter_username: string | null;
  company: string | null;
}

export interface GitHubRepo {
  name: string;
  full_name: string;
  description: string | null;
  html_url: string;
  stargazers_count: number;
  forks_count: number;
  language: string | null;
  topics: string[];
  updated_at: string;
  fork: boolean;
}

export interface GitHubEvent {
  id: string;
  type: string;
  repo: { name: string };
  created_at: string;
  payload: Record<string, unknown>;
}

export interface UserData {
  user: GitHubUser;
  repos: GitHubRepo[];
  events: GitHubEvent[];
}

/* ── Helpers ── */

async function fetchJSON<T>(url: string): Promise<T> {
  const res = await fetch(url, {
    headers: { Accept: 'application/vnd.github.v3+json' },
  });
  if (!res.ok) {
    if (res.status === 404) throw new Error(`User not found`);
    if (res.status === 403) throw new Error(`Rate limit exceeded. Try again later.`);
    throw new Error(`GitHub API error (${res.status})`);
  }
  return res.json();
}

function paginate(url: string): Promise<Response> {
  return fetch(url, {
    headers: { Accept: 'application/vnd.github.v3+json' },
  });
}

/* ── Fetch Functions ── */

export function fetchUser(username: string): Promise<GitHubUser> {
  return fetchJSON<GitHubUser>(`${BASE}/users/${encodeURIComponent(username)}`);
}

export async function fetchRepos(username: string): Promise<GitHubRepo[]> {
  const all: GitHubRepo[] = [];
  let page = 1;
  let pageData: GitHubRepo[];

  do {
    const res = await paginate(
      `${BASE}/users/${encodeURIComponent(username)}/repos?per_page=100&page=${page}&sort=updated`
    );
    pageData = (await res.json()) as GitHubRepo[];
    all.push(...pageData);
    page++;
  } while (pageData.length === 100 && page <= 3); // max 300 repos

  // Sort by stars descending
  all.sort((a, b) => b.stargazers_count - a.stargazers_count);
  return all;
}

export function fetchEvents(username: string): Promise<GitHubEvent[]> {
  return fetchJSON<GitHubEvent[]>(
    `${BASE}/users/${encodeURIComponent(username)}/events?per_page=100`
  );
}

export async function fetchAllUserData(username: string): Promise<UserData> {
  const [user, repos, events] = await Promise.all([
    fetchUser(username),
    fetchRepos(username),
    fetchEvents(username),
  ]);
  return { user, repos, events };
}
