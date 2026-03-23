import { join } from "node:path";
import { writeFile, fileExists, deleteFile } from "../lib/fs.js";
import type { PlatformInstaller } from "../types/index.js";

/**
 * Codex / generic platform: installs agents as individual .agent.md files
 * inside `agents/` at the project root.
 */
export const codexInstaller: PlatformInstaller = {
  getPath(cwd: string, name: string): string {
    return join(cwd, "agents", `${name}.agent.md`);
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
