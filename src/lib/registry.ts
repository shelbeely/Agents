import type { AgentFrontmatter, AgentsJson, ResolvedAgent } from "../types/index.js";
import { AgentsError } from "../types/index.js";
import { fetchRaw, fetchContents } from "./github.js";

// ─── YAML Frontmatter Parser ─────────────────────────────────────────────────

/**
 * Minimal YAML frontmatter parser supporting the AGENT.md schema.
 * Handles string scalars and flat string arrays only.
 */
export function parseFrontmatter(content: string): AgentFrontmatter | null {
  const match = content.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!match) return null;

  const yaml = match[1];
  const result: Record<string, unknown> = {};
  let currentArrayKey: string | null = null;
  let currentArray: string[] | null = null;

  for (const line of yaml.split(/\r?\n/)) {
    const arrayItem = line.match(/^[ \t]+-[ \t]+(.+)$/);
    const keyValue = line.match(/^([A-Za-z_][A-Za-z0-9_]*):\s+(.+)$/);
    const arrayStart = line.match(/^([A-Za-z_][A-Za-z0-9_]*):\s*$/);

    if (arrayItem && currentArray !== null) {
      currentArray.push(arrayItem[1].trim().replace(/^["']|["']$/g, ""));
    } else if (keyValue) {
      currentArrayKey = null;
      currentArray = null;
      result[keyValue[1]] = keyValue[2].trim().replace(/^["']|["']$/g, "");
    } else if (arrayStart) {
      currentArrayKey = arrayStart[1];
      currentArray = [];
      result[currentArrayKey] = currentArray;
    }
  }

  if (!result["name"]) return null;
  return result as unknown as AgentFrontmatter;
}

// ─── agents.json ─────────────────────────────────────────────────────────────

export async function fetchAgentsJson(
  owner: string,
  repo: string,
): Promise<AgentsJson | null> {
  const content = await fetchRaw(owner, repo, "agents.json");
  if (!content) return null;
  try {
    return JSON.parse(content) as AgentsJson;
  } catch {
    return null;
  }
}

// ─── Agent Discovery ─────────────────────────────────────────────────────────

/**
 * Discover all agents in a repository.
 * Prefers agents.json; falls back to scanning the agents/ directory.
 */
export async function discoverAgents(
  owner: string,
  repo: string,
): Promise<ResolvedAgent[]> {
  const agents: ResolvedAgent[] = [];

  // Strategy 1: agents.json manifest
  const agentsJson = await fetchAgentsJson(owner, repo);
  if (agentsJson?.agents?.length) {
    for (const entry of agentsJson.agents) {
      const agentMdPath = `${entry.path}/AGENT.md`;
      const content = await fetchRaw(owner, repo, agentMdPath);
      if (!content) continue;
      const frontmatter = parseFrontmatter(content) ?? {
        name: entry.name,
        aliases: entry.aliases,
      };
      agents.push({
        name: frontmatter.name || entry.name,
        content,
        frontmatter,
        repoPath: entry.path,
        source: `${owner}/${repo}`,
      });
    }
    if (agents.length > 0) return agents;
  }

  // Strategy 2: scan agents/ directory via GitHub contents API
  const contents = await fetchContents(owner, repo, "agents");
  if (!contents) {
    return agents;
  }

  for (const item of contents) {
    if (item.type !== "dir") continue;
    const agentMdPath = `agents/${item.name}/AGENT.md`;
    const content = await fetchRaw(owner, repo, agentMdPath);
    if (!content) continue;
    const frontmatter = parseFrontmatter(content);
    if (!frontmatter) continue;
    agents.push({
      name: frontmatter.name || item.name,
      content,
      frontmatter,
      repoPath: `agents/${item.name}`,
      source: `${owner}/${repo}`,
    });
  }

  return agents;
}

/**
 * Fetch a single named agent from a repository.
 * Tries agents/<name>/AGENT.md first, then falls back to agents.json lookup.
 */
export async function fetchSpecificAgent(
  owner: string,
  repo: string,
  agentName: string,
): Promise<ResolvedAgent | null> {
  // Direct path
  const directPath = `agents/${agentName}/AGENT.md`;
  const directContent = await fetchRaw(owner, repo, directPath);

  if (directContent) {
    const frontmatter = parseFrontmatter(directContent);
    if (!frontmatter) return null;
    return {
      name: frontmatter.name || agentName,
      content: directContent,
      frontmatter,
      repoPath: `agents/${agentName}`,
      source: `${owner}/${repo}`,
    };
  }

  // Fallback: agents.json manifest lookup (supports aliases)
  const agentsJson = await fetchAgentsJson(owner, repo);
  if (agentsJson) {
    const entry = agentsJson.agents.find(
      (a) => a.name === agentName || a.aliases?.includes(agentName),
    );
    if (entry) {
      const content = await fetchRaw(owner, repo, `${entry.path}/AGENT.md`);
      if (content) {
        const frontmatter = parseFrontmatter(content) ?? {
          name: entry.name,
          aliases: entry.aliases,
        };
        return {
          name: frontmatter.name || entry.name,
          content,
          frontmatter,
          repoPath: entry.path,
          source: `${owner}/${repo}`,
        };
      }
    }
  }

  return null;
}

/**
 * List the names of all available agents in a repository (fast, no full fetch).
 */
export async function listAvailableAgents(
  owner: string,
  repo: string,
): Promise<string[]> {
  const agentsJson = await fetchAgentsJson(owner, repo);
  if (agentsJson?.agents?.length) {
    return agentsJson.agents.map((a) => a.name);
  }

  const contents = await fetchContents(owner, repo, "agents");
  if (!contents) return [];
  return contents
    .filter((c) => c.type === "dir")
    .map((c) => c.name);
}
