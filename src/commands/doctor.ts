import type { ParsedArgs } from "../types/index.js";
import { readLockfile } from "../lib/lockfile.js";
import { fileExists, readFile } from "../lib/fs.js";
import { sha256 } from "../lib/checksum.js";
import { printText, printJson } from "../lib/output.js";

interface DoctorIssue {
  name: string;
  issue: string;
}

export async function doctorCommand(
  args: ParsedArgs,
  cwd: string,
): Promise<void> {
  const lockfile = readLockfile(cwd);
  const entries = Object.values(lockfile.agents);
  const issues: DoctorIssue[] = [];

  for (const entry of entries) {
    if (entry.platform === "claude") {
      // For Claude the agent is embedded in AGENTS.md; just verify the file exists
      if (!fileExists(entry.path)) {
        issues.push({
          name: entry.name,
          issue: `AGENTS.md not found at ${entry.path}`,
        });
      }
      continue;
    }

    if (!fileExists(entry.path)) {
      issues.push({ name: entry.name, issue: `File missing: ${entry.path}` });
      continue;
    }

    const content = readFile(entry.path);
    if (content === null) {
      issues.push({
        name: entry.name,
        issue: `Cannot read file: ${entry.path}`,
      });
      continue;
    }

    const currentChecksum = sha256(content);
    if (currentChecksum !== entry.checksum) {
      issues.push({
        name: entry.name,
        issue: `Checksum mismatch — expected ${entry.checksum.slice(0, 8)}…, got ${currentChecksum.slice(0, 8)}…`,
      });
    }
  }

  if (args.flags.json) {
    printJson({
      ok: issues.length === 0,
      command: "doctor",
      healthy: issues.length === 0,
      total: entries.length,
      issues,
    });
    return;
  }

  if (entries.length === 0) {
    printText("No agents installed.");
    return;
  }

  if (issues.length === 0) {
    printText(`✓ All ${entries.length} agent(s) are healthy.`);
  } else {
    printText(`Found ${issues.length} issue(s):\n`);
    for (const issue of issues) {
      printText(`  ✗ ${issue.name}: ${issue.issue}`);
    }
    printText("\nRun 'agents update' to repair issues.");
  }
}
