import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { parseArgs } from "../../src/cli/parser.js";
import { AgentsError } from "../../src/types/index.js";

function makeTmp(): string {
  const dir = join(
    tmpdir(),
    `agents-add-${Date.now()}-${Math.random().toString(36).slice(2)}`,
  );
  mkdirSync(dir, { recursive: true });
  return dir;
}

describe("add command – argument parsing", () => {
  test("parseArgs sets command to 'add'", () => {
    const p = parseArgs(["node", "script", "add", "owner/repo"]);
    expect(p.command).toBe("add");
    expect(p.positional[0]).toBe("owner/repo");
  });

  test("parseArgs honours --platform flag", () => {
    const p = parseArgs(["node", "script", "add", "owner/repo", "--platform", "copilot"]);
    expect(p.flags.platform).toBe("copilot");
  });

  test("parseArgs honours --json flag", () => {
    const p = parseArgs(["node", "script", "add", "owner/repo", "--json"]);
    expect(p.flags.json).toBe(true);
  });

  test("parseArgs honours --force flag", () => {
    const p = parseArgs(["node", "script", "add", "owner/repo", "--force"]);
    expect(p.flags.force).toBe(true);
  });

  test("platform defaults to auto", () => {
    const p = parseArgs(["node", "script", "add", "owner/repo"]);
    expect(p.flags.platform).toBe("auto");
  });

  test("invalid --platform value throws AgentsError", () => {
    expect(() =>
      parseArgs(["node", "script", "add", "owner/repo", "--platform", "invalid"]),
    ).toThrow(AgentsError);
  });
});

describe("add command – source parsing", () => {
  test("owner/repo splits correctly", () => {
    const source = "owner/repo";
    const [owner, repo, agent] = source.split("/");
    expect(owner).toBe("owner");
    expect(repo).toBe("repo");
    expect(agent).toBeUndefined();
  });

  test("owner/repo/agent splits correctly", () => {
    const source = "owner/repo/planner";
    const [owner, repo, agent] = source.split("/");
    expect(owner).toBe("owner");
    expect(repo).toBe("repo");
    expect(agent).toBe("planner");
  });

  test("invalid source with single segment detected", () => {
    const source = "onlyone";
    const parts = source.split("/");
    expect(parts.length).toBe(1);
    // The add command should reject this
    expect(parts[1]).toBeUndefined();
  });
});

describe("add command – install flow (unit)", () => {
  let tmp: string;

  beforeEach(() => { tmp = makeTmp(); });
  afterEach(() => { rmSync(tmp, { recursive: true, force: true }); });

  test("installAgent creates copilot file and lockfile entry", async () => {
    const { installAgent } = await import("../../src/lib/install.js");
    const { readLockfile } = await import("../../src/lib/lockfile.js");
    const { fileExists } = await import("../../src/lib/fs.js");

    const agent = {
      name: "planner",
      content: "---\nname: planner\ndescription: Test\n---\n# Planner\n",
      frontmatter: { name: "planner", description: "Test" },
      repoPath: "agents/planner",
      source: "owner/repo",
    };

    const result = await installAgent(tmp, agent, "copilot");
    expect(result.installed).toBe(true);
    expect(result.updated).toBe(false);
    expect(result.unchanged).toBe(false);
    expect(result.platform).toBe("copilot");

    expect(fileExists(join(tmp, ".github", "agents", "planner.agent.md"))).toBe(true);

    const lf = readLockfile(tmp);
    expect(lf.agents["planner"]).toBeDefined();
    expect(lf.agents["planner"]?.source).toBe("owner/repo");
  });

  test("installAgent is idempotent when content unchanged", async () => {
    const { installAgent } = await import("../../src/lib/install.js");
    const agent = {
      name: "planner",
      content: "---\nname: planner\n---\n# Planner\n",
      frontmatter: { name: "planner" },
      repoPath: "agents/planner",
      source: "owner/repo",
    };
    await installAgent(tmp, agent, "codex");
    const second = await installAgent(tmp, agent, "codex");
    expect(second.unchanged).toBe(true);
  });

  test("installAgent detects update when content changes", async () => {
    const { installAgent } = await import("../../src/lib/install.js");
    const agent = {
      name: "planner",
      content: "---\nname: planner\n---\n# v1\n",
      frontmatter: { name: "planner" },
      repoPath: "agents/planner",
      source: "owner/repo",
    };
    await installAgent(tmp, agent, "codex");
    const updated = await installAgent(tmp, { ...agent, content: "---\nname: planner\n---\n# v2\n" }, "codex");
    expect(updated.updated).toBe(true);
    expect(updated.unchanged).toBe(false);
  });
});
