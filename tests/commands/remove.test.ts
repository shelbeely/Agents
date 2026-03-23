import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  addToLockfile,
  readLockfile,
  findInLockfile,
  removeFromLockfile,
} from "../../src/lib/lockfile.js";
import type { LockfileEntry } from "../../src/types/index.js";

describe("remove command", () => {
  let tmp: string;

  beforeEach(() => {
    tmp = join(
      tmpdir(),
      `agents-remove-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    );
    mkdirSync(tmp, { recursive: true });
  });

  afterEach(() => { rmSync(tmp, { recursive: true, force: true }); });

  function addAgent(name: string): LockfileEntry {
    const agentDir = join(tmp, ".github", "agents");
    mkdirSync(agentDir, { recursive: true });
    const path = join(agentDir, `${name}.agent.md`);
    writeFileSync(path, `# ${name}\n`);
    const entry: LockfileEntry = {
      name,
      source: "owner/repo",
      platform: "copilot",
      checksum: `chk-${name}`,
      installedAt: new Date().toISOString(),
      path,
    };
    addToLockfile(tmp, entry);
    return entry;
  }

  test("installed agent can be found by name", () => {
    addAgent("planner");
    expect(findInLockfile(tmp, "planner")).not.toBeNull();
  });

  test("removeFromLockfile removes the agent entry", () => {
    addAgent("planner");
    removeFromLockfile(tmp, "planner");
    expect(readLockfile(tmp).agents["planner"]).toBeUndefined();
  });

  test("removing one agent does not affect others", () => {
    addAgent("planner");
    addAgent("debugger");
    removeFromLockfile(tmp, "planner");
    expect(readLockfile(tmp).agents["debugger"]).toBeDefined();
    expect(readLockfile(tmp).agents["planner"]).toBeUndefined();
  });

  test("removing a non-existent agent returns false", () => {
    expect(removeFromLockfile(tmp, "nonexistent")).toBe(false);
  });

  test("copilot installer remove deletes the file", async () => {
    const { copilotInstaller } = await import("../../src/platforms/copilot.js");
    const { fileExists } = await import("../../src/lib/fs.js");
    const agentDir = join(tmp, ".github", "agents");
    mkdirSync(agentDir, { recursive: true });
    const path = join(agentDir, "planner.agent.md");
    writeFileSync(path, "# planner\n");
    expect(fileExists(path)).toBe(true);
    await copilotInstaller.remove(tmp, "planner");
    expect(fileExists(path)).toBe(false);
  });

  test("codex installer remove deletes the file", async () => {
    const { codexInstaller } = await import("../../src/platforms/codex.js");
    const { fileExists } = await import("../../src/lib/fs.js");
    const agentsDir = join(tmp, "agents");
    mkdirSync(agentsDir, { recursive: true });
    const path = join(agentsDir, "planner.agent.md");
    writeFileSync(path, "# planner\n");
    expect(fileExists(path)).toBe(true);
    await codexInstaller.remove(tmp, "planner");
    expect(fileExists(path)).toBe(false);
  });
});
