import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import rehypeHighlight from "rehype-highlight";
import { CodeBlock } from "@/components/shared/code-block";
import { ArticleContent } from "@/components/articles/article-content";
import { getArticleBody } from "@/lib/data/article-body";

// Bodies above this size keep the client-side fetch so an ISR regeneration
// never risks the Worker CPU/memory limits (see troubleshooting 2026-04-02).
const MAX_SERVER_RENDER_CHARS = 80_000;

const linkComponent = ({ href, children, ...props }: React.ComponentProps<"a">) => (
  <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
    {children}
  </a>
);

/**
 * Article body rendered on the server, so search engines and AI crawlers
 * (most of which do not run JS) can read it. Math articles and very long
 * bodies fall back to the client renderer.
 */
export async function ArticleBody({ slug }: { slug: string }) {
  const body = await getArticleBody(slug);
  if (!body || body.length > MAX_SERVER_RENDER_CHARS) {
    return <ArticleContent slug={slug} />;
  }
  if (/\$[\s\S]+?\$/.test(body)) {
    // KaTeX stays lazy on the client; its fallback still SSRs the text.
    return <ArticleContent content={body} />;
  }
  return (
    <div className="prose prose-neutral dark:prose-invert max-w-none leading-relaxed">
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        rehypePlugins={[rehypeHighlight]}
        components={{ pre: CodeBlock, a: linkComponent }}
      >
        {body}
      </ReactMarkdown>
    </div>
  );
}
