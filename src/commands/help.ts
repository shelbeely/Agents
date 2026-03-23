import { printText } from "../lib/output.js";

const HELP = `
@shelbeely/agents — Install portable AI agent packages from GitHub

USAGE
  bunx @shelbeely/agents <command> [options]

COMMANDS
  add <owner/repo[/agent]>   Install agent(s) from a GitHub repository
  remove <name>              Remove an installed agent
  list                       List all installed agents
  update                     Update all installed agents to latest
  detect                     Detect the current AI platform
  doctor                     Check integrity of installed agents
  search <query>             Search GitHub for agent packages
  info <name>                Show details about an installed agent
  help                       Show this help message

OPTIONS
  --platform <platform>      Target platform: copilot | claude | codex
                             (default: auto-detect)
  --json                     Output results as machine-readable JSON
  --force                    Force reinstall even if content is unchanged
  --verbose                  Enable verbose/debug output

PLATFORMS
  copilot    Installs to  .github/agents/<name>.agent.md
  claude     Merges into  AGENTS.md  using a managed block
  codex      Installs to  agents/<name>.agent.md

PLATFORM AUTO-DETECTION
  1. .github/agents/ exists  →  copilot
  2. AGENTS.md exists        →  claude
  3. agents/ exists          →  codex
  4. fallback                →  codex

EXAMPLES
  bunx @shelbeely/agents add owner/repo
  bunx @shelbeely/agents add owner/repo/planner
  bunx @shelbeely/agents add owner/repo --platform copilot
  bunx @shelbeely/agents add owner/repo --json
  bunx @shelbeely/agents list
  bunx @shelbeely/agents remove planner
  bunx @shelbeely/agents update
  bunx @shelbeely/agents detect
  bunx @shelbeely/agents doctor
  bunx @shelbeely/agents search "planning agents"
  bunx @shelbeely/agents info planner

AGENT PACKAGE FORMAT
  A GitHub repo is an agent package when it contains:

    agents/
      <name>/
        AGENT.md    ← YAML frontmatter: name, description, platforms, aliases

  Optionally, a top-level agents.json manifest may enumerate all agents.

LOCKFILE
  Installed agents are tracked in .github/agents/.agents-lock.json

EXIT CODES
  0  success
  1  general error
  2  agent not found
  3  network error
  4  invalid input

MORE INFO
  https://github.com/shelbeely/agents
`.trimStart();

export async function helpCommand(): Promise<void> {
  printText(HELP);
}
