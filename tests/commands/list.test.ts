import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { addToLockfile, readLockfile } from "../../src/lib/lockfile.js";
import type { LockfileEntry } from "../../src/types/index.js";

const entry = (name: string): LockfileEntry => ({
  name,
  source: "owner/repo",
  platform: "copilot",
  checksum: `checksum-${name}`,
  installedAt: "2024-01-01T00:00:00.000Z",
  path: `.github/agents/${name}.agent.md`,
});

describe("list command", () => {
  let tmp: string;

  beforeEach(() => {
    tmp = join(
      tmpdir(),
      `agents-list-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    );
    mkdirSync(tmp, { recursive: true });
  });

  afterEach(() => { rmSync(tmp, { recursive: true, force: true }); });

  test("empty lockfile returns no agents", () => {
    expect(Object.keys(readLockfile(tmp).agents)).toHaveLength(0);
  });

  test("single installed agent appears in list", () => {
    addToLockfile(tmp, entry("planner"));
    const agents = Object.values(readLockfile(tmp).agents);
    expect(agents).toHaveLength(1);
    expect(agents[0]?.name).toBe("planner");
  });

  test("multiple installed agents all appear", () => {
    addToLockfile(tmp, entry("planner"));
    addToLockfile(tmp, entry("debugger"));
    addToLockfile(tmp, entry("reviewer"));
    expect(Object.keys(readLockfile(tmp).agents)).toHaveLength(3);
  });

  test("list agent contains expected fields", () => {
    addToLockfile(tmp, entry("planner"));
    const agent = readLockfile(tmp).agents["planner"];
    expect(agent).toBeDefined();
    expect(agent?.source).toBe("owner/repo");
    expect(agent?.platform).toBe("copilot");
    expect(agent?.path).toContain("planner");
  });
});
