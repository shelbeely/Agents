import type { JsonOutput } from "../types/index.js";

/** Write a JSON success envelope to stdout. */
export function printSuccess(
  command: string,
  data: Record<string, unknown>,
  jsonMode: boolean,
): void {
  if (jsonMode) {
    process.stdout.write(JSON.stringify({ ok: true, command, ...data }) + "\n");
  }
}

/** Write a JSON error envelope to stdout (--json) or plain text to stderr. */
export function printError(
  code: string,
  message: string,
  jsonMode: boolean,
  suggestions?: string[],
): void {
  if (jsonMode) {
    const out: JsonOutput = { ok: false, code, message };
    if (suggestions?.length) out.suggestions = suggestions;
    process.stdout.write(JSON.stringify(out) + "\n");
  } else {
    process.stderr.write(`error [${code}]: ${message}\n`);
    if (suggestions?.length) {
      process.stderr.write(`  suggestions: ${suggestions.join(", ")}\n`);
    }
  }
}

/** Write a plain text line to stdout. */
export function printText(text: string): void {
  process.stdout.write(text + "\n");
}

/** Write a pretty-printed JSON value to stdout. */
export function printJson(data: unknown): void {
  process.stdout.write(JSON.stringify(data, null, 2) + "\n");
}

/** Write a debug line to stderr (used with --verbose). */
export function printDebug(message: string): void {
  process.stderr.write(`[debug] ${message}\n`);
}
