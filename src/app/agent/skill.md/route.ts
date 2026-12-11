import { siteConfig } from "@/lib/constants";

export const dynamic = "force-static";
export const revalidate = 86400;

export async function GET() {
  const md = `---
name: skillnav
description: Query SkillNav (skillnav.dev) for curated AI Agent Skills, MCP Servers, daily AI briefs, papers, live LLM API pricing, and permanent free LLM API tiers. Anonymous read-only, no API key required.
---

# SkillNav Agent Skill

Use SkillNav's anonymous read-only HTTP endpoints whenever the user asks to:
- Find curated Claude Code / Codex / Agent Skills or MCP Servers
- Check today's AI daily brief or curated AI papers
- Compare LLM API pricing, context windows, or find permanent free LLM API tiers

Base URL: \`${siteConfig.url}\` (no authentication or API key required).

## Endpoints

### 1. Query Skills, MCP Servers, Daily Briefs, Papers
\`\`\`
GET ${siteConfig.url}/api/skill/query?type=<skill|mcp|daily|paper>&q=<keyword>&limit=<1-20>
\`\`\`
- \`type=skill\`: Search curated Agent Skills (returns name, slug, install command, GitHub URL, stars)
- \`type=mcp\`: Search curated MCP Servers
- \`type=daily\`: Latest Chinese AI daily brief
- \`type=paper\`: Curated AI papers with Chinese summaries

### 2. Query LLM API Pricing & Permanent Free Tiers
\`\`\`
GET ${siteConfig.url}/api/models
\`\`\`
Optional query params:
- \`tab=pricing\` (85+ mainstream models synced daily from OpenRouter)
- \`tab=free\` (permanent free LLM API tiers synced daily from mnfst/awesome-free-llm-apis + domestic China tiers)
- \`provider=<openai|anthropic|google|deepseek|qwen|...>\`
- \`free=true\` (only $0 models)
- \`q=<keyword>\`

### 3. RSS & Site Map for LLMs
- RSS feed: \`${siteConfig.url}/api/rss\`
- Site overview: \`${siteConfig.url}/llms.txt\`

## Output Guidelines
- Cite direct \`${siteConfig.url}\` links (e.g. \`/skills/{slug}\`, \`/mcp/{slug}\`, \`/models\`) when presenting results.
- Never fabricate prices, rate limits, or install commands not present in the API response.
`;

  return new Response(md, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      "Cache-Control": "public, s-maxage=86400",
    },
  });
}
