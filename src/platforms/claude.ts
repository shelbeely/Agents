import { join } from "node:path";
import { readFile, writeFile, fileExists } from "../lib/fs.js";
import type { PlatformInstaller } from "../types/index.js";

// ─── Managed-block markers ────────────────────────────────────────────────────

const BLOCK_START = "<!-- agents-cli:start -->";
const BLOCK_END = "<!-- agents-cli:end -->";

/** Per-agent delimiters embedded inside the managed block. */
const agentStart = (name: string) => `<!-- agents-cli:agent:${name} -->`;
const agentEnd = (name: string) => `<!-- agents-cli:agent:end:${name} -->`;

// ─── Helpers ─────────────────────────────────────────────────────────────────

function stripFrontmatter(content: string): string {
  return content.replace(/^---\r?\n[\s\S]*?\r?\n---\r?\n?/, "").trim();
}

function buildAgentEntry(name: string, content: string): string {
  const body = stripFrontmatter(content);
  return `${agentStart(name)}\n### ${name}\n\n${body}\n${agentEnd(name)}`;
}

/**
 * Insert or replace one agent's section inside the raw managed-block string
 * (everything between BLOCK_START and BLOCK_END).
 */
function upsertAgentInBlock(raw: string, name: string, content: string): string {
  const start = agentStart(name);
  const end = agentEnd(name);
  const entry = buildAgentEntry(name, content);

  const si = raw.indexOf(start);
  const ei = raw.indexOf(end);

  if (si !== -1 && ei !== -1) {
    return raw.slice(0, si) + entry + raw.slice(ei + end.length);
  }
  // Append at end of managed block
  return raw.trimEnd() + "\n\n" + entry + "\n";
}

/**
 * Remove one agent's section from the raw managed-block string.
 * Returns the modified string and whether the agent was found.
 */
function removeAgentFromBlock(raw: string, name: string): { result: string; found: boolean } {
  const start = agentStart(name);
  const end = agentEnd(name);
  const si = raw.indexOf(start);
  const ei = raw.indexOf(end);

  if (si === -1 || ei === -1) return { result: raw, found: false };

  const before = raw.slice(0, si).trimEnd();
  const after = raw.slice(ei + end.length).trimStart();

  let result: string;
  if (before && after) {
    result = before + "\n\n" + after;
  } else if (before) {
    result = before + "\n";
  } else {
    result = after;
  }
  return { result, found: true };
}

function hasAgentInBlock(raw: string, name: string): boolean {
  return raw.includes(agentStart(name));
}

// ─── Managed-block writer ─────────────────────────────────────────────────────

/**
 * Update AGENTS.md: create or update the managed block, then update the agent
 * inside it.
 */
function writeAgentsMd(
  filePath: string,
  name: string,
  content: string,
): void {
  const fileContent = readFile(filePath) ?? "";

  const si = fileContent.indexOf(BLOCK_START);
  const ei = fileContent.indexOf(BLOCK_END);

  if (si !== -1 && ei !== -1) {
    // Managed block already present – update agent inside it
    const before = fileContent.slice(0, si);
    const raw = fileContent.slice(si + BLOCK_START.length, ei);
    const after = fileContent.slice(ei + BLOCK_END.length);
    const updatedRaw = upsertAgentInBlock(raw, name, content);
    writeFile(
      filePath,
      before + BLOCK_START + updatedRaw + BLOCK_END + after,
    );
  } else {
    // No managed block yet – append one
    const header = `${BLOCK_START}\n## Installed Agents\n\n`;
    const entry = buildAgentEntry(name, content);
    const block = header + entry + "\n" + BLOCK_END;
    const separator = fileContent && !fileContent.endsWith("\n\n")
      ? fileContent.endsWith("\n") ? "\n" : "\n\n"
      : "";
    writeFile(filePath, fileContent + separator + block + "\n");
  }
}

// ─── Installer ───────────────────────────────────────────────────────────────

/**
 * Claude platform: agents are merged into AGENTS.md using a managed block
 * with per-agent HTML comment markers so individual agents can be updated
 * or removed without affecting the rest of the file.
 */
export const claudeInstaller: PlatformInstaller = {
  /** For Claude, all agents share AGENTS.md – the path recorded is that file. */
  getPath(cwd: string, _name: string): string {
    return join(cwd, "AGENTS.md");
  },

  async install(cwd: string, name: string, content: string): Promise<void> {
    writeAgentsMd(join(cwd, "AGENTS.md"), name, content);
  },

  async remove(cwd: string, name: string): Promise<boolean> {
    const agentsMdPath = join(cwd, "AGENTS.md");
    const fileContent = readFile(agentsMdPath);
    if (!fileContent) return false;

    const si = fileContent.indexOf(BLOCK_START);
    const ei = fileContent.indexOf(BLOCK_END);
    if (si === -1 || ei === -1) return false;

    const before = fileContent.slice(0, si);
    const raw = fileContent.slice(si + BLOCK_START.length, ei);
    const after = fileContent.slice(ei + BLOCK_END.length);

    if (!hasAgentInBlock(raw, name)) return false;

    const { result: updatedRaw, found } = removeAgentFromBlock(raw, name);
    if (!found) return false;

    // If managed block is now empty, remove the whole block
    const isEmpty = updatedRaw.trim() === "" || updatedRaw.trim() === "## Installed Agents";
    let newContent: string;
    if (isEmpty) {
      newContent = (before + after).trim();
      if (newContent) newContent += "\n";
    } else {
      newContent = before + BLOCK_START + updatedRaw + BLOCK_END + after;
    }

    writeFile(agentsMdPath, newContent);
    return true;
  },
};
