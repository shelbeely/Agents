import type { Platform, PlatformInstaller } from "../types/index.js";
import { copilotInstaller } from "./copilot.js";
import { claudeInstaller } from "./claude.js";
import { codexInstaller } from "./codex.js";

export { copilotInstaller, claudeInstaller, codexInstaller };

export function getInstaller(platform: Platform): PlatformInstaller {
  switch (platform) {
    case "copilot":
      return copilotInstaller;
    case "claude":
      return claudeInstaller;
    case "codex":
      return codexInstaller;
    default: {
      const _exhaustive: never = platform;
      throw new Error(`Unknown platform: ${String(_exhaustive)}`);
    }
  }
}
