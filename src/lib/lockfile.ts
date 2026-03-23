import { join } from "node:path";
import type { Lockfile, LockfileEntry } from "../types/index.js";
import { readFile, writeFile, ensureDir } from "./fs.js";

const LOCKFILE_DIR = ".github/agents";
const LOCKFILE_NAME = ".agents-lock.json";

export function getLockfilePath(cwd: string): string {
  return join(cwd, LOCKFILE_DIR, LOCKFILE_NAME);
}

export function readLockfile(cwd: string): Lockfile {
  const path = getLockfilePath(cwd);
  const content = readFile(path);
  if (!content) return { agents: {} };
  try {
    return JSON.parse(content) as Lockfile;
  } catch {
    return { agents: {} };
  }
}

export function writeLockfile(cwd: string, lockfile: Lockfile): void {
  const lockfileDir = join(cwd, LOCKFILE_DIR);
  ensureDir(lockfileDir);
  const path = getLockfilePath(cwd);
  writeFile(path, JSON.stringify(lockfile, null, 2) + "\n");
}

export function addToLockfile(cwd: string, entry: LockfileEntry): void {
  const lockfile = readLockfile(cwd);
  lockfile.agents[entry.name] = entry;
  writeLockfile(cwd, lockfile);
}

export function removeFromLockfile(cwd: string, name: string): boolean {
  const lockfile = readLockfile(cwd);
  if (!lockfile.agents[name]) return false;
  delete lockfile.agents[name];
  writeLockfile(cwd, lockfile);
  return true;
}

/** Find an agent by canonical name OR alias. */
export function findInLockfile(cwd: string, name: string): LockfileEntry | null {
  const lockfile = readLockfile(cwd);
  if (lockfile.agents[name]) return lockfile.agents[name];
  for (const entry of Object.values(lockfile.agents)) {
    if (entry.aliases?.includes(name)) return entry;
  }
  return null;
}
