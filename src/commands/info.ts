import type { ParsedArgs } from "../types/index.js";
import { AgentsError } from "../types/index.js";
import { findInLockfile } from "../lib/lockfile.js";
import { printText, printJson } from "../lib/output.js";

export async function infoCommand(
  args: ParsedArgs,
  cwd: string,
): Promise<void> {
  const name = args.positional[0];
  if (!name) {
    throw new AgentsError("INVALID_INPUT", "Usage: agents info <name>");
  }

  const entry = findInLockfile(cwd, name);
  if (!entry) {
    throw new AgentsError(
      "AGENT_NOT_FOUND",
      `Agent "${name}" is not installed`,
    );
  }

  if (args.flags.json) {
    printJson({ ok: true, command: "info", agent: entry });
    return;
  }

  printText(`Agent: ${entry.name}`);
  printText(`  source:    ${entry.source}`);
  printText(`  platform:  ${entry.platform}`);
  printText(`  path:      ${entry.path}`);
  printText(`  checksum:  ${entry.checksum}`);
  printText(`  installed: ${new Date(entry.installedAt).toLocaleString()}`);
  if (entry.aliases?.length) {
    printText(`  aliases:   ${entry.aliases.join(", ")}`);
  }
}
