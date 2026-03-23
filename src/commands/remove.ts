import type { ParsedArgs } from "../types/index.js";
import { AgentsError } from "../types/index.js";
import { findInLockfile, removeFromLockfile } from "../lib/lockfile.js";
import { getInstaller } from "../platforms/index.js";
import { printText, printJson } from "../lib/output.js";

export async function removeCommand(
  args: ParsedArgs,
  cwd: string,
): Promise<void> {
  const name = args.positional[0];
  if (!name) {
    throw new AgentsError("INVALID_INPUT", "Usage: agents remove <name>");
  }

  const entry = findInLockfile(cwd, name);
  if (!entry) {
    throw new AgentsError(
      "AGENT_NOT_FOUND",
      `Agent "${name}" is not installed`,
    );
  }

  const installer = getInstaller(entry.platform);
  await installer.remove(cwd, entry.name);
  removeFromLockfile(cwd, entry.name);

  if (args.flags.json) {
    printJson({
      ok: true,
      command: "remove",
      name: entry.name,
      platform: entry.platform,
      path: entry.path,
      removed: true,
    });
  } else {
    printText(`  ✓ Removed ${entry.name}`);
  }
}
