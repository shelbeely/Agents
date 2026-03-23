import type { ParsedArgs } from "../types/index.js";
import { readLockfile } from "../lib/lockfile.js";
import { fetchSpecificAgent } from "../lib/registry.js";
import { installAgent } from "../lib/install.js";
import { printText, printJson } from "../lib/output.js";

export async function updateCommand(
  args: ParsedArgs,
  cwd: string,
): Promise<void> {
  const lockfile = readLockfile(cwd);
  const entries = Object.values(lockfile.agents);

  if (entries.length === 0) {
    if (args.flags.json) {
      printJson({ ok: true, command: "update", updated: 0, unchanged: 0, agents: [] });
    } else {
      printText("No agents installed.");
    }
    return;
  }

  const results: Array<Record<string, unknown>> = [];

  for (const entry of entries) {
    const [owner, repo] = entry.source.split("/") as [string, string];
    const agent = await fetchSpecificAgent(owner, repo, entry.name);

    if (!agent) {
      if (!args.flags.json) {
        printText(`  ✗ ${entry.name}: not found in ${entry.source}`);
      }
      results.push({ name: entry.name, error: "not found in source" });
      continue;
    }

    const result = await installAgent(cwd, agent, entry.platform, args.flags.force);
    results.push(result as unknown as Record<string, unknown>);

    if (!args.flags.json) {
      if (result.unchanged) {
        printText(`  ✓ ${result.name} already up to date`);
      } else {
        printText(`  ↑ ${result.name} updated  →  ${result.path}`);
      }
    }
  }

  if (args.flags.json) {
    const updated = results.filter(
      (r) => "updated" in r && r["updated"] === true,
    ).length;
    const unchanged = results.filter(
      (r) => "unchanged" in r && r["unchanged"] === true,
    ).length;
    printJson({
      ok: true,
      command: "update",
      updated,
      unchanged,
      agents: results,
    });
  }
}
