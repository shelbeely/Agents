import { describe, test, expect, beforeEach, afterEach } from "bun:test";
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { tmpdir } from "node:os";
import { detectPlatform, validatePlatform } from "../../src/lib/detect.js";

describe("detectPlatform", () => {
  let tmp: string;

  beforeEach(() => {
    tmp = join(tmpdir(), `agents-detect-${Date.now()}-${Math.random().toString(36).slice(2)}`);
    mkdirSync(tmp, { recursive: true });
  });

  afterEach(() => {
    rmSync(tmp, { recursive: true, force: true });
  });

  test("detects copilot when .github/agents exists", () => {
    mkdirSync(join(tmp, ".github", "agents"), { recursive: true });
    expect(detectPlatform(tmp)).toBe("copilot");
  });

  test("detects claude when AGENTS.md exists", () => {
    writeFileSync(join(tmp, "AGENTS.md"), "# Agents\n");
    expect(detectPlatform(tmp)).toBe("claude");
  });

  test("detects codex when agents/ exists", () => {
    mkdirSync(join(tmp, "agents"), { recursive: true });
    expect(detectPlatform(tmp)).toBe("codex");
  });

  test("falls back to codex when nothing exists", () => {
    expect(detectPlatform(tmp)).toBe("codex");
  });

  test("copilot takes priority over claude", () => {
    mkdirSync(join(tmp, ".github", "agents"), { recursive: true });
    writeFileSync(join(tmp, "AGENTS.md"), "# Agents\n");
    expect(detectPlatform(tmp)).toBe("copilot");
  });

  test("copilot takes priority over codex", () => {
    mkdirSync(join(tmp, ".github", "agents"), { recursive: true });
    mkdirSync(join(tmp, "agents"), { recursive: true });
    expect(detectPlatform(tmp)).toBe("copilot");
  });

  test("claude takes priority over codex", () => {
    writeFileSync(join(tmp, "AGENTS.md"), "# Agents\n");
    mkdirSync(join(tmp, "agents"), { recursive: true });
    expect(detectPlatform(tmp)).toBe("claude");
  });
});

describe("validatePlatform", () => {
  test("accepts valid platforms", () => {
    expect(validatePlatform("copilot")).toBe(true);
    expect(validatePlatform("claude")).toBe(true);
    expect(validatePlatform("codex")).toBe(true);
  });

  test("rejects invalid strings", () => {
    expect(validatePlatform("auto")).toBe(false);
    expect(validatePlatform("vscode")).toBe(false);
    expect(validatePlatform("")).toBe(false);
  });
});
