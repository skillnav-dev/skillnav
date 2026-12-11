#!/usr/bin/env node

/**
 * One-time script: Insert the editorial article on OpenRouter's
 * "State of AI 2026" report (model-selection angle, multi-source summary).
 *
 * Usage:
 *   node scripts/create-openrouter-2026-article.mjs --dry-run   # Preview only
 *   node scripts/create-openrouter-2026-article.mjs             # Insert as draft
 *   node scripts/create-openrouter-2026-article.mjs --publish   # Insert as published
 */

import dotenv from "dotenv";
dotenv.config({ path: ".env.local" });
dotenv.config();
import { createAdminClient } from "./lib/supabase-admin.mjs";
import { createLogger } from "./lib/logger.mjs";
import { validateEnv } from "./lib/validate-env.mjs";

const log = createLogger("openrouter-2026");

const slug = "openrouter-state-of-ai-2026-model-selection";
const title =
  "Spend Goes to Claude, Tokens Go to Chinese Open Weights: Reading OpenRouter's State of AI 2026";
const titleZh =
  "钱都花在 Claude 上，token 都跑在国产开源上：读 OpenRouter 2026 年度报告";
const summary =
  "What OpenRouter's State of AI 2026 report means for choosing models and APIs: open-weight models run 78% of tokens while closed models take nearly three-quarters of spend, and caching drove the biggest share of an 84% price drop.";
const summaryZh =
  "OpenRouter 2026 年度报告里跟选模型最相关的部分：开源权重模型跑了 78% 的 token，闭源模型拿走近四分之三的花费；均价降了 84%，最大一块来自缓存。附几家海外解读和 HN 讨论。";

const contentZh = `> OpenRouter 发布了《State of AI 2026》年度报告，数据覆盖 2025 年 12 月到 2026 年 11 月 30 日，共 3.13 千万亿（3.13 quadrillion）个 token、2090 亿次请求。我们没有整篇翻译，只挑出跟「选模型、选 API」直接相关的部分，加上几家海外解读和 Hacker News 上的讨论。原报告见文末链接。

报告里最值得选模型的人看的，是一组看似矛盾的数字：开源权重模型在 11 月下旬已经处理了 78% 的 token，可将近四分之三的钱仍然付给了闭源模型；花钱最多的单个模型是 Claude Opus 5.5，而用量最大的开源实验室大多在中国。与此同时，每百万付费 token 的均价从 1 月初到 11 月下旬降了 84%，降幅里最大的一块来自缓存，而不是厂商调价。

需要先说明一点：这些都是 OpenRouter 一家平台的数据，直连 Anthropic、OpenAI 或国内厂商 API 的用量不在里面。

## 一、花钱和用量，其实是两个市场

**用量在开源。** 开源权重模型的 token 份额从 2025 年 12 月 1 日当周的 31%，涨到 2026 年 11 月 23 日当周的 78%。

**花钱在闭源。** 报告原话是，闭源模型「仍然拿走 OpenRouter 上近四分之三的花费」。

- 11 月，Claude Opus 5.5 是全平台花费第一的模型，占 14%。
- 在花费最大的任务类别「软件实现」里（10 月 1 日至 11 月 30 日），Opus 5.5 只占 3.5% 的 token，却占了 27% 的花费。
- 在四家闭源前沿实验室的花费里，Anthropic 6 月占 68%，9 月跌到 40%，和 OpenAI 的 39% 几乎打平；10 月 Opus 5.5 发布后回到 52%。Opus 5.5 标价每百万输入 4 美元、输出 20 美元，不到 OpenAI GPT-6 Astra（10 美元 / 50 美元）的一半，10 月它一个模型就拿下四家花费的 23%。
- Google 在追：11 月 9 日当周占四家花费的 19%，两周后到 34%，其中 Gemini 4 Neon 一个模型占 12%。

**开源这边，中国实验室占大头。** 按 token 计的前十大开源实验室里有 7 家在中国，合计占开源 token 的 83%（全周期），最近 8 周升到 87%。DeepSeek 一家就占开源 token 的 46%、开源花费的 31%；11 月 9 日当周，DeepSeek V4.1 Flash 1017 一个模型就处理了近一半的开源 token。

有两个容易说错的地方：

- **开源不等于便宜。** 月之暗面（Moonshot AI）只占开源 token 的 4%，却拿到开源花费的 21%。10 月 Kimi K3 每百万 token 的综合有效价格是 0.66 美元，比 OpenAI GPT-6.1 Sol 的 0.53 美元还贵。报告原话：「认为所有开源权重模型都便宜，是一种误解。」
- **国产不等于开源。** 报告把阿里的 Qwen3.6 Plus 列为闭源发布。

## 二、均价降了 84%，功劳怎么分

2026 年 1 月第一个完整周，每百万付费 token 的综合均价是 0.88 美元；到 11 月 23 日当周，降到 0.14 美元，降幅 84%。报告把这个降幅拆成几块：

- **提示缓存：33 个百分点。** 付费输入里走缓存的比例从 28% 涨到 85%。
- **流量迁往开源权重模型：28 个百分点。**
- **流量结构更偏输入：16 个百分点。**
- **新模型以更低价格上线：只有 3 个百分点。**

四项合计 80 个百分点，剩下的部分报告没有单独量化。所以准确的说法是：缓存是最大的单项，但不到一半，迁往开源紧随其后。

缓存为什么这么重要？报告说，一个未缓存的输入 token 平均价格接近缓存 token 的 8 倍，输出 token 是 28 倍。而 agent 的流量几乎全是输入：10 月 agent 用量里 99% 是输入 token，平均每次请求 86,200 个 token，被归为人类使用的 API key 只有约 3,500 个。agent 类 key 的缓存命中率从 55%（2025 年 12 月 1 日当周）升到 91%（2026 年 11 月 9 日当周），人类 key 只是从 20% 到 27%。报告的结论很直接：agent 缓存最终是比任何一次标价下调都更大的成本杠杆。

顺带一提，agent 已经是主角：到 11 月，agent 类 key 发出的 token 占 79%，2025 年 12 月只有 19%。

## 三、对选模型、选 API 的启示（以下是 SkillNav 的看法）

1. **分档用模型。** 报告的数据说明大家已经在这么做：量大的活交给够用的便宜模型，关键的活才付高价。可以先把自己的任务分成「量大、可容错」和「量小、要求高」两类，再分别选模型。
2. **比「做完一件事花多少钱」，别只比单价表。** Kimi K3 的例子说明开源模型也可能更贵；同一个模型在不同提供商那里价格也差很多，比如 DeepSeek V4.1 Flash 在 10 月 31 日到 11 月 30 日之间，各提供商的有效价格从每百万 token 0.0064 美元到 0.107 美元不等，差了近 17 倍。
3. **先把缓存用好，再去比价。** 系统提示和工具定义尽量保持稳定、放在前面，让重复的上下文能命中缓存。Hacker News 上也有开发者提醒，在多家提供商之间来回切换会打断缓存，反而更贵。
4. **让换模型变成改一行配置。** 10 月有 82% 的 token 流向上线不到三个月的模型，付费账户平均用的模型数从 3.2 个增到 4.6 个；同时约 60% 的组织仍有一个「主力模型」。
5. **别把这份报告当全市场。** 它只反映 OpenRouter 的流量。

## 四、其他人怎么看

- **SaaStr（Jason Lemkin）**：付费 token 涨了 52 倍、花费只涨 8.4 倍，按 token 或调用计价的产品要准备被客户压价；买家把大量的活交给能胜任的最便宜模型，重要的活才付高价；产品背后的模型明年可能换好几次，换模型应该只是改配置；建议每周盯缓存命中率。[原文](https://www.saastr.com/tokens-up-52x-spend-up-just-8-4x-5-big-learnings-from-the-latest-openrouter-ai-report/)
- **i10x**：token 增长会高估真实需求的增长；建议按「完成一个任务的成本」比较模型，而不是看标价；同样提醒 OpenRouter 不等于全市场。[原文](https://i10x.ai/news/openrouter-state-of-ai-2026-agents-79-percent-tokens-caching-open-weight)
- **Unite.AI**：用量暴涨而单价下跌，花费能不能追上用量，是报告留下的关键商业问题；文章认为 10 月起花费走平，可能是预算收紧，也可能是需求流向了便宜模型。[原文](https://www.unite.ai/openrouter-reports-25-fold-token-growth-as-agent-use-surges/)
- **Glonce**：25 倍首先是 OpenRouter 自己的增长，不一定代表全市场；token 份额和花费份额的落差才是最有用的发现，排行榜其实描述的是两个市场。[原文](https://glonce.com/openrouter-s-state-of-ai-2026-agent-keys/)
- **Hacker News 讨论**：有人提醒 OpenRouter 只是整个市场的一扇小窗，大部分流量仍直连 Anthropic 和 OpenAI；有人认为最大的隐性成本是切换提供商时打断了缓存；也有人说订阅制往往比 API 便宜，只看 API 数据会高估花费（评论者自己的说法）。[讨论串](https://news.ycombinator.com/item?id=50810899)

## 来源

- OpenRouter《State of AI 2026》原报告：[openrouter.ai/state-of-ai/2026](https://openrouter.ai/state-of-ai/2026)（数据截至 2026-11-30）
- 文中数字均来自原报告；第三部分是 SkillNav 的看法，第四部分是各方观点摘要，不代表 OpenRouter。
`;

const content = `## Summary

OpenRouter's State of AI 2026 report covers 3.13 quadrillion tokens and 209 billion requests from December 2025 through November 2026. This SkillNav editorial piece picks out what matters for choosing models and APIs: open-weight models handled 78% of tokens by the week of November 23, while closed-weight models still take nearly three-quarters of spend; Claude Opus 5.5 led all models in November spend at 14%; and the 84% drop in the average price per million paid tokens came mostly from prompt caching (33 points) and the shift to open-weight models (28 points), with new cheaper models contributing just 3 points.

Source: [OpenRouter, State of AI 2026](https://openrouter.ai/state-of-ai/2026). The full article is in Chinese.`;

async function main() {
  const dryRun = process.argv.includes("--dry-run");
  const publish = process.argv.includes("--publish");
  if (!dryRun) {
    validateEnv(["NEXT_PUBLIC_SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY"]);
  }

  const now = new Date().toISOString();

  const record = {
    slug,
    title,
    title_zh: titleZh,
    summary,
    summary_zh: summaryZh,
    content,
    content_zh: contentZh,
    source: "manual",
    source_url: `https://skillnav.dev/articles/${slug}`,
    article_type: "analysis",
    content_tier: "editorial",
    reading_time: Math.max(1, Math.ceil(contentZh.length / 1500)),
    relevance_score: 5,
    status: publish ? "published" : "draft",
    published_at: now,
  };

  if (dryRun) {
    log.info("[DRY RUN] Would insert article:");
    log.info(`  Title: ${record.title_zh}`);
    log.info(`  Slug: ${record.slug}`);
    log.info(`  Type: ${record.article_type}`);
    log.info(`  Tier: ${record.content_tier}`);
    log.info(`  Status: ${record.status}`);
    log.info(`  Content length: ${contentZh.length} chars`);
    log.info(`  Reading time: ${record.reading_time} min`);
    log.info("\n--- Content preview (first 800 chars) ---");
    log.info(contentZh.slice(0, 800));
    log.done();
    return;
  }

  const supabase = createAdminClient();
  const { error: insertErr } = await supabase
    .from("articles")
    .upsert(record, { onConflict: "source_url", ignoreDuplicates: false });

  if (insertErr) {
    log.error(`Failed to insert article: ${insertErr.message}`);
    process.exit(1);
  }
  log.success(`Article inserted as ${record.status}: "${titleZh}"`);
  log.info(`Slug: ${slug}`);
  log.info(`URL: /articles/${slug}`);

  log.done();
}

main().catch((e) => {
  log.error(e.message);
  process.exit(1);
});
