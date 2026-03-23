import { AgentsError } from "../types/index.js";

const GITHUB_RAW_BASE = "https://raw.githubusercontent.com";
const GITHUB_API_BASE = "https://api.github.com";

function getHeaders(): Record<string, string> {
  const headers: Record<string, string> = {
    Accept: "application/vnd.github.v3+json",
    "User-Agent": "@shelbeely/agents/0.1.0",
  };
  const token = process.env["GITHUB_TOKEN"];
  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }
  return headers;
}

/**
 * Fetch a raw file from a GitHub repository via the raw content CDN.
 * Returns null on 404; throws AgentsError on other failures.
 */
export async function fetchRaw(
  owner: string,
  repo: string,
  path: string,
): Promise<string | null> {
  const url = `${GITHUB_RAW_BASE}/${owner}/${repo}/HEAD/${path}`;
  try {
    const res = await fetch(url, { headers: getHeaders() });
    if (res.status === 404) return null;
    if (!res.ok) {
      throw new AgentsError(
        "NETWORK_ERROR",
        `GitHub returned HTTP ${res.status} for ${url}`,
      );
    }
    return await res.text();
  } catch (err) {
    if (err instanceof AgentsError) throw err;
    throw new AgentsError(
      "NETWORK_ERROR",
      `Failed to fetch ${url}: ${String(err)}`,
    );
  }
}

export interface GitHubContent {
  name: string;
  path: string;
  type: "file" | "dir";
  sha: string;
  download_url: string | null;
}

/**
 * List the contents of a directory in a GitHub repository using the REST API.
 * Returns null if the path does not exist.
 */
export async function fetchContents(
  owner: string,
  repo: string,
  path: string,
): Promise<GitHubContent[] | null> {
  const url = `${GITHUB_API_BASE}/repos/${owner}/${repo}/contents/${path}`;
  try {
    const res = await fetch(url, { headers: getHeaders() });
    if (res.status === 404) return null;
    if (!res.ok) {
      throw new AgentsError(
        "NETWORK_ERROR",
        `GitHub API returned HTTP ${res.status} for ${url}`,
      );
    }
    const data: unknown = await res.json();
    if (!Array.isArray(data)) return null;
    return data as GitHubContent[];
  } catch (err) {
    if (err instanceof AgentsError) throw err;
    throw new AgentsError(
      "NETWORK_ERROR",
      `Failed to list ${url}: ${String(err)}`,
    );
  }
}

export interface GitHubSearchResult {
  full_name: string;
  description: string | null;
  stargazers_count: number;
  html_url: string;
  topics: string[];
}

/**
 * Search GitHub repositories using the public Search API.
 */
export async function searchRepositories(
  query: string,
): Promise<GitHubSearchResult[]> {
  const encoded = encodeURIComponent(query);
  const url = `${GITHUB_API_BASE}/search/repositories?q=${encoded}&sort=stars&per_page=20`;
  try {
    const res = await fetch(url, { headers: getHeaders() });
    if (!res.ok) {
      throw new AgentsError(
        "NETWORK_ERROR",
        `GitHub Search API returned HTTP ${res.status}`,
      );
    }
    const data = (await res.json()) as { items: GitHubSearchResult[] };
    return data.items ?? [];
  } catch (err) {
    if (err instanceof AgentsError) throw err;
    throw new AgentsError(
      "NETWORK_ERROR",
      `Repository search failed: ${String(err)}`,
    );
  }
}
