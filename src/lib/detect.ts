import { existsSync } from "node:fs";
import { join } from "node:path";
import type { Platform } from "../types/index.js";

/**
 * Auto-detect which AI platform the current project is targeting based on
 * the presence of well-known directories / files.
 *
 * Priority: copilot > claude > codex > codex (fallback)
 */
export function detectPlatform(cwd: string): Platform {
  if (existsSync(join(cwd, ".github", "agents"))) return "copilot";
  if (existsSync(join(cwd, "AGENTS.md"))) return "claude";
  if (existsSync(join(cwd, "agents"))) return "codex";
  return "codex";
}

export function validatePlatform(value: string): value is Platform {
  return value === "copilot" || value === "claude" || value === "codex";
}
