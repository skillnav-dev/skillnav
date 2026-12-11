import type { CatalogModel } from "@/data/model-catalog";
import type { ModelComparePairConfig } from "@/data/model-compare-pairs";

/** Hand-written conclusion plus "pick A if / pick B if". */
export function CompareVerdict({
  a,
  b,
  config,
  facts,
}: {
  a: CatalogModel;
  b: CatalogModel;
  config: ModelComparePairConfig;
  facts: string[];
}) {
  return (
    <section className="space-y-4">
      <div className="rounded-lg border border-primary/30 bg-primary/5 px-4 py-3">
        <div className="text-xs font-medium text-primary">一句话结论</div>
        <p className="mt-1 text-sm leading-relaxed text-foreground">{config.verdict}</p>
      </div>
      <div className="grid gap-3 md:grid-cols-2">
        {[
          { model: a, text: config.pickA },
          { model: b, text: config.pickB },
        ].map(({ model, text }) => (
          <div key={model.slug} className="rounded-lg border border-border/60 px-4 py-3">
            <div className="text-sm font-medium text-foreground">适合选 {model.name} 的情况</div>
            <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{text}</p>
          </div>
        ))}
      </div>
      {facts.length > 0 && (
        <div className="space-y-2">
          <h2 className="text-lg font-semibold text-foreground">数据上的差别</h2>
          <ul className="list-disc space-y-1 pl-5 text-sm leading-relaxed text-muted-foreground">
            {facts.map((f) => (
              <li key={f}>{f}</li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-xs text-muted-foreground">
        结论由 SkillNav 编辑根据 <span className="font-mono tabular-nums">{config.reviewedAt}</span>{" "}
        的数据撰写；下方数字随每日同步更新，如有出入以数字为准。
      </p>
    </section>
  );
}
