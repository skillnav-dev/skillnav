# XTEM 中转站站内入口设计

XTEM（xtemapi.com）是 SkillNav 运营方自营的 AI API 中转站。本文规定它在 SkillNav 上的入口位置、标注与上线条件。代码已就位，默认关闭；设置构建变量 `NEXT_PUBLIC_XTEM_ENTRY=on` 后才出现。

## 1. 定位

SkillNav 的模型页承接「要找一个能用的模型 API」的流量。XTEM 是这类用户在免费额度用完、或需要一个 Key 同时调多家国产模型时的付费选项。入口按「自营」标注，与推广链接分开，不进入任何排名、推荐或对比结论。

## 2. 入口位置

| 优先级 | 位置 | 时机 | 状态 |
|------|------|------|------|
| 1 | `/models/free` 全部免费额度表之后 | 用户看完免费额度、准备选平台时 | 已实现（`source=models_free`） |
| 2 | `/tools/cost-calculator` 计算器结果之后 | 用户算完月费、在比价时 | 已实现（`source=cost_calculator`） |
| 3 | `/models/providers/[provider]` 「怎么开通」区块之后，仅国产厂商 | 用户已决定用某家国产模型 | 待实现，看 1、2 的点击再定 |
| 4 | `FreeApiCta`（MCP 详情、文章页） | 内容流量 | 不做：这里放第三方免费额度更合适，混入自营会降低可信度 |
| 5 | `/models/leaderboard`、`/models/compare`、`/models/best` | 排名类页面 | 不做：与「推广不影响排名」的承诺冲突 |

## 3. 标注与文案

- 卡片标「自营」，底部写「SkillNav 运营方自营，不参与本页排序」并链到 `/about/affiliate`。
- `/about/affiliate`（中英两版）在开启后自动出现「自营产品」一节。
- 卡片文案在 `src/data/owned-products.ts`。当前文案「一个 Key 调国内主流模型，同时支持 OpenAI 和 Anthropic 两种接口格式」以及「国内直连」「按量计费」两个标签，开启前须由运营方对照 XTEM 实际产品逐条确认。
- 点击事件 `owned_outbound_click`，provider=`xtem`，写入 `outbound_clicks`，可与推广点击分开统计。

## 4. 上线前提

1. 上游条款允许转售（机会池记录为待核实假设）。
2. XTEM 官网可注册、可付费、价格页公开。
3. 卡片文案逐条核对。
4. 在 GitHub 仓库 Settings → Variables 新建 `NEXT_PUBLIC_XTEM_ENTRY`，值为 `on`，再触发一次部署（`deploy.yml` 已读取该变量）。关闭时删掉变量或改为其他值并重新部署。

## 5. 判据

- 成功：开启 30 天内，两个入口的 `owned_outbound_click` 合计带来可在 XTEM 后台对上的注册。
- 失效：开启 30 天点击为 0，或用户反馈认为自营入口影响了推荐的可信度。出现失效时关闭变量，入口即刻消失。
