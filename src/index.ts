#!/usr/bin/env node
import { parseArgs } from "./cli/parser.js";
import { runCommand } from "./cli/runner.js";
import { AgentsError, EXIT_CODES } from "./types/index.js";
import { printError } from "./lib/output.js";

async function main(): Promise<void> {
  const cwd = process.cwd();

  let parsed: ReturnType<typeof parseArgs> | undefined;
  try {
    parsed = parseArgs(process.argv);
  } catch (err) {
    const jsonMode =
      process.argv.includes("--json") || process.argv.includes("-j");
    if (err instanceof AgentsError) {
      printError(err.code, err.message, jsonMode, err.suggestions);
    } else {
      printError(
        "INVALID_INPUT",
        err instanceof Error ? err.message : String(err),
        jsonMode,
      );
    }
    process.exit(EXIT_CODES.INVALID_INPUT);
  }

  if (!parsed) {
    process.exit(EXIT_CODES.GENERAL_ERROR);
  }

  await runCommand(parsed, cwd);
}

main().catch((err) => {
  const message = err instanceof Error ? err.message : String(err);
  process.stderr.write(`Unexpected error: ${message}\n`);
  process.exit(EXIT_CODES.GENERAL_ERROR);
});
