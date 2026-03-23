import type { ParsedArgs } from "../types/index.js";
import { AgentsError } from "../types/index.js";
import { searchRepositories } from "../lib/github.js";
import { printText, printJson } from "../lib/output.js";

export async function searchCommand(
  args: ParsedArgs,
  _cwd: string,
): Promise<void> {
  const query = args.positional[0];
  if (!query) {
    throw new AgentsError("INVALID_INPUT", "Usage: agents search <query>");
  }

  // Broaden the search to surface agent-oriented repos
  const searchQuery = `${query} AGENT.md agents`;
  const repos = await searchRepositories(searchQuery);

  if (args.flags.json) {
    printJson({
      ok: true,
      command: "search",
      query,
      results: repos.map((r) => ({
        repo: r.full_name,
        description: r.description,
        stars: r.stargazers_count,
        url: r.html_url,
        topics: r.topics,
      })),
    });
    return;
  }

  if (repos.length === 0) {
    printText(`No repositories found for "${query}".`);
    return;
  }

  printText(`Search results for "${query}":\n`);
  for (const repo of repos) {
    printText(`  ${repo.full_name}  ★${repo.stargazers_count}`);
    if (repo.description) printText(`    ${repo.description}`);
    printText(`    ${repo.html_url}`);
    printText(`    usage: bunx @shelbeely/agents add ${repo.full_name}`);
    printText("");
  }
}
