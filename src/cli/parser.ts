import type { ParsedArgs, Platform } from "../types/index.js";
import { AgentsError } from "../types/index.js";

const VALID_PLATFORMS = new Set(["copilot", "claude", "codex", "auto"]);

export function parseArgs(argv: string[]): ParsedArgs {
  // argv[0] = bun/node, argv[1] = script path
  const args = argv.slice(2);

  const flags: ParsedArgs["flags"] = {
    json: false,
    platform: "auto",
    force: false,
    verbose: false,
  };

  // Fast-path: help flags anywhere in argv
  if (args.includes("--help") || args.includes("-h")) {
    return { command: "help", positional: [], flags };
  }

  const positional: string[] = [];
  let command = "help";
  let commandSet = false;

  let i = 0;
  while (i < args.length) {
    const arg = args[i];

    if (arg === "--json" || arg === "-j") {
      flags.json = true;
    } else if (arg === "--force" || arg === "-f") {
      flags.force = true;
    } else if (arg === "--verbose" || arg === "-V") {
      flags.verbose = true;
    } else if (arg === "--platform" || arg === "-p") {
      const value = args[++i];
      if (!value || !VALID_PLATFORMS.has(value)) {
        throw new AgentsError(
          "INVALID_INPUT",
          `--platform requires one of: copilot, claude, codex, auto`,
        );
      }
      flags.platform = value as Platform | "auto";
    } else if (arg.startsWith("--platform=")) {
      const value = arg.slice("--platform=".length);
      if (!VALID_PLATFORMS.has(value)) {
        throw new AgentsError(
          "INVALID_INPUT",
          `Invalid platform "${value}". Must be one of: copilot, claude, codex, auto`,
        );
      }
      flags.platform = value as Platform | "auto";
    } else if (arg.startsWith("-")) {
      // Unknown flag – silently ignore so future flags don't break old callers
    } else if (!commandSet) {
      command = arg;
      commandSet = true;
    } else {
      positional.push(arg);
    }

    i++;
  }

  return { command, positional, flags };
}
