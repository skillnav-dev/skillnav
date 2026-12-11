import { leaderboardData, type CatalogModel } from "@/data/model-catalog";
import { getComparePairsForModel, getModelAvailability } from "@/data/model-compare";
import { getProviderByModelProvider } from "@/data/model-providers";
import {
  describeModel,
  formatContext,
  formatRmb,
  formatUsd,
} from "@/components/models/model-detail/model-text";
import { siteConfig } from "@/lib/constants";

/** Third-party data sources with their licenses, for attribution in mirrors and JSON. */
export const MODEL_DATA_SOURCES = leaderboardData.dataSources;

export const MODEL_DATA_ATTRIBUTION =
  "Scores: Epoch AI and LMArena (CC BY 4.0), aggregated by SkillNav. Prices: OpenRouter public API. Editorial text: SkillNav.";

const rankedCount = leaderboardData.models.filter((m) => m.rank !== null).length;

export function modelPageUrl(slug: string): string {
  return `${siteConfig.url}/models/${slug}`;
}

export function modelMarkdownUrl(slug: string): string {
  return `${siteConfig.url}/md/models/${slug}`;
}

/** Plain Markdown version of a model detail page, for AI search and agents. */
export function modelToMarkdown(model: CatalogModel, updatedAt: string): string {
  const lines: string[] = [];
  lines.push(`# ${model.name} API 价格、上下文与评测成绩`, "");
  lines.push(`> ${describeModel(model, rankedCount)}`, "");
  lines.push(`- 网页版：${modelPageUrl(model.slug)}`);
  lines.push(`- 数据更新：${updatedAt.slice(0, 10)}`, "");

  lines.push("## 基本信息", "");
  lines.push(`- 厂商：${model.organization}`);
  if (model.releaseDate) lines.push(`- 发布日期：${model.releaseDate}`);
  if (model.isOpen !== null) lines.push(`- 开源权重：${model.isOpen ? "是" : "否"}`);
  lines.push(`- 国内可用性：${getModelAvailability(model)}`, "");

  const p = model.pricing;
  if (p) {
    lines.push("## 价格（每百万 token）", "");
    lines.push("| 计费方式 | 输入 | 输出 | 缓存读取 | 上下文 |");
    lines.push("| --- | --- | --- | --- | --- |");
    for (const row of [p, ...model.variants]) {
      const cache = row.cacheRead === null ? "—" : formatUsd(row.cacheRead);
      lines.push(
        `| ${row.id} | ${formatUsd(row.prompt)}（${formatRmb(row.prompt)}） | ${formatUsd(row.completion)}（${formatRmb(row.completion)}） | ${cache} | ${formatContext(row.contextLength)} |`,
      );
    }
    lines.push("", "价格来自 OpenRouter 公开 API，人民币按固定汇率折算，官方人民币价格可能不同。", "");
  }

  const lb = model.leaderboard;
  if (lb) {
    lines.push("## 评测成绩", "");
    if (lb.rank) lines.push(`SkillNav 综合榜第 ${lb.rank} 名（共 ${rankedCount} 个），综合分 ${lb.score.toFixed(1)}。`, "");
    lines.push("| 领域 | 分数 | 评测数 |", "| --- | --- | --- |");
    for (const d of leaderboardData.domains) {
      const s = lb.domains[d.id];
      if (s) lines.push(`| ${d.label} | ${s.score.toFixed(1)} | ${s.evals} |`);
    }
    lines.push("");
  }

  const pairs = getComparePairsForModel(model.slug);
  const provider = getProviderByModelProvider(model.providerSlug);
  if (pairs.length > 0 || provider) {
    lines.push("## 相关页面", "");
    if (provider) {
      lines.push(`- [${provider.shortName} API 价格](${siteConfig.url}/models/providers/${provider.slug})`);
    }
    for (const pair of pairs) {
      lines.push(`- [${pair.a.name} 和 ${pair.b.name} 对比](${siteConfig.url}/models/compare/${pair.slug})：${pair.config.verdict}`);
    }
    lines.push("");
  }

  lines.push("## 数据来源与许可", "");
  for (const src of MODEL_DATA_SOURCES) lines.push(`- [${src.name}](${src.url})：${src.license}`);
  lines.push(`- 汇总与中文整理：[SkillNav](${siteConfig.url})，引用请注明来源并链接网页版。`, "");

  return lines.join("\n");
}
