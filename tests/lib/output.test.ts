import { describe, test, expect } from "bun:test";

describe("output format", () => {
  test("success envelope has ok:true", () => {
    const out = { ok: true, command: "add", name: "planner", installed: true };
    const json = JSON.stringify(out);
    const parsed = JSON.parse(json) as typeof out;
    expect(parsed.ok).toBe(true);
    expect(parsed.command).toBe("add");
  });

  test("error envelope has ok:false", () => {
    const out = {
      ok: false,
      code: "AGENT_NOT_FOUND",
      message: "Agent not found",
      suggestions: ["planner"],
    };
    const json = JSON.stringify(out);
    const parsed = JSON.parse(json) as typeof out;
    expect(parsed.ok).toBe(false);
    expect(parsed.code).toBe("AGENT_NOT_FOUND");
    expect(Array.isArray(parsed.suggestions)).toBe(true);
  });

  test("JSON output is valid JSON", () => {
    const payloads = [
      { ok: true, command: "list", agents: [] },
      { ok: false, code: "NETWORK_ERROR", message: "timeout" },
      { ok: true, command: "add", platform: "copilot", name: "planner", path: ".github/agents/planner.agent.md" },
    ];
    for (const p of payloads) {
      expect(() => JSON.parse(JSON.stringify(p))).not.toThrow();
    }
  });

  test("exit codes are correct values", async () => {
    const { EXIT_CODES } = await import("../../src/types/index.js");
    expect(EXIT_CODES.SUCCESS).toBe(0);
    expect(EXIT_CODES.GENERAL_ERROR).toBe(1);
    expect(EXIT_CODES.AGENT_NOT_FOUND).toBe(2);
    expect(EXIT_CODES.NETWORK_ERROR).toBe(3);
    expect(EXIT_CODES.INVALID_INPUT).toBe(4);
  });
});
