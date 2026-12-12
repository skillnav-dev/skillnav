import { siteConfig } from "@/lib/constants";
import { getArticleMarkdownSource } from "@/lib/data/article-body";

// Plain Markdown mirror of an article for AI search and agents (GEO).
export const revalidate = 3600;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ slug: string }> },
) {
  const { slug } = await params;
  const a = await getArticleMarkdownSource(slug);
  if (!a || !a.body) return new Response("Not found", { status: 404 });

  const pageUrl = `${siteConfig.url}/articles/${a.slug}`;
  const meta = [
    `- 原文页面：${pageUrl}`,
    a.publishedAt ? `- 发布日期：${a.publishedAt.slice(0, 10)}` : null,
    a.sourceUrl && !a.isEditorial
      ? `- 编译自：${a.sourceUrl}（版权归原作者所有）`
      : null,
    `- 来源：SkillNav（${siteConfig.url}），引用请链接原文页面`,
  ].filter(Boolean);

  const md = `# ${a.title}\n\n> ${a.summary}\n\n${meta.join("\n")}\n\n---\n\n${a.body.trim()}\n`;
  return new Response(md, {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: `<${pageUrl}>; rel="canonical"`,
    },
  });
}
