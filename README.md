# @shelbeely/agents

> Install portable AI agent packages from GitHub repositories.

[![CI](https://github.com/shelbeely/agents/actions/workflows/ci.yml/badge.svg)](https://github.com/shelbeely/agents/actions/workflows/ci.yml)
[![npm](https://img.shields.io/npm/v/@shelbeely/agents)](https://www.npmjs.com/package/@shelbeely/agents)

```sh
bunx @shelbeely/agents add owner/repo
```

---

## Table of Contents

- [Installation](#installation)
- [Usage](#usage)
- [Commands](#commands)
- [Platforms](#platforms)
- [Agent Package Format](#agent-package-format)
- [Lockfile](#lockfile)
- [JSON Output](#json-output)
- [Exit Codes](#exit-codes)
- [Contributing](#contributing)

---

## Installation

```sh
# Use directly with bunx (no install required)
bunx @shelbeely/agents <command>

# Or install globally
bun add -g @shelbeely/agents
npm install -g @shelbeely/agents
```

---

## Usage

```
bunx @shelbeely/agents <command> [options]
```

### Options

| Flag | Short | Description |
|------|-------|-------------|
| `--platform <platform>` | `-p` | Target platform: `copilot` \| `claude` \| `codex` (default: **auto**) |
| `--json` | `-j` | Output results as machine-readable JSON |
| `--force` | `-f` | Force reinstall even if content is unchanged |
| `--verbose` | `-V` | Enable verbose/debug output |
| `--help` | `-h` | Show help message |

---

## Commands

### `add owner/repo[/agent]`

Install agent(s) from a GitHub repository.

```sh
# Install all agents from a repo
bunx @shelbeely/agents add owner/repo

# Install a specific agent
bunx @shelbeely/agents add owner/repo/planner

# Install to a specific platform
bunx @shelbeely/agents add owner/repo --platform copilot

# Machine-readable output
bunx @shelbeely/agents add owner/repo/planner --json
```

### `remove <name>`

Remove an installed agent.

```sh
bunx @shelbeely/agents remove planner
bunx @shelbeely/agents rm planner           # alias
```

### `list`

List all installed agents.

```sh
bunx @shelbeely/agents list
bunx @shelbeely/agents ls                   # alias
bunx @shelbeely/agents list --json
```

### `update`

Re-fetch all installed agents and update any that have changed.

```sh
bunx @shelbeely/agents update
bunx @shelbeely/agents update --force       # force re-write regardless of checksum
```

### `detect`

Detect the AI platform the project is targeting.

```sh
bunx @shelbeely/agents detect
bunx @shelbeely/agents detect --json
```

### `doctor`

Verify that all installed agent files are intact and checksums match.

```sh
bunx @shelbeely/agents doctor
bunx @shelbeely/agents doctor --json
```

### `search <query>`

Search GitHub for agent package repositories.

```sh
bunx @shelbeely/agents search "planning"
bunx @shelbeely/agents search "code review" --json
```

### `info <name>`

Show detailed information about an installed agent.

```sh
bunx @shelbeely/agents info planner
bunx @shelbeely/agents info planner --json
```

### `help`

Show the help message.

```sh
bunx @shelbeely/agents help
bunx @shelbeely/agents --help
```

---

## Platforms

| Platform | Install path | Detection trigger |
|----------|-------------|-------------------|
| **copilot** | `.github/agents/<name>.agent.md` | `.github/agents/` exists |
| **claude** | `AGENTS.md` (managed block) | `AGENTS.md` exists |
| **codex** | `agents/<name>.agent.md` | `agents/` exists or fallback |

Platform auto-detection checks in priority order: copilot → claude → codex.

### Claude Managed Block

When installing to Claude, agents are embedded in `AGENTS.md` inside a managed
block with per-agent HTML comment markers. The rest of your `AGENTS.md` is left
untouched.

```markdown
<!-- agents-cli:start -->
## Installed Agents

<!-- agents-cli:agent:planner -->
### planner

Creates implementation plans from feature requests.
<!-- agents-cli:agent:end:planner -->
<!-- agents-cli:end -->
```

---

## Agent Package Format

A GitHub repository is an **agent package** when it has the following structure:

```
agents/
  planner/
    AGENT.md
  debugger/
    AGENT.md
agents.json      ← optional manifest
README.md
```

### AGENT.md Frontmatter

```yaml
---
name: planner
description: Creates implementation plans
platforms:
  - copilot
  - claude
  - codex
aliases:
  - plan
---

# Planner Agent

Your agent instructions go here.
```

### agents.json (Optional Manifest)

```json
{
  "agents": [
    { "name": "planner", "path": "agents/planner", "aliases": ["plan"] },
    { "name": "debugger", "path": "agents/debugger" }
  ]
}
```

---

## Lockfile

Installed agents are tracked in `.github/agents/.agents-lock.json`.

```json
{
  "agents": {
    "planner": {
      "name": "planner",
      "source": "owner/repo",
      "platform": "copilot",
      "checksum": "sha256...",
      "installedAt": "2024-01-01T00:00:00.000Z",
      "path": ".github/agents/planner.agent.md",
      "aliases": ["plan"]
    }
  }
}
```

Commit this file to lock your agents at specific content versions, similar to
`package-lock.json`.

---

## JSON Output

All commands support `--json` for machine-readable output. Errors are always
written to **stdout** when `--json` is active so they can be parsed by tools.

**Success:**
```json
{
  "ok": true,
  "command": "add",
  "platform": "copilot",
  "name": "planner",
  "source": "owner/repo",
  "installed": true,
  "updated": false,
  "unchanged": false,
  "path": ".github/agents/planner.agent.md"
}
```

**Error:**
```json
{
  "ok": false,
  "code": "AGENT_NOT_FOUND",
  "message": "Agent \"planner\" not found in owner/repo",
  "suggestions": ["planner"]
}
```

---

## Exit Codes

| Code | Meaning |
|------|---------|
| `0` | Success |
| `1` | General error |
| `2` | Agent not found |
| `3` | Network error |
| `4` | Invalid input |

---

## Environment Variables

| Variable | Description |
|----------|-------------|
| `GITHUB_TOKEN` | GitHub Personal Access Token for authenticated API requests (higher rate limits, private repos) |

---

## Contributing

```sh
git clone https://github.com/shelbeely/agents
cd agents
bun install

bun run typecheck   # type-check
bun test            # run tests
bun run build       # build dist/
bun run src/index.ts help   # run locally
```

### Project Structure

```
src/
  index.ts              CLI entry point
  cli/
    parser.ts           Argument parsing
    runner.ts           Command dispatch
  commands/
    add.ts              agents add
    remove.ts           agents remove
    list.ts             agents list
    search.ts           agents search
    info.ts             agents info
    update.ts           agents update
    detect.ts           agents detect
    doctor.ts           agents doctor
    help.ts             agents help
  platforms/
    copilot.ts          Copilot installer
    claude.ts           Claude installer (AGENTS.md managed block)
    codex.ts            Codex installer
    index.ts            Platform registry
  lib/
    github.ts           GitHub API / raw-content fetch
    registry.ts         Agent discovery & YAML frontmatter parser
    install.ts          Install / update logic
    lockfile.ts         Lockfile read/write
    fs.ts               Filesystem helpers
    detect.ts           Platform detection
    output.ts           JSON/text output
    checksum.ts         SHA-256 checksums
  types/
    index.ts            All shared TypeScript types
tests/
  lib/
    checksum.test.ts
    detect.test.ts
    lockfile.test.ts
    output.test.ts
  commands/
    add.test.ts
    list.test.ts
    remove.test.ts
```

---

## License

MIT © shelbeely