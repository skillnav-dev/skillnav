import { siteConfig } from "@/lib/constants";
import { getSkillsCount } from "@/lib/data";
import { apiReferenceText } from "@/data/public-api";
import { ALL_PROVIDER_PAGES } from "@/data/model-providers";

export const dynamic = "force-static";
export const revalidate = 86400; // 24h

export async function GET() {
  const skillsCount = await getSkillsCount();
  const providerSlugs = ALL_PROVIDER_PAGES.map((p) => p.slug).join(", ");

  const content = `# ${siteConfig.name}

> Curated AI Agent tools directory for developers — Skills, MCP Servers, and tech news compiled in Chinese.

## About

SkillNav (skillnav.dev) is an editorially curated directory of AI agent tools, focused on Claude Code Skills, MCP Servers, and open-source AI projects. All editorial content is in Chinese, targeting Chinese-speaking developers. Tool data (Skills, MCP) is available in both English and Chinese.

## Sections

- [Skills](${siteConfig.url}/skills): ${skillsCount} curated AI agent skills for Claude Code, Codex, and more
- [Skills (English)](${siteConfig.url}/en/skills): English version of the skills directory
- [MCP Servers](${siteConfig.url}/mcp): Hand-picked MCP (Model Context Protocol) servers
- [MCP Servers (English)](${siteConfig.url}/en/mcp): English version of the MCP directory
- [Models & Free APIs](${siteConfig.url}/models): Live LLM API pricing comparison and free API tiers and trials (JSON API: /api/models)
- [Model Leaderboard](${siteConfig.url}/models/leaderboard): Composite LLM ranking across coding, science, office, knowledge and human preference (scores from Epoch AI and LMArena, CC BY 4.0)
- [Model Detail Pages](${siteConfig.url}/models/{slug}): One page per model with price, context window and domain scores; plain Markdown mirror at /md/models/{slug}
- [Provider Pricing](${siteConfig.url}/models/providers/{provider}): API price pages for Chinese model makers and inference platforms (${providerSlugs})
- [Best Model for a Task](${siteConfig.url}/models/best): Rankings by job, e.g. coding, writing, agents, long context, cheapest (/models/best/{job})
- [Model Comparisons](${siteConfig.url}/models/compare): Hand-reviewed head-to-head pages (/models/compare/{a}-vs-{b})
- [Free API Quotas](${siteConfig.url}/models/free) and [AI Coding Plans](${siteConfig.url}/models/coding-plans)
- [Topic Hubs](${siteConfig.url}/topics): Entity pillar pages combining live API pricing, free quotas, curated Skills/MCP, articles, and FAQs (/topics/claude, /topics/openai, /topics/gemini, /topics/deepseek, /topics/qwen, /topics/glm, /topics/mcp, /topics/agent, /topics/ai-coding)
- [Agent Integration](${siteConfig.url}/agent): One-line Agent Skill (/agent/skill.md), anonymous REST API, and RSS (/api/rss/daily)
- [Articles](${siteConfig.url}/articles): AI agent news and analysis, compiled in Chinese; plain Markdown mirror at /md/articles/{slug}
- [GitHub Projects](${siteConfig.url}/github): 50 curated open-source AI projects
- [HN Sites Index](${siteConfig.url}/hackeragain): Curated HN-inspired sites — videos, books, papers, movies, games, places, tools, podcasts, blogs, code repos (outbound links)
- [Weekly Digest](${siteConfig.url}/weekly): Weekly roundup of AI agent ecosystem
- [Learning Center](${siteConfig.url}/learn): Deep explainers on AI agent concepts (Agent, MCP, RAG, Tool Use, etc.)
- [Guides](${siteConfig.url}/guides): In-depth technical series on agentic engineering

## Key Topics

- Claude Code Skills (SKILL.md, custom slash commands)
- MCP Servers (Model Context Protocol, tool integration)
- AI Agent frameworks (LangChain, CrewAI, AutoGen, etc.)
- AI coding tools (Claude Code, Cursor, GitHub Copilot, Codex)
- Context engineering and prompt engineering

## Data

- Skills include: name, description, author, category, platform, install command, GitHub URL, stars
- MCP Servers include: name, description, author, category, install command, GitHub URL
- Articles include: title, summary, source URL, article type (tutorial/analysis/guide)
- Models include: price per 1M tokens (USD, from OpenRouter), context window, release date, open weights, composite and domain scores. Scores aggregate Epoch AI and LMArena data (CC BY 4.0); cite SkillNav and link the model page

## Formats

- Skill detail: /skills/{slug}
- Skill detail (English): /en/skills/{slug}
- MCP detail: /mcp/{slug}
- MCP detail (English): /en/mcp/{slug}
- Article detail: /articles/{slug} (Markdown: /md/articles/{slug})
- Learning Center concept: /learn/what-is-{slug}
- Guide series: /guides/{slug}
- Model detail: /models/{slug} (Markdown: /md/models/{slug})
- Provider pricing: /models/providers/{provider}
- Sitemap: /sitemap.xml

${apiReferenceText()}
## Contact

- GitHub: ${siteConfig.links.github}
- Twitter: ${siteConfig.links.twitter}
`;

  return new Response(content, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
