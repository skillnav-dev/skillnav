import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import {
  ModelsWorkbench,
  type ModelPricingItem,
} from "@/components/models/models-workbench";
import modelsPricingData from "@/data/models-pricing.json";
import { getFreeTokenItems } from "@/data/free-tokens";

export const metadata: Metadata = {
  title: "模型价格与免费额度",
  description:
    "主流大模型 API 输入输出单价、上下文窗口每日自动同步对比，以及常青免费 Token 额度入口汇总。",
};

export default function ModelsPage() {
  const models = (modelsPricingData.models ?? []) as ModelPricingItem[];
  const freeItems = getFreeTokenItems();

  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "模型", href: "/models" },
        ]}
      />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <div className="mb-6">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            模型价格与免费额度
          </h1>
        </div>
        <ModelsWorkbench
          models={models}
          updatedAt={modelsPricingData.updatedAt}
          freeItems={freeItems}
        />
      </div>
    </>
  );
}
