import { catalogUpdatedAt, getCatalogModel, getModelCatalog } from "@/data/model-catalog";
import { modelPageUrl, modelToMarkdown } from "@/lib/model-markdown";

// Bundled data; the daily model sync redeploys with fresh JSON.
export const dynamic = "force-static";
export const revalidate = 86400;
export const dynamicParams = false;

export function generateStaticParams() {
  return getModelCatalog().map((m) => ({ slug: m.slug }));
}

export async function GET(_request: Request, { params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const model = getCatalogModel(slug);
  if (!model) return new Response("Not found", { status: 404 });

  return new Response(modelToMarkdown(model, catalogUpdatedAt), {
    headers: {
      "Content-Type": "text/markdown; charset=utf-8",
      Link: `<${modelPageUrl(model.slug)}>; rel="canonical"`,
    },
  });
}
