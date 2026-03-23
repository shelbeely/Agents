import type { ParsedArgs, Platform } from "../types/index.js";
import { AgentsError } from "../types/index.js";
import { discoverAgents, fetchSpecificAgent } from "../lib/registry.js";
import { detectPlatform, validatePlatform } from "../lib/detect.js";
import { installAgent } from "../lib/install.js";
import { printText, printJson } from "../lib/output.js";

interface ParsedSource {
  owner: string;
  repo: string;
  agentName?: string;
}

function parseSource(source: string): ParsedSource {
  const parts = source.split("/");
  if (parts.length < 2 || !parts[0] || !parts[1]) {
    throw new AgentsError(
      "INVALID_INPUT",
      `Invalid source format: "${source}". Expected owner/repo or owner/repo/agent`,
    );
  }
  return { owner: parts[0], repo: parts[1], agentName: parts[2] };
}

export async function addCommand(
  args: ParsedArgs,
  cwd: string,
): Promise<void> {
  const source = args.positional[0];
  if (!source) {
    throw new AgentsError(
      "INVALID_INPUT",
      "Usage: agents add owner/repo[/agent] [--platform copilot|claude|codex]",
    );
  }

  const { owner, repo, agentName } = parseSource(source);

  // Resolve platform
  let resolvedPlatform: Platform;
  if (args.flags.platform === "auto") {
    resolvedPlatform = detectPlatform(cwd);
  } else if (validatePlatform(args.flags.platform)) {
    resolvedPlatform = args.flags.platform;
  } else {
    throw new AgentsError(
      "INVALID_INPUT",
      `Invalid platform: "${args.flags.platform}". Must be one of: copilot, claude, codex`,
    );
  }

  let agentsToInstall: import("../types/index.js").ResolvedAgent[];

  if (agentName) {
    const agent = await fetchSpecificAgent(owner, repo, agentName);
    if (!agent) {
      throw new AgentsError(
        "AGENT_NOT_FOUND",
        `Agent "${agentName}" not found in ${owner}/${repo}`,
        [agentName],
      );
    }
    agentsToInstall = [agent];
  } else {
    agentsToInstall = await discoverAgents(owner, repo);
    if (agentsToInstall.length === 0) {
      throw new AgentsError(
        "AGENT_NOT_FOUND",
        `No agents found in ${owner}/${repo}. Ensure the repo has an agents/ directory with AGENT.md files.`,
      );
    }
  }

  const results = [];
  for (const agent of agentsToInstall) {
    const result = await installAgent(
      cwd,
      agent,
      resolvedPlatform,
      args.flags.force,
    );
    results.push(result);

    if (!args.flags.json) {
      if (result.unchanged) {
        printText(`  ✓ ${result.name} already up to date`);
      } else if (result.updated) {
        printText(`  ↑ ${result.name} updated  →  ${result.path}`);
      } else {
        printText(`  ✓ ${result.name} installed  →  ${result.path}`);
      }
    }
  }

  if (args.flags.json) {
    if (results.length === 1) {
      printJson({
        ok: true,
        command: "add",
        platform: resolvedPlatform,
        name: results[0].name,
        source: results[0].source,
        installed: results[0].installed,
        updated: results[0].updated,
        unchanged: results[0].unchanged,
        path: results[0].path,
      });
    } else {
      printJson({
        ok: true,
        command: "add",
        platform: resolvedPlatform,
        agents: results,
      });
    }
  }
}
