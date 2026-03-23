// ─── Platform ───────────────────────────────────────────────────────────────

export type Platform = "copilot" | "claude" | "codex";

// ─── Agent Package Format ────────────────────────────────────────────────────

export interface AgentFrontmatter {
  name: string;
  description?: string;
  platforms?: Platform[];
  aliases?: string[];
  version?: string;
}

export interface AgentEntry {
  name: string;
  path: string;
  aliases?: string[];
  description?: string;
}

export interface AgentsJson {
  agents: AgentEntry[];
}

// ─── Lockfile ────────────────────────────────────────────────────────────────

export interface LockfileEntry {
  name: string;
  source: string;
  platform: Platform;
  checksum: string;
  installedAt: string;
  path: string;
  aliases?: string[];
}

export interface Lockfile {
  agents: Record<string, LockfileEntry>;
}

// ─── CLI ─────────────────────────────────────────────────────────────────────

export interface ParsedArgs {
  command: string;
  positional: string[];
  flags: {
    json: boolean;
    platform: Platform | "auto";
    force: boolean;
    verbose: boolean;
  };
}

// ─── Agent Resolution ────────────────────────────────────────────────────────

export interface ResolvedAgent {
  /** Canonical name from frontmatter */
  name: string;
  /** Raw AGENT.md content (including frontmatter) */
  content: string;
  frontmatter: AgentFrontmatter;
  /** Path within the repo, e.g. "agents/planner" */
  repoPath: string;
  /** "owner/repo" */
  source: string;
}

export interface InstallResult {
  name: string;
  source: string;
  platform: Platform;
  path: string;
  installed: boolean;
  updated: boolean;
  unchanged: boolean;
}

// ─── Platform Installer ──────────────────────────────────────────────────────

export interface PlatformInstaller {
  getPath(cwd: string, name: string): string;
  install(cwd: string, name: string, content: string): Promise<void>;
  remove(cwd: string, name: string): Promise<boolean>;
}

// ─── Output ──────────────────────────────────────────────────────────────────

export type JsonSuccess = {
  ok: true;
  command: string;
  [key: string]: unknown;
};

export type JsonError = {
  ok: false;
  code: string;
  message: string;
  suggestions?: string[];
};

export type JsonOutput = JsonSuccess | JsonError;

// ─── Errors ──────────────────────────────────────────────────────────────────

export type ErrorCode =
  | "AGENT_NOT_FOUND"
  | "NETWORK_ERROR"
  | "INVALID_INPUT"
  | "GENERAL_ERROR"
  | "LOCKFILE_ERROR"
  | "PLATFORM_ERROR"
  | "CHECKSUM_MISMATCH"
  | "ALREADY_INSTALLED";

export class AgentsError extends Error {
  constructor(
    public readonly code: ErrorCode,
    message: string,
    public readonly suggestions?: string[],
  ) {
    super(message);
    this.name = "AgentsError";
  }
}

export const EXIT_CODES = {
  SUCCESS: 0,
  GENERAL_ERROR: 1,
  AGENT_NOT_FOUND: 2,
  NETWORK_ERROR: 3,
  INVALID_INPUT: 4,
} as const;
