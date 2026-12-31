import { NextRequest, NextResponse } from "next/server";
import modelsPricingData from "@/data/models-pricing.json";
import { getFreeTokenItems } from "@/data/free-tokens";
import { getDetailSlugMap } from "@/data/model-catalog";
import {
  MODEL_DATA_ATTRIBUTION,
  MODEL_DATA_SOURCES,
  modelMarkdownUrl,
  modelPageUrl,
} from "@/lib/model-markdown";

const ATTRIBUTION = { attribution: MODEL_DATA_ATTRIBUTION, sources: MODEL_DATA_SOURCES };

const CORS_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, OPTIONS",
  "Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
};

// Do not reuse a quota response after the Beijing review date rolls over.
const QUOTA_HEADERS = { ...CORS_HEADERS, "Cache-Control": "no-store" };

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const tab = searchParams.get("tab") || "all";
  const provider = (searchParams.get("provider") || "").trim().toLowerCase();
  const q = (searchParams.get("q") || "").trim().toLowerCase();
  const freeOnly = searchParams.get("free") === "true";

  const slugMap = getDetailSlugMap();
  const rawModels = (modelsPricingData.models ?? []).map((m) => {
    const slug = slugMap[m.id];
    return slug ? { ...m, pageUrl: modelPageUrl(slug), markdownUrl: modelMarkdownUrl(slug) } : m;
  });
  const filteredModels = rawModels.filter((m) => {
    if (freeOnly && !m.isFree) return false;
    if (
      provider &&
      m.provider.toLowerCase() !== provider &&
      m.providerSlug.toLowerCase() !== provider
    ) {
      return false;
    }
    if (
      q &&
      !m.name.toLowerCase().includes(q) &&
      !m.id.toLowerCase().includes(q) &&
      !m.provider.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  const rawFree = getFreeTokenItems();
  const filteredFree = rawFree.filter((item) => {
    if (provider && !item.provider.toLowerCase().includes(provider)) return false;
    if (
      q &&
      !item.provider.toLowerCase().includes(q) &&
      !item.models.toLowerCase().includes(q) &&
      !item.quota.toLowerCase().includes(q)
    ) {
      return false;
    }
    return true;
  });

  if (tab === "free") {
    return NextResponse.json(
      {
        updatedAt: filteredFree.map(item => item.lastVerified).sort().at(-1) ?? null,
        count: filteredFree.length,
        freeTokens: filteredFree,
      },
      { headers: QUOTA_HEADERS }
    );
  }

  if (tab === "pricing") {
    return NextResponse.json(
      {
        updatedAt: modelsPricingData.updatedAt,
        source: modelsPricingData.source,
        ...ATTRIBUTION,
        count: filteredModels.length,
        models: filteredModels,
      },
      { headers: QUOTA_HEADERS }
    );
  }

  return NextResponse.json(
    {
      updatedAt: modelsPricingData.updatedAt,
      source: modelsPricingData.source,
      ...ATTRIBUTION,
      modelsCount: filteredModels.length,
      freeTokensCount: filteredFree.length,
      models: filteredModels,
      freeTokens: filteredFree,
    },
    { headers: QUOTA_HEADERS }
  );
}
