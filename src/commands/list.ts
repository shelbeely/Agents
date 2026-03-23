import type { ParsedArgs } from "../types/index.js";
import { readLockfile } from "../lib/lockfile.js";
import { printText, printJson } from "../lib/output.js";

export async function listCommand(
  args: ParsedArgs,
  cwd: string,
): Promise<void> {
  const lockfile = readLockfile(cwd);
  const agents = Object.values(lockfile.agents);

  if (args.flags.json) {
    printJson({ ok: true, command: "list", agents });
    return;
  }

  if (agents.length === 0) {
    printText("No agents installed.");
    return;
  }

  printText(`Installed agents (${agents.length}):\n`);
  for (const agent of agents) {
    const aliases =
      agent.aliases?.length
        ? `  aliases: ${agent.aliases.join(", ")}`
        : "";
    printText(`  ${agent.name}${aliases ? `  (${aliases.trim()})` : ""}`);
    printText(`    source:    ${agent.source}`);
    printText(`    platform:  ${agent.platform}`);
    printText(`    path:      ${agent.path}`);
    printText(
      `    installed: ${new Date(agent.installedAt).toLocaleString()}`,
    );
  }
}
