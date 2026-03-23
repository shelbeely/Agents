import type { ParsedArgs } from "../types/index.js";
import { AgentsError, EXIT_CODES } from "../types/index.js";
import { printError } from "../lib/output.js";
import { addCommand } from "../commands/add.js";
import { removeCommand } from "../commands/remove.js";
import { listCommand } from "../commands/list.js";
import { searchCommand } from "../commands/search.js";
import { infoCommand } from "../commands/info.js";
import { updateCommand } from "../commands/update.js";
import { detectCommand } from "../commands/detect.js";
import { doctorCommand } from "../commands/doctor.js";
import { helpCommand } from "../commands/help.js";

function errorCodeToExitCode(code: string): number {
  switch (code) {
    case "AGENT_NOT_FOUND":
      return EXIT_CODES.AGENT_NOT_FOUND;
    case "NETWORK_ERROR":
      return EXIT_CODES.NETWORK_ERROR;
    case "INVALID_INPUT":
      return EXIT_CODES.INVALID_INPUT;
    default:
      return EXIT_CODES.GENERAL_ERROR;
  }
}

export async function runCommand(
  args: ParsedArgs,
  cwd: string,
): Promise<void> {
  try {
    switch (args.command) {
      case "add":
        await addCommand(args, cwd);
        break;
      case "remove":
      case "rm":
        await removeCommand(args, cwd);
        break;
      case "list":
      case "ls":
        await listCommand(args, cwd);
        break;
      case "search":
        await searchCommand(args, cwd);
        break;
      case "info":
        await infoCommand(args, cwd);
        break;
      case "update":
      case "upgrade":
        await updateCommand(args, cwd);
        break;
      case "detect":
        await detectCommand(args, cwd);
        break;
      case "doctor":
        await doctorCommand(args, cwd);
        break;
      case "help":
        await helpCommand();
        break;
      default:
        printError(
          "INVALID_INPUT",
          `Unknown command: "${args.command}". Run 'agents help' for usage.`,
          args.flags.json,
        );
        process.exit(EXIT_CODES.INVALID_INPUT);
    }
  } catch (err) {
    if (err instanceof AgentsError) {
      printError(
        err.code,
        err.message,
        args.flags.json,
        err.suggestions,
      );
      process.exit(errorCodeToExitCode(err.code));
    }
    const message = err instanceof Error ? err.message : String(err);
    printError("GENERAL_ERROR", message, args.flags.json);
    process.exit(EXIT_CODES.GENERAL_ERROR);
  }
}
