import type { Platform, ResolvedAgent, InstallResult } from "../types/index.js";
import { getInstaller } from "../platforms/index.js";
import { sha256 } from "./checksum.js";
import { addToLockfile, findInLockfile } from "./lockfile.js";

/**
 * Install (or update) a single agent into the current project.
 *
 * - If the agent is already installed with the same checksum, returns
 *   `{ unchanged: true }` (idempotent, no writes).
 * - If `force` is true the agent is always re-written.
 */
export async function installAgent(
  cwd: string,
  agent: ResolvedAgent,
  platform: Platform,
  force = false,
): Promise<InstallResult> {
  const installer = getInstaller(platform);
  const installPath = installer.getPath(cwd, agent.name);
  const checksum = sha256(agent.content);

  const existing = findInLockfile(cwd, agent.name);
  if (existing && existing.checksum === checksum && !force) {
    return {
      name: agent.name,
      source: agent.source,
      platform,
      path: existing.path,
      installed: false,
      updated: false,
      unchanged: true,
    };
  }

  const updated = !!existing;
  await installer.install(cwd, agent.name, agent.content);

  addToLockfile(cwd, {
    name: agent.name,
    source: agent.source,
    platform,
    checksum,
    installedAt: new Date().toISOString(),
    path: installPath,
    aliases: agent.frontmatter.aliases,
  });

  return {
    name: agent.name,
    source: agent.source,
    platform,
    path: installPath,
    installed: !updated,
    updated,
    unchanged: false,
  };
}
