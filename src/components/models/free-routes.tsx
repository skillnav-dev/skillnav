import { DestinationLink } from "@/components/shared/destination-link";
import Link from "next/link";
import pricing from "@/data/models-pricing.json";

export function FreeRoutes() {
  const routes = pricing.models.filter(m => m.isFree);
  return (
    <div className="mx-auto max-w-3xl space-y-5 px-4 py-10">
      <Link prefetch={false} href="/models/best" className="text-sm underline">返回按任务选模型</Link>
      <h1 className="text-2xl font-semibold">哪些模型有免费 API 版本？</h1>
      <p>OpenRouter · {pricing.updatedAt.slice(0, 10)} 快照 · {routes.length} 条</p>
      <p className="text-sm text-muted-foreground">仅列完整 ID 对应的零价版本。保留 :free 后缀，去掉后缀可能产生费用。使用前核对地区、限流和账户条件。</p>
      {routes.map(m => (
        <article className="space-y-2 rounded-xl border p-5" key={m.id}>
          <h2 className="font-semibold">{m.name}</h2>
          <code className="block break-all text-sm">{m.id}</code>
          <a className="inline-block py-2 text-sm underline" href={m.url}>到 OpenRouter 核对当前报价 ↗</a>
        </article>
      ))}
      {!routes.length && <p>本次没有核实到零价版本。</p>}
      <p>想用厂商赠送的额度？<DestinationLink href="/models/free" className="underline">查看平台额度与限期试用</DestinationLink></p>
    </div>
  );
}
