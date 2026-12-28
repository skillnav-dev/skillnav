"use client";

import Link from "next/link";
import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type WindowData = {
  from: string;
  to: string;
  compared: number;
  changes: { id: string; prices: number[] }[];
};
const presets = [
  ["示例用量", "100", "20"],
  ["长文阅读", "100", "2"],
  ["长文生成", "20", "20"],
];
function usd(n: number) {
  return "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 5 });
}

export function PriceImpact({ point, week }: {
  point: WindowData;
  week: { date: string; count: number }[];
}) {
  const [index, select] = useState(0);
  const [input, setInput] = useState("100");
  const [output, setOutput] = useState("20");
  const row = point.changes[index];
  const [a,b,c,d] = row?.prices ?? [0,0,0,0];
  const before = +input * a + +output * b;
  const after = +input * c + +output * d;
  const valid = input !== "" && output !== "" && +input >= 0 && +output >= 0 && Number.isFinite(before + after);
  const diff = after - before;
  const peak = Math.max(1,...week.map(w => w.count));

  return (
    <section className="mt-6 min-w-0 space-y-4" aria-label="历史报价试算">
      {row && <>
        <h2 className="text-xl font-semibold">同样的用量，月费差多少？</h2>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2">
          <div className="min-w-0 space-y-4 rounded-2xl border p-4 sm:p-5">
            <label className="block text-sm font-medium">模型与版本
              <select className="mt-2 block h-11 w-full min-w-0 max-w-full rounded-lg border bg-background px-2 text-base"
                value={index} onChange={e => select(Number(e.target.value))}>
                {point.changes.map((m,i) => <option key={m.id} value={i}>{m.id.split("/").at(-1)}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-3">
              <label className="min-w-0 text-sm">月输入（百万 Token）
                <Input type="number" inputMode="decimal" min="0" step="any" className="mt-2 h-11" value={input} onChange={e => setInput(e.target.value)} />
              </label>
              <label className="min-w-0 text-sm">月输出（百万 Token）
                <Input type="number" inputMode="decimal" min="0" step="any" className="mt-2 h-11" value={output} onChange={e => setOutput(e.target.value)} />
              </label>
            </div>
            <div className="flex flex-wrap gap-1">
              {presets.map(([label,x,y]) => (
                <Button key={label} size="sm" className="h-10 px-2 text-xs"
                  variant={input === x && output === y ? "secondary" : "outline"}
                  aria-pressed={input === x && output === y}
                  onClick={() => { setInput(x); setOutput(y); }}>{label}</Button>
              ))}
            </div>
          </div>
          <div className="min-w-0 space-y-3 rounded-2xl bg-teal-950 p-5 text-teal-50 tabular-nums [overflow-wrap:anywhere]" aria-live="polite">
            <div className="text-xs text-teal-100">{row.id}</div>
            <p className={diff > 0 ? "text-2xl font-semibold text-orange-200" : "text-2xl font-semibold text-lime-200"}>
              {!valid ? "请填写非负用量" : Math.abs(diff) < 0.000005 ? "月费基本持平" : (diff > 0 ? "每月多付 " : "每月少付 ") + usd(Math.abs(diff))}
            </p>
            <div className="text-sm">每百万 Token（美元）<br />输入 ${a} → ${c}　输出 ${b} → ${d}</div>
            {valid && [[point.from,usd(before)],[point.to,usd(after)]].map(([date,value]) =>
              <div key={date} className="flex flex-wrap justify-between gap-2 border-t border-white/20 pt-2 text-sm"><span>{date}</span><b>{value}</b></div>)}
            <a href={`https://openrouter.ai/${row.id}`} className="inline-block py-1 text-sm underline underline-offset-4">核对 OpenRouter 当前报价 ↗</a>
          </div>
        </div>
        <p className="text-xs leading-5 text-muted-foreground">按两次历史报价估算，仅在本机计算。未计缓存、阶梯优惠和其他费用。实际账单以渠道为准。<Link prefetch={false} className="underline" href="/tools/cost-calculator">比较多个模型</Link></p>
      </>}
      <div className="rounded-2xl border p-4">
        <h2 className="font-semibold">近期有多少条报价变化？</h2>
        <div className="mt-4 flex items-end gap-1">
          {week.map(({date,count}) => <div key={date} className="min-w-0 flex-1 text-center text-xs tabular-nums">
            <b>{count}</b>
            <svg viewBox="0 0 20 40" className="mx-auto my-1 h-14 w-full" preserveAspectRatio="none" aria-hidden>
              <rect x="2" width="16" rx="1" y={40-40*count/peak} height={40*count/peak} className={date === point.to ? "fill-teal-600" : "fill-teal-600/35"} />
            </svg>
            {date.slice(5).replace("-","/")}
          </div>)}
        </div>
        <p className="mt-4 text-xs leading-5 text-muted-foreground">OpenRouter · {point.from} 至 {point.to} 可比 {point.compared} 条。按完整 ID 对比相邻日期的输入、输出单价，批处理和 TEE 单列。新增、移出和按次计费不计入，渠道报价变化不代表厂商调价。</p>
      </div>
    </section>
  );
}
