import { siteConfig } from "@/lib/constants";
import { getSkills } from "@/lib/data";
import { getMcpServers } from "@/lib/data";
import { LEARN_CONCEPTS } from "@/data/learn";
import { getLlmsArticles } from "@/lib/data/article-body";
import { getModelCatalog } from "@/data/model-catalog";

export const dynamic = "force-static";
export const revalidate = 86400; // 24h

export async function GET() {
  const [skills, mcpServers, articles] = await Promise.all([
    getSkills({ limit: 500, sort: "stars" }),
    getMcpServers({ limit: 500, sort: "stars" }),
    getLlmsArticles(200),
  ]);
  const site = siteConfig.url;
  const models = getModelCatalog();

  const skillLines = skills.map(
    (s) =>
      `- [${s.name}](${site}/skills/${s.slug}): ${s.description}${s.stars ? ` (${s.stars} stars)` : ""} — Category: ${s.category}, Platform: ${(s.platform ?? []).join(", ") || "claude"}`,
  );

  const mcpLines = mcpServers.map(
    (m) =>
      `- [${m.name}](${site}/mcp/${m.slug}): ${m.description ?? ""}${m.stars ? ` (${m.stars} stars)` : ""} — Category: ${m.category ?? "general"}`,
  );

  const learnLines = LEARN_CONCEPTS.map(
    (c) => `- [${c.seoTitle}](${site}/learn/what-is-${c.slug}): ${c.oneLiner}`,
  );

  const articleLines = articles.map(
    (a) =>
      `- [${a.title}](${site}/articles/${a.slug}) (${a.publishedAt.slice(0, 10)}): ${a.summary} — Markdown: ${site}/md/articles/${a.slug}`,
  );

  const modelLines = models.map(
    (m) =>
      `- [${m.name}](${site}/models/${m.slug}) — Markdown: ${site}/md/models/${m.slug}`,
  );

  const content = `# ${siteConfig.name} — Full Content Index

> Complete listing of all skills, MCP servers, and learning resources on skillnav.dev.
> For a summary, see ${site}/llms.txt

## Skills (${skills.length} curated)

${skillLines.join("\n")}

## MCP Servers (${mcpServers.length} published)

${mcpLines.join("\n")}

## Learning Center (${LEARN_CONCEPTS.length} concepts)

${learnLines.join("\n")}

## Models (${models.length}, price + scores per page)

${modelLines.join("\n")}

## Latest Articles (${articles.length}, Chinese)

${articleLines.join("\n")}
`;

  return new Response(content, {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
