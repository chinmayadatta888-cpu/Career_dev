import { NextResponse } from "next/server";
import type { GitHubRepository, GitHubVerification } from "@/types/career";

type GitHubUser = { login?: unknown; public_repos?: unknown };
type GitHubRepo = {
  name?: unknown;
  description?: unknown;
  language?: unknown;
  stargazers_count?: unknown;
  updated_at?: unknown;
  html_url?: unknown;
  fork?: unknown;
};

const githubHeaders = {
  Accept: "application/vnd.github+json",
  "User-Agent": "CareerCompass-MVP",
  "X-GitHub-Api-Version": "2022-11-28",
};

export async function POST(request: Request) {
  let body: { username?: string };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Enter a GitHub username to scan." }, { status: 400 }); }
  const requestedUsername = body.username?.trim();
  if (!requestedUsername || requestedUsername.length > 39 || !/^[A-Za-z0-9](?:[A-Za-z0-9-]{0,37}[A-Za-z0-9])?$/.test(requestedUsername)) {
    return NextResponse.json({ error: "Enter a valid GitHub username (letters, numbers, or hyphens)." }, { status: 400 });
  }

  const username = encodeURIComponent(requestedUsername);
  const options = { headers: githubHeaders, cache: "no-store" as const, signal: AbortSignal.timeout(10_000) };
  try {
    const [userResponse, reposResponse] = await Promise.all([
      fetch(`https://api.github.com/users/${username}`, options),
      fetch(`https://api.github.com/users/${username}/repos?sort=updated&per_page=8`, options),
    ]);
    if (userResponse.status === 404 || reposResponse.status === 404) return NextResponse.json({ error: `GitHub user “${requestedUsername}” was not found.` }, { status: 404 });
    if (userResponse.status === 403 || reposResponse.status === 403) return NextResponse.json({ error: "GitHub’s public API rate limit was reached. Try again in a little while." }, { status: 429 });
    if (!userResponse.ok || !reposResponse.ok) return NextResponse.json({ error: "GitHub could not return this public profile right now." }, { status: 502 });

    const [user, repoData] = await Promise.all([userResponse.json() as Promise<GitHubUser>, reposResponse.json() as Promise<GitHubRepo[]>]);
    if (!Array.isArray(repoData) || typeof user.login !== "string") return NextResponse.json({ error: "GitHub returned an unexpected profile response." }, { status: 502 });
    const repos: GitHubRepository[] = repoData.filter((repo) => repo && typeof repo.name === "string").map((repo) => ({
      name: repo.name as string,
      description: typeof repo.description === "string" ? repo.description : "",
      language: typeof repo.language === "string" ? repo.language : null,
      stars: typeof repo.stargazers_count === "number" ? repo.stargazers_count : 0,
      updatedAt: typeof repo.updated_at === "string" ? repo.updated_at : new Date().toISOString(),
      url: typeof repo.html_url === "string" ? repo.html_url : `https://github.com/${user.login}/${encodeURIComponent(String(repo.name))}`,
    }));
    const languageCounts = new Map<string, number>();
    for (const repo of repos) if (repo.language) languageCounts.set(repo.language, (languageCounts.get(repo.language) ?? 0) + 1);
    const topLanguages = [...languageCounts.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).map(([language]) => language).slice(0, 8);
    const verification: GitHubVerification = {
      username: user.login,
      publicRepoCount: typeof user.public_repos === "number" ? user.public_repos : repos.length,
      topLanguages,
      repos,
      verifiedAt: new Date().toISOString(),
    };
    return NextResponse.json({ verification });
  } catch (error) {
    if (error instanceof Error && error.name === "TimeoutError") return NextResponse.json({ error: "GitHub took too long to respond. Try the scan again." }, { status: 504 });
    return NextResponse.json({ error: "GitHub could not be reached. Check your connection and retry." }, { status: 502 });
  }
}
