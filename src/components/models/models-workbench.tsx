"use client";

import { useMemo, useState } from "react";
import { ArrowUpDown, ExternalLink, Search } from "lucide-react";
import { trackEvent } from "@/lib/track";
import type { FreeTokenItem } from "@/data/free-tokens";

export interface ModelPricingItem {
  id: string;
  name: string;
  provider: string;
  providerSlug: string;
  contextLength: number;
  promptPerMillion: number;
  completionPerMillion: number;
  isFree: boolean;
  created: number;
  url: string;
  officialPricingUrl: string;
}

interface ModelsWorkbenchProps {
  models: ModelPricingItem[];
  updatedAt: string;
  freeItems: FreeTokenItem[];
}

type TabKey = "pricing" | "free";
type SortKey = "created" | "prompt" | "completion" | "context";
type Currency = "USD" | "RMB";

const USD_TO_RMB = 7.25;

function formatContext(len: number): string {
  if (len >= 1_000_000) {
    const m = len / 1_000_000;
    return `${Number.isInteger(m) ? m : m.toFixed(1)}M`;
  }
  return `${Math.round(len / 1000)}K`;
}

function formatPrice(usd: number, currency: Currency): string {
  if (usd === 0) return "免费";
  const val = currency === "RMB" ? usd * USD_TO_RMB : usd;
  const symbol = currency === "RMB" ? "¥" : "$";
  if (val < 0.01) return `${symbol}${val.toFixed(4)}`;
  if (val < 1) return `${symbol}${val.toFixed(3)}`;
  return `${symbol}${val.toFixed(2)}`;
}

export function ModelsWorkbench({
  models,
  updatedAt,
  freeItems,
}: ModelsWorkbenchProps) {
  const [tab, setTab] = useState<TabKey>("pricing");
  const [query, setQuery] = useState("");
  const [provider, setProvider] = useState<string>("全部");
  const [currency, setCurrency] = useState<Currency>("USD");
  const [sortKey, setSortKey] = useState<SortKey>("created");
  const [sortAsc, setSortAsc] = useState(false);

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
          {formattedDate && (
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
                        {m.name}
                      </div>
                      <div className="font-mono text-xs text-muted-foreground">
                        {m.id}
                      </div>
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 text-xs text-muted-foreground">
                      {m.provider}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums text-muted-foreground">
                      {formatContext(m.contextLength)}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums">
                      {m.isFree ? (
                        <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 text-emerald-600 dark:text-emerald-400">
                          免费
                        </span>
                      ) : (
                        formatPrice(m.promptPerMillion, currency)
                      )}
                    </td>
                    <td className="whitespace-nowrap px-3 py-2.5 font-mono text-xs tabular-nums">
                      {m.isFree ? (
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
        <div className="overflow-x-auto rounded-lg border border-border/60">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-border/60 bg-muted/30 text-xs text-muted-foreground">
                <th className="px-4 py-2.5 font-medium">平台</th>
                <th className="px-3 py-2.5 font-medium">覆盖模型</th>
                <th className="px-3 py-2.5 font-medium">免费额度与限制</th>
                <th className="px-3 py-2.5 font-medium">核验</th>
                <th className="px-4 py-2.5 text-right font-medium">入口</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border/40">
              {freeItems.map((item) => (
                <tr
                  key={item.id}
                  className="transition-colors hover:bg-muted/30"
                >
                  <td className="whitespace-nowrap px-4 py-3">
                    <div className="flex items-center gap-2 font-medium text-foreground">
                      <span>{item.provider}</span>
                      <span className="rounded bg-muted px-1.5 py-0.5 text-[10px] font-normal text-muted-foreground">
                        {item.region}
                      </span>
                      {item.isAffiliate && (
                        <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-normal text-amber-600 dark:text-amber-400">
                          推广
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-3 py-3 text-xs text-muted-foreground">
                    {item.models}
                  </td>
                  <td className="px-3 py-3 text-xs text-foreground/90">
                    {item.quota}
                  </td>
                  <td className="whitespace-nowrap px-3 py-3 font-mono text-xs tabular-nums text-muted-foreground">
                    {item.lastVerified}
                  </td>
                  <td className="whitespace-nowrap px-4 py-3 text-right">
                    <a
                      href={item.url}
                      target="_blank"
                      rel="noopener noreferrer"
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
                      前往
                      <ExternalLink className="size-3" />
                    </a>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
