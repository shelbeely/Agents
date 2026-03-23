import { existsSync } from "node:fs";
import { join } from "node:path";
import type { ParsedArgs } from "../types/index.js";
import { detectPlatform } from "../lib/detect.js";
import { printText, printJson } from "../lib/output.js";

export async function detectCommand(
  args: ParsedArgs,
  cwd: string,
): Promise<void> {
  const platform = detectPlatform(cwd);

  const indicators: Record<string, boolean> = {
    ".github/agents": existsSync(join(cwd, ".github", "agents")),
    "AGENTS.md": existsSync(join(cwd, "AGENTS.md")),
    "agents/": existsSync(join(cwd, "agents")),
  };

  if (args.flags.json) {
    printJson({ ok: true, command: "detect", platform, indicators });
    return;
  }

  printText(`Detected platform: ${platform}\n`);
  printText("Indicators:");
  for (const [indicator, found] of Object.entries(indicators)) {
    printText(`  ${found ? "✓" : "✗"} ${indicator}`);
  }
}
