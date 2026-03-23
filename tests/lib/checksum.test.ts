import { describe, test, expect } from "bun:test";
import { sha256 } from "../../src/lib/checksum.js";

describe("sha256", () => {
  test("returns a 64-character hex string", () => {
    expect(sha256("hello")).toMatch(/^[0-9a-f]{64}$/);
  });

  test("is deterministic", () => {
    expect(sha256("hello world")).toBe(sha256("hello world"));
  });

  test("known digest for empty string", () => {
    expect(sha256("")).toBe(
      "e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855",
    );
  });

  test("known digest for 'hello'", () => {
    expect(sha256("hello")).toBe(
      "2cf24dba5fb0a30e26e83b2ac5b9e29e1b161e5c1fa7425e73043362938b9824",
    );
  });

  test("different inputs produce different digests", () => {
    expect(sha256("agent-a")).not.toBe(sha256("agent-b"));
  });

  test("handles multi-line content", () => {
    const content = "---\nname: planner\n---\n# Body";
    expect(sha256(content)).toMatch(/^[0-9a-f]{64}$/);
  });
});
