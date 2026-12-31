import Link from "next/link";
import { DestinationLink } from "@/components/shared/destination-link";
import { getFreeTokenItems } from "@/data/free-tokens";
import { OutboundLink } from "@/components/models/model-detail/outbound-link";

interface FreeApiCtaProps {
  /** Click source reported with model_outbound_click, e.g. "mcp_detail" */
  source: string;
  title?: string;
  description?: string;
}

/**
 * Compact "get a free model API key" card for content pages (MCP, articles)
 * that get search traffic but had no path to the model pages or referrals.
 */
export function FreeApiCta({
  source,
  title = "需要一个模型 API？",
  description = "MCP 和 Agent 都要接大模型。这几家国内平台注册就送额度，OpenAI 兼容接口，国内直连。",
}: FreeApiCtaProps) {
  const items = getFreeTokenItems()
    .filter((i) => i.isAffiliate)
    .slice(0, 3);
  if (items.length === 0) return null;

  return (
    <section className="rounded-xl bg-card p-6 shadow-sm ring-1 ring-border/40">
      <h2 className="text-sm font-semibold text-foreground">{title}</h2>
      <p className="mt-1.5 text-xs leading-relaxed text-muted-foreground">
        {description}
      </p>
      <ul className="mt-3 divide-y divide-border/40">
        {items.map((item) => (
          <li
            key={item.id}
            className="flex items-center justify-between gap-3 py-2"
          >
            <div className="min-w-0">
              <div className="flex items-center gap-1.5 text-sm font-medium text-foreground">
                <span className="truncate">{item.provider}</span>
                <span className="rounded bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-normal text-amber-600 dark:text-amber-400">
                  广告
                </span>
              </div>
              <span className="text-xs text-emerald-700 dark:text-emerald-400">
                {item.quotaAmount}
              </span>
            </div>
            <OutboundLink
              href={item.url}
              source={source}
              provider={item.id}
              item="free_api_cta"
              isAffiliate
              className="inline-flex shrink-0 items-center gap-1 text-xs font-medium text-foreground/80 hover:text-foreground"
            >
              去领
            </OutboundLink>
          </li>
        ))}
      </ul>
      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-xs text-muted-foreground">
        <DestinationLink href="/models/free" className="hover:text-foreground">
          全部免费额度 →
        </DestinationLink>
        <Link href="/models/leaderboard" className="hover:text-foreground">
          模型综合榜 →
        </Link>
        <Link href="/tools/cost-calculator" className="hover:text-foreground">
          API 费用计算器 →
        </Link>
      </div>
    </section>
  );
}
