"use client";

import { useMemo, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { ArrowUpDown, Check, ExternalLink, Search } from "lucide-react";
import { trackEvent } from "@/lib/track";
import { useReviewedQuotas } from "./use-reviewed-quotas";
import type { FreeTokenItem } from "@/data/free-tokens";

export interface ModelPricingItem {
  id: string;
  name: string;
  provider: string;
  providerSlug: string;
  contextLength: number;
  promptPerMillion: number;
  completionPerMillion: number;
  requestUsd?: number;
  isFree: boolean;
  created: number;
  url: string;
  officialPricingUrl: string;
}

interface ModelsWorkbenchProps {
  models: ModelPricingItem[];
  updatedAt: string;
  freeItems: FreeTokenItem[];
  /** OpenRouter id → /models/[slug] detail page slug */
  detailSlugs?: Record<string, string>;
}

type TabKey = "pricing" | "free";
type SortKey = "created" | "prompt" | "completion" | "context";
type Currency = "USD" | "RMB";
type RegionFilter = "全部" | "国内" | "海外" | "试用";

const USD_TO_RMB = 7.25;
const CLAIMED_STORAGE_KEY = "skillnav:claimed-free-tokens:v1";
const CLAIMED_EVENT = "skillnav:claimed-updated";
const EMPTY_CLAIMED = "[]";

function subscribeClaimed(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange);
  window.addEventListener(CLAIMED_EVENT, onStoreChange);
  return () => {
    window.removeEventListener("storage", onStoreChange);
    window.removeEventListener(CLAIMED_EVENT, onStoreChange);
  };
}

function getClaimedSnapshot(): string {
  try {
    return window.localStorage.getItem(CLAIMED_STORAGE_KEY) || EMPTY_CLAIMED;
  } catch {
    return EMPTY_CLAIMED;
  }
}

function getServerClaimedSnapshot(): string {
  return EMPTY_CLAIMED;
}

function formatContext(len: number): string {
  if (len >= 1_000_000) {
    const m = len / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  return `${Math.round(len / 1000)}K`;
}

function formatPrice(usd: number, currency: Currency): string {
  if (usd === 0) return "0";
  const val = currency === "RMB" ? usd * USD_TO_RMB : usd;
  const symbol = currency === "RMB" ? "¥" : "$";
  if (val < 0.01) return `${symbol}${val.toFixed(4)}`;
  if (val < 1) return `${symbol}${val.toFixed(3)}`;
  return `${symbol}${val.toFixed(2)}`;
}

export function ModelsWorkbench({
  models,
  updatedAt,
  freeItems: initialItems,
  detailSlugs = {},
}: ModelsWorkbenchProps) {
  const freeItems = useReviewedQuotas(initialItems);
  const [tab, setTab] = useState<TabKey>("pricing");
  const [query, setQuery] = useState("");
  const [provider, setProvider] = useState<string>("全部");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [sortKey, setSortKey] = useState<SortKey>("created");
  const [sortAsc, setSortAsc] = useState(false);
  const [regionFilter, setRegionFilter] = useState<RegionFilter>("全部");
  const claimedRaw = useSyncExternalStore(
    subscribeClaimed,
    getClaimedSnapshot,
    getServerClaimedSnapshot
  );

  const claimedIds = useMemo<string[]>(() => {
    try {
      const parsed = JSON.parse(claimedRaw);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }, [claimedRaw]);

  const toggleClaimed = (id: string) => {
    const next = claimedIds.includes(id)
      ? claimedIds.filter((x) => x !== id)
      : [...claimedIds, id];
    try {
      window.localStorage.setItem(CLAIMED_STORAGE_KEY, JSON.stringify(next));
      window.dispatchEvent(new Event(CLAIMED_EVENT));
    } catch {
      // Ignore storage errors
    }
  };

  const filteredFreeItems = useMemo(() => {
    if (regionFilter === "全部") return freeItems;
    if (regionFilter === "试用") {
      return freeItems.filter(
        (item) =>
          item.tags.includes("试用")
      );
    }
    return freeItems.filter(
      (item) => item.region === regionFilter || item.region === "全球"
    );
  }, [freeItems, regionFilter]);

  const providers = useMemo(() => {
    const set = new Set(models.map((m) => m.provider));
    return ["全部", ...Array.from(set)];
  }, [models]);

  const filteredModels = useMemo(() => {
    const q = query.trim().toLowerCase();
    const list = models.filter((m) => {
      if (provider !== "全部" && m.provider !== provider) return false;
      if (!q) return true;
      return (
        m.name.toLowerCase().includes(q) ||
        m.id.toLowerCase().includes(q) ||
        m.provider.toLowerCase().includes(q)
      );
    });

    const sorted = [...list].sort((a, b) => {
      let diff = 0;
      if ((sortKey === "prompt" || sortKey === "completion") && (a.requestUsd || b.requestUsd)) return Number(!!a.requestUsd) - Number(!!b.requestUsd);
      if (sortKey === "prompt") diff = a.promptPerMillion - b.promptPerMillion;
      else if (sortKey === "completion")
        diff = a.completionPerMillion - b.completionPerMillion;
      else if (sortKey === "context") diff = a.contextLength - b.contextLength;
      else diff = a.created - b.created;
      return sortAsc ? diff : -diff;
    });
    return sorted;
  }, [models, provider, query, sortKey, sortAsc]);

  const toggleSort = (key: SortKey) => {
    if (sortKey === key) {
      setSortAsc((prev) => !prev);
    } else {
      setSortKey(key);
      setSortAsc(key === "prompt" || key === "completion");
    }
  };

  const formattedDate = updatedAt ? updatedAt.slice(0, 10) : "";

  return (
    <div className="space-y-6">
      {/* Top Bar: Tabs + Currency / Updated Date */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div className="flex items-center gap-1">
          <button
            type="button"
            onClick={() => setTab("pricing")}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === "pricing"
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            模型价格 ({models.length})
          </button>
          <button
            type="button"
            onClick={() => setTab("free")}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
              tab === "free"
                ? "bg-foreground text-background"
                : "text-muted-foreground hover:text-foreground"
            }`}
          >
            免费额度 ({freeItems.length})
          </button>
          <Link
            prefetch={false}
            href="/models/leaderboard"
            className="rounded-md px-3 py-1.5 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground"
          >
            综合榜
          </Link>
        </div>

        <div className="flex items-center gap-3 text-xs text-muted-foreground">
          {tab === "pricing" && (
            <div className="inline-flex rounded-md border border-border/60 p-0.5">
              {(["USD", "RMB"] as const).map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => setCurrency(c)}
                  className={`rounded px-2 py-0.5 text-xs font-medium transition-colors ${
                    currency === c
                      ? "bg-accent text-foreground"
                      : "text-muted-foreground hover:text-foreground"
                  }`}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
          {tab === "pricing" && formattedDate && (
            <span className="font-mono tabular-nums">更新 {formattedDate}</span>
          )}
        </div>
      </div>

      {tab === "pricing" ? (
        <div className="space-y-4">
          {/* Filter Controls */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex flex-wrap items-center gap-1.5">
              {providers.map((p) => (
                <button
                  key={p}
                  type="button"
                  onClick={() => setProvider(p)}
                  className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                    provider === p
                      ? "bg-accent font-medium text-foreground"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>

            <div className="relative w-full sm:w-56">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="筛选模型..."
                className="h-8 w-full rounded-md border border-border/60 bg-background pl-8 pr-3 text-xs outline-none transition-colors focus:border-foreground/40"
              />
            </div>
          </div>

          {/* Pricing Table */}
          <div className="overflow-x-auto rounded-lg border border-border/60">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/30 text-xs text-muted-foreground">
                  <th className="px-4 py-2.5 font-medium">模型</th>
                  <th className="px-3 py-2.5 font-medium">厂商</th>
                  <th className="px-3 py-2.5 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort("context")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      上下文
                      <ArrowUpDown className="size-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort("prompt")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      输入 / 1M
                      <ArrowUpDown className="size-3" />
                    </button>
                  </th>
                  <th className="px-3 py-2.5 font-medium">
                    <button
                      type="button"
                      onClick={() => toggleSort("completion")}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      输出 / 1M
                      <ArrowUpDown className="size-3" />
                    </button>
                  </th>
                  <th className="px-4 py-2.5 text-right font-medium">入口</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredModels.map((m) => (
                  <tr
                    key={m.id}
                    className="transition-colors hover:bg-muted/30"
                  >
                    <td className="px-4 py-2.5">
                      <div className="font-medium text-foreground">
                        {detailSlugs[m.id] ? (
                          <Link
                            prefetch={false}
                            href={`/models/${detailSlugs[m.id]}`}
                            className="underline-offset-4 hover:underline"
                          >
                            {m.name}
                          </Link>
                        ) : (
                          m.name
                        )}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {m.id}
                        {m.requestUsd && <div className="text-foreground">按次计费 · {formatPrice(m.requestUsd, currency)} / 次</div>}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-muted-foreground">
                      {m.provider}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums text-muted-foreground">
                      {formatContext(m.contextLength)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums">
                      {m.requestUsd ? "—" : m.isFree ? (
                        <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-emerald-600 dark:text-emerald-400">
                          免费
                        </span>
                      ) : (
                        formatPrice(m.promptPerMillion, currency)
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums">
                      {m.requestUsd ? "—" : m.isFree ? (
                        <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-emerald-600 dark:text-emerald-400">
                          免费
                        </span>
                      ) : (
                        formatPrice(m.completionPerMillion, currency)
                      )}
                    </td>
                    <td className="whitespace-nowrap px-4 py-2.5 text-right">
                      <a
                        href={m.officialPricingUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() =>
                          trackEvent("model_outbound_click", {
                            tab: "pricing",
                            provider: m.provider,
                            model_or_item: m.id,
                            is_affiliate: false,
                          })
                        }
                        className="inline-flex items-center gap-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                      >
                        官网
                        <ExternalLink className="size-3" />
                      </a>
                    </td>
                  </tr>
                ))}
                {filteredModels.length === 0 && (
                  <tr>
                    <td
                      colSpan={6}
                      className="px-4 py-8 text-center text-xs text-muted-foreground"
                    >
                      无匹配模型
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      ) : (
        /* Free Tokens Tab */
        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-1.5">
              {(
                [
                  { key: "全部", label: "全部" },
                  { key: "国内", label: "国内直连" },
                  { key: "海外", label: "海外" },
                  { key: "试用", label: "试用" },
                ] as const
              ).map((r) => (
                <button
                  key={r.key}
                  type="button"
                  onClick={() => setRegionFilter(r.key)}
                  className={`rounded-md px-2.5 py-1 text-xs transition-colors ${
                    regionFilter === r.key
                      ? "bg-accent font-medium text-foreground"
                      : "text-muted-foreground hover:bg-accent/50 hover:text-foreground"
                  }`}
                >
                  {r.label}
                </button>
              ))}
            </div>

            <span className="font-mono text-xs tabular-nums text-muted-foreground">
              已领 {claimedIds.filter((id) => freeItems.some((f) => f.id === id)).length} / {freeItems.length}
            </span>
          </div>

          <div className="overflow-x-auto rounded-lg border border-border/60">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-border/60 bg-muted/30 text-xs text-muted-foreground">
                  <th className="w-10 px-3 py-2.5 text-center font-medium">已领</th>
                  <th className="px-3 py-2.5 font-medium">平台</th>
                  <th className="px-3 py-2.5 font-medium">额度</th>
                  <th className="px-3 py-2.5 font-medium">覆盖模型与限制</th>
                  <th className="px-3 py-2.5 font-medium">核验</th>
                  <th className="px-4 py-2.5 text-right font-medium">入口</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border/40">
                {filteredFreeItems.map((item) => {
                  const isClaimed = claimedIds.includes(item.id);
                  return (
                    <tr
                      key={item.id}
                      className={`transition-colors hover:bg-muted/30 ${
                        isClaimed ? "opacity-60" : ""
                      }`}
                    >
                      <td className="px-3 py-3 text-center align-top">
                        <button
                          type="button"
                          onClick={() => toggleClaimed(item.id)}
                          aria-label={`标记 ${item.provider} 已领`}
                          className={`mt-0.5 inline-flex size-4 items-center justify-center rounded border transition-colors ${
                            isClaimed
                              ? "border-emerald-500 bg-emerald-500 text-white"
                              : "border-border/80 hover:border-foreground/50"
                          }`}
                        >
                          {isClaimed && <Check className="size-3" />}
                        </button>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 align-top">
                        <div className="flex items-center gap-1.5 font-medium text-foreground">
                          <span>{item.provider}</span>
                          <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                            {item.region}
                          </span>
                          {item.isAffiliate && (
                            <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-normal text-amber-600 dark:text-amber-400">
                              广告
                            </span>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 align-top">
                        <span className="inline-block rounded bg-emerald-500/10 px-2 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                          {item.quotaAmount}
                        </span>
                      </td>
                      <td className="px-3 py-3 align-top">
                        <div className="space-y-1.5">
                          <div className="text-xs font-medium text-foreground/90">
                            {item.models}
                          </div>
                          <div className="text-xs leading-relaxed text-muted-foreground">
                            {item.quota}
                          </div>
                          {item.tags.length > 0 && (
                            <div className="flex flex-wrap gap-1 pt-0.5">
                              {item.tags.map((tag) => (
                                <span
                                  key={tag}
                                  className="rounded border border-border/60 bg-muted/40 px-1.5 py-0.5 text-[10px] text-muted-foreground"
                                >
                                  {tag}
                                </span>
                              ))}
                            </div>
                          )}
                        </div>
                      </td>
                      <td className="whitespace-nowrap px-3 py-3 align-top font-mono text-xs tabular-nums text-muted-foreground">
                        {item.termsUrl ? <a href={item.termsUrl} target="_blank" rel="noopener noreferrer" className="underline">{item.lastVerified}</a> : item.lastVerified}
                        {item.needsReview && <div>待复核</div>}
                      </td>
                      <td className="whitespace-nowrap px-4 py-3 text-right align-top">
                        <a
                          href={item.url}
                          target="_blank"
                          rel={item.isAffiliate ? "sponsored noopener noreferrer" : "noopener noreferrer"}
                          onClick={() =>
                            trackEvent("model_outbound_click", {
                              tab: "free",
                              provider: item.provider,
                              model_or_item: item.id,
                              is_affiliate: Boolean(item.isAffiliate),
                            })
                          }
                          className="inline-flex items-center gap-1 text-xs font-medium text-foreground/80 transition-colors hover:text-foreground"
                        >
                          去领
                          <ExternalLink className="size-3" />
                        </a>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
