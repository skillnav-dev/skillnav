import Link from "next/link";
import type { BestRow } from "@/data/model-best-ranking";
import { getModelAvailability } from "@/data/model-compare";
import { getProviderByModelProvider } from "@/data/model-providers";

/** Where each alternative can be used from mainland China, with its provider price page. */
export function AltAccessList({ rows }: { rows: BestRow[] }) {
  return (
    <ul className="divide-y divide-border/40 rounded-lg border border-border/60 text-sm">
      {rows.map(({ model }) => {
        const provider = getProviderByModelProvider(model.providerSlug);
        return (
          <li key={model.slug} className="flex flex-wrap items-center justify-between gap-2 px-4 py-2.5">
            <div className="space-y-0.5">
              <Link href={`/models/${model.slug}`} className="text-foreground underline-offset-4 hover:underline">
                {model.name}
              </Link>
              <p className="text-xs text-muted-foreground">{getModelAvailability(model)}</p>
            </div>
            {provider && (
              <Link
                href={`/models/providers/${provider.slug}`}
                className="text-xs text-foreground underline-offset-4 hover:underline"
              >
                {provider.shortName} API 价格 →
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
