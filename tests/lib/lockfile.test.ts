import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { mkdirSync, rmSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import {
  readLockfile,
  writeLockfile,
  addToLockfile,
  removeFromLockfile,
  findInLockfile,
} from "../../src/lib/lockfile.js";
import type { LockfileEntry } from "../../src/types/index.js";

const makeEntry = (overrides: Partial<LockfileEntry> = {}): LockfileEntry => ({
  name: "planner",
  source: "owner/repo",
  platform: "copilot",
  checksum: "abc123",
  installedAt: "2024-01-01T00:00:00.000Z",
  path: ".github/agents/planner.agent.md",
  ...overrides,
});

describe("lockfile", () => {
  let tmp: string;

  beforeEach(() => {
    tmp = join(
      tmpdir(),
      `agents-lockfile-${Date.now()}-${Math.random().toString(36).slice(2)}`,
    );
    mkdirSync(tmp, { recursive: true });
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true });
  });

  test("readLockfile returns empty lockfile when file absent", () => {
    expect(readLockfile(tmp)).toEqual({ agents: {} });
  });

  test("writeLockfile / readLockfile round-trip", () => {
    const lf = { agents: { planner: makeEntry() } };
    writeLockfile(tmp, lf);
    expect(readLockfile(tmp)).toEqual(lf);
  });

  test("addToLockfile persists a new entry", () => {
    const entry = makeEntry();
    addToLockfile(tmp, entry);
    expect(readLockfile(tmp).agents["planner"]).toEqual(entry);
  });

  test("addToLockfile overwrites existing entry with same name", () => {
    addToLockfile(tmp, makeEntry({ checksum: "old" }));
    addToLockfile(tmp, makeEntry({ checksum: "new" }));
    expect(readLockfile(tmp).agents["planner"]?.checksum).toBe("new");
  });

  test("removeFromLockfile removes an existing entry", () => {
    addToLockfile(tmp, makeEntry());
    expect(removeFromLockfile(tmp, "planner")).toBe(true);
    expect(readLockfile(tmp).agents["planner"]).toBeUndefined();
  });

  test("removeFromLockfile returns false for non-existent entry", () => {
    expect(removeFromLockfile(tmp, "nonexistent")).toBe(false);
  });

  test("findInLockfile locates by canonical name", () => {
    const entry = makeEntry();
    addToLockfile(tmp, entry);
    expect(findInLockfile(tmp, "planner")).toEqual(entry);
  });

  test("findInLockfile locates by alias", () => {
    const entry = makeEntry({ aliases: ["plan", "p"] });
    addToLockfile(tmp, entry);
    expect(findInLockfile(tmp, "plan")).toEqual(entry);
    expect(findInLockfile(tmp, "p")).toEqual(entry);
  });

  test("findInLockfile returns null when not found", () => {
    expect(findInLockfile(tmp, "unknown")).toBeNull();
  });

  test("multiple entries coexist", () => {
    addToLockfile(tmp, makeEntry({ name: "planner" }));
    addToLockfile(tmp, makeEntry({ name: "debugger", path: ".github/agents/debugger.agent.md" }));
    const lf = readLockfile(tmp);
    expect(Object.keys(lf.agents)).toHaveLength(2);
  });
});
