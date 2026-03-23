import { join } from "node:path";
import { writeFile, fileExists, deleteFile } from "../lib/fs.js";
import type { PlatformInstaller } from "../types/index.js";

/**
 * Copilot platform: installs agents as individual .agent.md files inside
 * `.github/agents/`.
 */
export const copilotInstaller: PlatformInstaller = {
  getPath(cwd: string, name: string): string {
    return join(cwd, ".github", "agents", `${name}.agent.md`);
  },

  async install(cwd: string, name: string, content: string): Promise<void> {
    writeFile(this.getPath(cwd, name), content);
  },

  async remove(cwd: string, name: string): Promise<boolean> {
    const path = this.getPath(cwd, name);
    if (!fileExists(path)) return false;
    deleteFile(path);
    return true;
  },
};
