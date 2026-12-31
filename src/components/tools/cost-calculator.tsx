"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { AffiliateBadge, OutboundLink } from "@/components/models/model-detail/outbound-link";
import { cheaperAlternatives, monthlyCost, SAME_TIER_GAP, type CostModel, type Workload } from "./cost-math";
import { money, rmb } from "./cost-format";

const NONE = "none";

interface CostCalculatorProps {
  models: CostModel[];
  defaultSlugs: string[];
}

function NumberField(props: {
  id: string;
  label: string;
  hint: string;
  value: number;
  onChange: (v: number) => void;
  max?: number;
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={props.id}>{props.label}</Label>
      <Input
        id={props.id}
        type="number"
        inputMode="numeric"
        min={0}
        max={props.max}
        value={Number.isFinite(props.value) ? props.value : 0}
        onChange={(e) => props.onChange(Math.max(0, Number(e.target.value) || 0))}
      />
      <p className="text-xs text-muted-foreground">{props.hint}</p>
    </div>
  );
}

export function CostCalculator({ models, defaultSlugs }: CostCalculatorProps) {
  const [requests, setRequests] = useState(10000);
  const [inputTokens, setInputTokens] = useState(2000);
  const [outputTokens, setOutputTokens] = useState(500);
  const [cachePct, setCachePct] = useState(0);
  const [picked, setPicked] = useState<string[]>(() => [...defaultSlugs, NONE, NONE, NONE].slice(0, 3));

  const bySlug = useMemo(() => new Map(models.map((m) => [m.slug, m])), [models]);
  const workload: Workload = {
    requestsPerMonth: requests,
    inputTokens,
    outputTokens,
    cacheHitRate: Math.min(cachePct, 100) / 100,
  };
  const selected = picked.map((s) => bySlug.get(s)).filter((m): m is CostModel => Boolean(m));
  const rows = selected.map((m) => ({ model: m, cost: monthlyCost(m, workload) }));
  const baseline = [...rows].sort((a, b) => b.cost.total - a.cost.total)[0]?.model;
  const alternatives = baseline ? cheaperAlternatives(baseline, models, workload) : [];

  return (
    <div className="space-y-8">
      <section className="grid gap-4 rounded-lg border border-border/60 p-4 sm:grid-cols-2 lg:grid-cols-4">
        <NumberField id="requests" label="每月请求数" hint="一次 API 调用算一次" value={requests} onChange={setRequests} />
        <NumberField id="input" label="平均输入 token" hint="提示词 + 上下文，中文约 1 字 1 token" value={inputTokens} onChange={setInputTokens} />
        <NumberField id="output" label="平均输出 token" hint="模型回答长度；推理模型的思考也算输出" value={outputTokens} onChange={setOutputTokens} />
        <NumberField id="cache" label="缓存命中率（%）" hint="不用缓存填 0；没有缓存价的模型按普通输入算" value={cachePct} onChange={setCachePct} max={100} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold text-foreground">选 1–3 个模型</h2>
        <div className="grid gap-3 sm:grid-cols-3">
          {picked.map((slug, i) => (
            <Select
              key={i}
              value={slug}
              onValueChange={(v) => setPicked((prev) => prev.map((p, j) => (j === i ? v : p)))}
            >
              <SelectTrigger className="w-full" aria-label={`模型 ${i + 1}`}>
                <SelectValue placeholder="不选" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value={NONE}>不选</SelectItem>
                {models.map((m) => (
                  <SelectItem key={m.slug} value={m.slug}>
                    {m.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ))}
        </div>
      </section>

      {rows.length > 0 && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">每月费用</h2>
          <div className="overflow-x-auto rounded-lg border border-border/60">
            <table className="w-full text-sm">
              <thead className="bg-muted/30 text-xs text-muted-foreground">
                <tr>
                  <th className="px-3 py-2 text-left font-medium">模型</th>
                  <th className="px-3 py-2 text-right font-medium">输入</th>
                  <th className="px-3 py-2 text-right font-medium">输出</th>
                  <th className="px-3 py-2 text-right font-medium">每月合计</th>
                  <th className="px-3 py-2 text-left font-medium">平台额度 / 开通（需核对型号）</th>
                </tr>
              </thead>
              <tbody>
                {rows.map(({ model, cost }) => (
                  <tr key={model.slug} className="border-t border-border/40 align-top">
                    <td className="px-3 py-2.5">
                      <Link prefetch={false} href={`/models/${model.slug}`} className="font-medium text-foreground underline-offset-4 hover:underline">
                        {model.name}
                      </Link>
                      <div className="text-xs text-muted-foreground">每次约 {money(cost.perRequest)}</div>
                    </td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums">{money(cost.input)}</td>
                    <td className="px-3 py-2.5 text-right font-mono text-xs tabular-nums">{money(cost.output)}</td>
                    <td className="px-3 py-2.5 text-right font-mono tabular-nums">
                      <div className="font-medium text-foreground">{money(cost.total)}</div>
                      <div className="text-xs text-muted-foreground">约 {rmb(cost.total)}</div>
                    </td>
                    <td className="space-y-1 px-3 py-2.5 text-xs text-muted-foreground">
                      {model.freeTier && <div>{model.freeTier.provider}：{model.freeTier.quotaAmount}</div>}
                      {model.trial && (
                        <div className="flex items-center gap-1.5">
                          <OutboundLink
                            href={model.trial.href}
                            source="cost_calculator"
                            provider={model.trial.provider}
                            item={model.slug}
                            isAffiliate={model.trial.isAffiliate}
                          >
                            {model.trial.label}
                          </OutboundLink>
                          {model.trial.isAffiliate && <AffiliateBadge />}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {baseline && (
        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-foreground">同档更省钱的选择</h2>
          <p className="text-sm text-muted-foreground">
            以 {baseline.name} 为基准，列出综合分不低于它 {SAME_TIER_GAP} 分以内、按同样用量每月更便宜的模型。
          </p>
          {alternatives.length > 0 ? (
            <ol className="divide-y divide-border/40 rounded-lg border border-border/60 text-sm">
              {alternatives.map(({ model, cost, saving }) => (
                <li key={model.slug} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
                  <Link prefetch={false} href={`/models/${model.slug}`} className="text-foreground underline-offset-4 hover:underline">
                    {model.name}
                    <span className="pl-2 text-xs text-muted-foreground">综合分 {model.score?.toFixed(1)}</span>
                  </Link>
                  <span className="font-mono text-xs tabular-nums text-muted-foreground">
                    {money(cost)}（约 {rmb(cost)}）· 省 {Math.round(saving * 100)}%
                  </span>
                </li>
              ))}
            </ol>
          ) : (
            <p className="rounded-lg border border-dashed border-border/60 px-4 py-4 text-sm text-muted-foreground">
              {baseline.score === null
                ? `${baseline.name} 没有综合分，没法判断同档模型。`
                : `没有比 ${baseline.name} 更便宜的同档模型，它已经是这一档里最省钱的。`}
            </p>
          )}
        </section>
      )}
    </div>
  );
}
