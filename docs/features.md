# 功能全景清单

[接手规则](../AGENTS.md) · 本表记录实现和历史里程碑。状态沿用记录时的口径，shipped 不能单独证明已验收或当前线上可用。产品取舍按编号查决策行。

编号修订（2026-12-26）：“模型页和资讯互链”沿用 MOD-10（db316af3）。“推广计划登记表与自营入口”（a8baf5a1）从重号 MOD-10 改为 MOD-12。追溯旧记录时同时核对名称。

## 内容板块

| ID | 功能 | 状态 | 说明 |
|----|------|------|------|
| SKL-01 | Skills 列表 + 详情页 | wip | 2026-10-31 起清空重建（ADR-009）：仅保留 S 级，其余下架待按严格标准重新上架；未发布条目详情页 404。2026-12-25 起 17 个重复的旧地址 `anthropic-<name>` 301 到 `anthropic--<name>`，名单在 `src/data/legacy-skill-slugs.ts` |
| SKL-02 | Skills 中文翻译（name_zh/description_zh） | shipped | LLM 批量翻译 |
| SKL-03 | Skills 标签系统 | shipped | LLM 生成 3-5 标签 |
| SKL-04 | Skills 编辑评论 | shipped | Wirecutter 风格一句话推荐 |
| SKL-05 | Skills 跨 Agent 安装命令 | shipped | 改用 `npx skills add owner/repo --skill <name> -a <agent>`（Claude Code / Codex / Cursor / Gemini CLI / Trae），替换不存在的 `claude skill add` |
| ART-01 | 文章列表 + 详情页 | shipped | 213+ 篇 published，RSS 采集 + 编译翻译 |
| ART-03 | 封面文章（编辑精选） | wip | 三层内容架构：flagship(editorial)/standard(translated)/not-worth。首篇 Vibe Physics 已发布。ADR-003 |
| ART-02 | 文章封面图提取 | shipped | 从 source_url 提取 og:image |
| MCP-01 | MCP 列表 + 详情页 | wip | 2026-10-31 起清空重建（ADR-009）：仅保留 S 级，B 级长尾策略废弃，按白名单重新上架；未发布条目详情页 404 |
| MCP-02 | MCP 工具定义（tools JSONB） | shipped | 从 Smithery API 回填 |
| MCP-03 | MCP 自动分级治理 | deprecated | 定时任务已停用（ADR-009），仅可手动 audit 出报告，不再自动发布 |
| MCP-04 | S-tier 编辑精选 | shipped | 从 A-tier 中精选 + 编辑评论 |
| MCP-05 | 多客户端安装配置 | shipped | 详情页按客户端生成配置（Claude Code / Cursor / VS Code / Codex / Trae / 通义灵码 / CodeBuddy），npx/bunx/pnpm 切换，Cursor 与 Trae 一键导入链接；复制上报 Umami `install-copy` 事件 |
| MCP-06 | 国内网络安装排障 FAQ | shipped | MCP 详情页 FAQ 按启动方式给出 npm / pnpm / bun 镜像、uv / pip 镜像、代理、Node 版本、Windows `cmd /c` 排障，命令可复制，同步进 FAQ JSON-LD。数据在 `src/data/mcp-troubleshooting.ts` |
| CAT-01 | 「SkillNav 精选」收录徽章 | shipped | `/badge/skills/<slug>.svg`、`/badge/mcp/<slug>.svg`，仅已上架条目返回 SVG，其余 404；详情页侧栏一键复制 README Markdown（Umami `badge-copy` 事件） |
| CAT-02 | 权限边界（编辑审核） | shipped | 详情页「权限边界」卡片：读写文件、执行命令、联网、需要密钥 + 风险提示，标注「编辑审核于」日期。AI 初稿由 `scripts/generate-permissions.mjs` 写进 `tool_permissions`（Backfill Data Quality 的 `permissions` 任务，每周三给新条目补稿），在 `/admin/permissions` 审核通过后才公开（RLS 只放行已审核行）。需先执行迁移 `20261101_tool_permissions.sql` |
| CAT-03 | 装机包 /packs | shipped | 6 个场景包（前端、全栈 SaaS、数据分析、运维、内容创作、论文研究），每包 5–6 个已上架条目 + 三步上手教程；一次复制 Claude Code 全部命令或 Cursor 合并后的 mcp.json（Umami `pack-copy`）。数据在 `src/data/packs.ts`，未上架的 slug 渲染时自动剔除 |
| SHOW-01 | AI 作品集 | shipped | 首页精选入口、导航和页脚通往 `/showcase`。首件作品「静读」展示阅读、跟读和手抄实景、创作手记、跟读二维码及无声追字演示，体验链接直达静读官网。 |
| HOME-07 | 首页「按职业发现」 | shipped | 6 个职业 Tab，每个 ≤10 条编辑精选并附推荐理由，数据在 `src/data/roles.ts`，只显示已上架条目 |
| API-01 | 公开查询 API 文档 | shipped | `/docs/api` 中英双语说明页 + `/llms.txt` 的 Public API 一节，同一份数据 `src/data/public-api.ts`；`/api/skill/query` 加 CORS `*`、边缘缓存 5 分钟，并过滤 q 里的 PostgREST 过滤语法字符。限流依赖 Cloudflare 层，未单独实现 |
| WKL-01 | 周刊生成 + 页面 | shipped | 三支柱生成 + DB 数据层 + 列表/详情页 + 首期已发布 |
| LEARN-01 | 学习中心索引 + 概念页 | shipped | 12 概念页全部上线（3 P1 + 9 P2），含可视化图表 + 文章交叉链接 |
| GUIDE-01 | 专栏系列支持 | shipped | series 标签 + 导航组件 + backfill 脚本 + /guides 落地页 |
| GUIDE-02 | 交互式深度指南 | shipped | 11 个独立 HTML 指南（AI 架构/MCP 实战/AI Coding 对比/Prompt 工坊/Agent 模式/RAG vs FT/LLM 选型/Token 计算器/安全护栏/向量数据库/Embedding 维度） |
| GH-01 | GitHub 开源导航页 | shipped | AI Agent 生态项目导航 |
| GROK-01 | Grok Bot 栏目 | shipped | `/grok-bot` 静态精选页（xAI 桌面 Agent）：速览、核心能力、上手步骤、落地场景、与 Skills/MCP 定位对比、教程、FAQ。数据在 `src/data/grok-bot.ts` |
| HN-01 | HN 灵感站导航 | shipped | `/hackeragain` 外链导航页：按品类筛选（视频/书/论文/电影/游戏/地点/工具/产品/播客/维基/目录/评测/博客/代码库）+ 搜索，39 个站点，含 HackerTV、HackerBlogs、hnrepos、HackerPapers、HackerGames、HackerEverything、HackerShow、Hacker Living、HackTok、Y Recombinator、Still Working On It、School of HN、HackerFriction、HackerCinema、HN Atlas、HN Arcade 等。数据在 `src/data/hackeragain-sites.ts`，条目按筛选按钮的品类顺序排列 |
| MOD-01 | 模型详情页 | shipped | `/models/[slug]`：价格表和综合榜合并成一份目录（`src/data/model-catalog.ts`），每个模型一页，含价格（美元+人民币折算）、上下文、分领域评测原始成绩、其它计费方式、调用入口、同厂商与排名相近模型、FAQ JSON-LD。数据随每日模型同步重建；有评测数据的进 sitemap，没有的照常可访问、暂不列入 |
| MOD-02 | 国产厂商 API 价格页 + 推广链接说明 | shipped | `/models/providers/[provider]`：10 家国产厂商（DeepSeek / 通义千问 / 智谱 GLM / Kimi / MiniMax / 豆包 / 文心 ERNIE / 腾讯混元 / 阶跃星辰 / 小米 MiMo）+ 2 个推理平台（硅基流动 / OpenRouter，`kind: "host"`，列平台上热门模型的参考价），配置在 `src/data/model-provider-list.ts`，每页带适合谁 / 不适合谁；新厂商价格靠 `scripts/sync-models.mjs` 的 `PROVIDER_META` 每日同步，未同步到时显示占位说明，开通入口复用 `free-tokens.ts` 的推广链接，标「广告」并带 `rel="sponsored"`；外链点击上报 Umami `model_outbound_click`。`/about/affiliate` 说明推广链接规则 |
| MOD-12 | 推广计划登记表与自营入口 | shipped | `src/data/affiliate-programs.ts` 统一登记推广计划（状态 live / to_apply / applied / to_verify / paused、条款摘要、核对日期），`AFFILIATE_OVERRIDES` 由此派生；`npm run check:affiliate` 校验 id 与链接，`sync-models.yml` 每日运行（不阻塞同步）。`/about/affiliate` 改为从登记表生成名单，补自营、赞助、点击记录、联系方式，新增英文版 `/en/about/affiliate`。自营产品 `src/data/owned-products.ts`（XTEM）默认关闭，`NEXT_PUBLIC_XTEM_ENTRY=on` 时在 `/models/free` 与费用计算器显示「自营」卡片。规范见 `docs/specs/affiliate-ops.md`、`docs/specs/xtem-entry.md` |
| MOD-03 | 免费 API 额度专页 | shipped | `/models/free`：复用 `free-tokens.ts`（去掉只按量付费的条目），按国内 / 海外 / 全球分组，可按限制标签筛选；页首三家推荐、适合谁 / 不适合谁、FAQ JSON-LD；每条带核对日期、数据来源和官方页链接，「去领」走推广链接（标「广告」+ `rel="sponsored"`），点击上报 `model_outbound_click`（tab=free_page）。`/models` 和各厂商价格页有入口，进 sitemap |
| MOD-04 | AI 编程套餐对比页 | shipped | `/models/coding-plans`：Claude、ChatGPT（Codex）、Cursor/Grok Build、GitHub Copilot 与阿里云百炼、Kimi Code、火山方舟（Coding Plan、Agent Plan）、智谱、MiniMax 的编程套餐，页首有入门价从低到高的总表，厂商页和 GLM、Qwen、Claude、OpenAI 专题页复用同一份套餐价，数据手工维护在 `src/data/coding-plans.ts`（每家带官方来源和核对日期，官网没写的标「官网未写明」）。页首按重度 / 轻度 / 只用国产给推荐，页尾变更记录；百炼和智谱接现有推广链接（标「广告」+ `rel="sponsored"`）。改价格时同步更新 `CODING_PLAN_CHANGES` |
| MOD-05 | 按任务选模型页 | shipped | `/models/best` 总入口 + `/models/best/[job]` 15 个任务页（编程、编程性价比、国产编程、写作、网页开发、科研推理、办公、Agent、知识问答、长文本、最便宜、性价比、免费可用、国产、开源）。任务配置和编辑判断在 `src/data/model-best-for.ts`，排序在 `src/data/model-best-ranking.ts`，构建时按综合榜分项 / 单项评测 / 价格重排，结论句由当前排名生成（前两名差距不到 1 分写「没有明确第一」），单项评测或无专项评测的页标「数据不足，仅供参考」。每页前 5 名链到 `/models/[slug]`、适合谁 / 不适合谁、去试用（免费额度推广链接标「广告」+ `rel="sponsored"`）、分数来源和署名、FAQ JSON-LD。`/models` 和综合榜有入口，进 sitemap |
| MOD-06 | 热门模型对比页 | shipped | `/models/compare` 列表 + `/models/compare/[a]-vs-[b]`：首批 38 对热门组合（海外旗舰互比、国产互比、国产 vs 海外），配置和人写结论在 `src/data/model-compare-pairs*.ts`。每页一句话结论、适合选谁、数据差别要点（按当日数据自动生成）、并排价格 / 上下文 / 五领域分 / 免费额度 / 国内可用性、两个「去试用」入口（推广标「广告」+ `rel="sponsored"`，上报 `model_outbound_click`，tab=model_compare）、FAQ JSON-LD。slug 按字母序，反序 URL 在 `next.config.ts` 301 到正序；模型掉出每日同步的组合自动下线。模型详情页有「常见对比」区块。对比组件在 `src/components/models/compare/`，可多模型复用。进 sitemap |
| MOD-08 | API 费用计算器 | shipped | `/tools/cost-calculator`：输入每月请求数、平均输入 / 输出 token、缓存命中率，选 1–3 个模型，纯前端算每月费用（美元 + 人民币，命中缓存的输入按缓存读取价）；以所选最贵模型为基准列出综合分差 3 分以内且更便宜的同档模型和省钱比例；每行显示免费额度、「去试用」（推广标「广告」+ `rel="sponsored"`，tab=cost_calculator）并链到 `/models/[slug]`。价格读模型目录（`models-pricing.json` + 综合榜价格），页面写明价格日期，FAQ JSON-LD。计算在 `src/components/tools/cost-math.ts`。`/models` 有入口，进 sitemap |
| MOD-09 | 国内替代品页 | shipped | `/models/alternatives` 列表 + `/models/alternatives/[name]` 7 页（ChatGPT / Claude / Gemini / GPT API / Cursor / Claude Code / OpenRouter），配置和编辑文字在 `src/data/model-alternatives.ts`。模型类按综合榜实时排国产前 5（Claude 按编程分，GPT API 按每美元综合分且综合分 ≥ 50），结论句由 `model-alternatives-ranking.ts` 按当日数据生成（对照该厂商同指标最强模型、分差和价格比）；复用 `/models/best` 的表格和「去试用」。工具类列人工挑选的编程套餐或国内平台，每项链到厂商页，套餐价格读 `coding-plans*.ts`。每页为什么要替代、适合谁 / 不适合谁、来源署名、FAQ JSON-LD；推广标「广告」+ `rel="sponsored"`。`/models` 有入口，进 sitemap |
| MOD-10 | 模型页和资讯互链 | shipped | `src/lib/model-mentions.ts` 按文章标题（中英）严格匹配模型名：别名必须带版本号、不能被两个模型共用、要落在词边界上（GPT-6 不会配到 GPT-6.2），完整名优先于去掉快照日期的别名。`/models/[slug]` 加「相关资讯」（标题提到该模型的最新 5 篇，一次 Supabase 查询按 worker 缓存）；文章页文末加「文中提到的模型」卡片（最多 4 个，链到模型页）。文章表没有标签列，只用标题 |
| MOD-11 | 大模型月榜 | shipped | `/models/monthly` 列表 + `/models/monthly/[yyyy-mm]`：`scripts/snapshot-monthly-rankings.mjs` 把综合榜前 10 和性价比前 10（综合分 ÷ 3:1 混合单价，综合分 ≥ 55）冻结到 `src/data/monthly-rankings/<月>.json` 并重建 `index.ts`；已冻结的月份默认跳过（`--force` 覆盖），每日同步 workflow 在每月 1 日 UTC 自动跑。页面有自动生成的结论、与上月名次升降、适合谁 / 不适合谁、来源署名、FAQ JSON-LD，以及浏览器端 Canvas 生成的 1080 宽分享长图（含站名、数据日期，点击上报 `monthly_card_download`）。进 sitemap |
| MOD-07 | 模型数据给 AI 读 | shipped | 每个模型详情页有 Markdown 镜像 `/md/models/[slug]`（`src/lib/model-markdown.ts` 生成：价格表、分领域成绩、厂商页和对比页链接、数据来源与许可），详情页 `<link rel="alternate" type="text/markdown">` 指向它，响应带 canonical Link 头；`/api/models` 每个模型带 `pageUrl` / `markdownUrl`，返回带 `attribution` 和 `sources`（Epoch AI、LMArena CC BY 4.0，OpenRouter 价格）；`llms.txt` 加综合榜、模型详情、厂商、任务、对比、免费额度入口 |

## 运营系统

| ID | 功能 | 状态 | 说明 |
|----|------|------|------|
| OPS-01 | RSS 文章双时段同步 | shipped | UTC 22:15 + 10:15，9 个源 |
| OPS-02 | Skills 定期同步 | shipped | Anthropic + curated，周一。ClawHub 源已停用（ADR-007） |
| OPS-03 | MCP 每周候选扫描 | shipped | 2026-11-01 起替代全量同步（ADR-009）：每周一扫描官方 Registry 近 8 天的新仓库，符合标准的插入草稿并把审核清单发到 Slack；审核通过后加入 `scripts/catalog/mcp_servers-whitelist.json` 再发布。全量 `Sync MCP Servers` 改为仅手动 |
| OPS-04 | GitHub 元数据刷新 | shipped | Stars/Forks 日刷新 + 周快照趋势 |
| OPS-05 | 数据回填管线 | shipped | name_zh/tags/desc_zh/editor_comments |
| OPS-06 | 数据质量健康检查 | shipped | 每日 23:45，Job Summary 报告 |
| OPS-07 | 内容治理自动化 | shipped | Skills/Articles/MCP 三路治理 + 软广自动检测（isAdvertorial） |
| OPS-08 | GPT Proxy 超时 + 错误分类 | shipped | 60s 超时，isRetryable 分类 |
| OPS-09 | LLM Circuit Breaker | shipped | 3 次失败→open（切 fallback）→10min cooldown→half-open 探测→close 恢复 |
| OPS-10 | 系列内容回填脚本 | shipped | `backfill-series.mjs`，可复用 |
| OPS-11 | 采集并发锁 | shipped | pipeline_runs 表锁（claimRun duration_s=null），30min 窗口自动跳过 |
| OPS-12 | 源隔离 | shipped | 每个 RSS 源独立 try/catch，单源故障不影响全局 |
| OPS-13 | URL 去重（DB 层） | shipped | source_url_normalized 生成列 + UNIQUE index，DB 层不可能重复 |
| OPS-14 | 健康探针 /api/health | shipped | 查 pipeline_runs 新鲜度，>36h 返回 stale，Better Stack 5min 轮询 |
| OPS-15 | 本地热备 failover | shipped | failover-check.mjs + launchd 每小时检查，>36h 自动本地采集 |

## 前端 & UX

| ID | 功能 | 状态 | 说明 |
|----|------|------|------|
| UI-01 | 首页场景导航 | shipped | 目标搜索、四个常用任务、更多场景、选型、职业推荐、精选、作品和动态 |
| UI-02 | 暗色模式 | shipped | next-themes |
| UI-03 | 移动端适配 | shipped | 响应式 + 触控优化 |
| UI-04 | Admin 后台 | shipped | Skills/Articles/MCP 统一管理。会话为 jose 签名 cookie，所有 server action 与 admin API 统一校验（`check:admin-guards` 在部署前检查） |
| UI-05 | 英文路由（/en/） | shipped | 双语内容 |
| UI-06 | 错误边界（error.tsx） | shipped | 根级 500 错误页，重试 + 返回首页 |

## SEO & 分发

| ID | 功能 | 状态 | 说明 |
|----|------|------|------|
| SEO-01 | Sitemap + robots.txt + canonical | shipped | S/A 级工具 + 文章，B-tier 移除 sitemap + noindex。译文发布满 90 天就不再列入（`src/lib/sitemap-articles.ts`），网页照常打开、可收录；原创文章一直保留。`lastmod` 只写内容真正变化的日期（`src/lib/sitemap-dates.ts`），没有可靠日期的页面不写；模型页取价格或评测变化日，由每日同步记在 `src/data/model-changes.json`（规则见 `scripts/lib/model-changes.mjs`） |
| SEO-02 | JSON-LD 结构化数据 | shipped | 含 MCP FAQ 可见化（JSON-LD + 页面同步） |
| SEO-03 | llms.txt / llms-full.txt | shipped | AI 可读摘要 |
| SEO-04 | Umami + GA + GSC | shipped | 三重分析 |
| SEO-05 | 动态 OG:Image | shipped | 5 个路由级动态生成（Skills/MCP/Articles/Weekly/Learn） |
| SEO-06 | Hidden 文章 301 重定向 | shipped | 避免 404 死链损害站点信任 |
| SEO-07 | 每周流量基线自动采集 | shipped | `traffic-baseline.yml` 每周一拉 Cloudflare Web Analytics（访问/PV）、`outbound_clicks` 表（推广/非推广点击）、GSC（曝光页、提交 sitemap）并推送百度，写入运营手册 §7.5（issue #53） |
| SEO-08 | 文章正文服务端渲染 | shipped | `/articles/[slug]` 正文由 `ArticleBody`（服务端组件）直接输出 HTML，爬虫和不跑 JS 的 AI 抓取器能读到全文；含公式或超过 8 万字的正文仍走客户端加载。robots 不再屏蔽 `/_next/`（Googlebot 渲染需要） |
| SEO-09 | IndexNow 推送 | shipped | `indexnow.yml` 每天 UTC 03:30 把 sitemap 里近 3 天更新的 URL 和主要入口页推给 IndexNow（Bing / ChatGPT 搜索等），手动触发可选全量或只推选型页（`priority`）；同一任务每天给百度推 10 个选型页或专题页，按 `scripts/lib/push-priority.mjs` 轮换；key 文件在 `public/`。sitemap 补上 `/trending`、`/papers`、`/daily` 和日报详情 |
| SEO-10 | 内容页免费 API 入口 | shipped | `FreeApiCta`（`src/components/shared/free-api-cta.tsx`）放在 MCP 详情侧栏、Skill 详情侧栏（tab=skill_detail）和文章正文后：列出有推广链接的免费额度平台（标「广告」+ `rel="sponsored"`，上报 `model_outbound_click`，tab=mcp_detail / article），并链到 `/models/free`、综合榜和费用计算器。专题页推广链接补上 `rel="sponsored"` |
| SEO-11 | 文章给 AI 读 | shipped | 每篇文章有 Markdown 镜像 `/md/articles/[slug]`（标题、摘要、原文页面、发布日期、编译来源 + 正文，带 canonical Link 头），文章页 `<link rel="alternate" type="text/markdown">` 指向它；`llms.txt` 链接改成绝对 URL，`llms-full.txt` 加全部模型和最新 200 篇文章（含 Markdown 地址） |
| SEO-12 | Google 收录抽查 | shipped | `gsc-inspect.yml` 每周一 UTC 01:20（也可手动）用 URL Inspection API 优先检查[固定样本](ops-data/index-status/fixed-sample.json)（缺少清单时按栏目抽样，不能混作同组比较），结果写 `docs/ops-data/index-status/<日期>.md`（按栏目收录数、按状态、明细） |
| SEO-13 | 首页模型入口 | shipped | 首页「模型价格与选型」区块（`src/components/home/models-hub.tsx`）：8 个模型栏目入口、综合榜前 8 模型和国产厂商价格页链接。首页是 Google 抓取最勤的页面，模型页此前多为「已发现 - 尚未编入索引」 |

## 其他功能与计划

| ID | 功能 | 状态 | 说明 |
|----|------|------|------|
| SEARCH-01 | 全站任务搜索 | shipped | 首页与全站页头 /search 共用任务建议、范围选择与跨库结果。沿用公开查询，支持反馈、重试与单库检索。 |
| USER-01 | 用户系统 | planned | |
| PAY-01 | 付费 Skill 套件 | planned | LemonSqueezy |
| DIST-01 | X 社交分发 | wip | @skillnav_dev 已建立，API CreditsDepleted 待解决 |
| DAILY-01 | 每日简报生成 + Admin Dashboard | shipped | 2026-12-24 起暂停自动生成，可手动运行。LLM 策划 + 5 格式输出（MD/WeChat/X/Zhihu/XHS）+ 审核/编辑/发布 |
| DAILY-02 | 每日简报多渠道发布 | shipped | RSS auto + WeChat/X/Zhihu/XHS copy-ready，publication tracking |
| DAILY-03 | 简报配图卡片生成 | shipped | HTML 模板 + gstack browse 渲染：6 张 XHS 卡片 (1080x1350) + WeChat 头图 (1080x608)，admin 内预览下载 |
| DAILY-04 | 日报「今日覆盖 N 个源」 | shipped | 生成时把每个源（资讯 RSS、5 个 Newsletter、HF Papers、X / HN / Reddit）的抓取结果写进 `daily_briefs.coverage`；`/daily` 卡片显示 N，详情页可展开明细，失败的源照实显示。需先执行迁移 `20261101_daily_brief_coverage.sql`，旧日报不显示 |
| SIGNAL-01 | 内容信号层（V2: LLM 编辑漏斗） | shipped | 砍掉 regex 信号解析，LLM 直读 newsletter 原文做交叉验证。ADR-005 |
| SKILL-01 | SkillNav Skill（三合一） | shipped | brief + mcp search + trending。GitHub: skillnav-dev/skillnav-skill，ClawHub: skillnav@1.0.0 |
| SKILL-02 | Skill CTA 全渠道集成 | shipped | 5 个 publisher footer 追加 `/skillnav brief` 安装提示 |
| OPS-16 | 日报生成 Slack 通知 | shipped | 成功时推送"待审核"提醒 + admin 链接 |
| OPS-17 | 文章和 MCP 详情页提前生成 | shipped | 每次部署前在 GitHub Actions 里生成全部已发布的文章和 MCP 详情页，Worker 直接发送静态文件，避免免费版 CPU 超限（1102）。正文缓存在 Actions 里，每周全量读一次库；有新文章时自动触发部署。改动要到下次部署才生效，说明见 `docs/troubleshooting/2026-12-25-cold-article-1102.md` |
| PAPER-01 | 论文速递（Phase 1） | shipped | HF Daily Papers → LLM 选稿 → 日报论文板块 + /go/paper/[id] 点击追踪 |
| PAPER-02 | 论文独立页面 /papers | shipped | 独立列表页（ISR 5min），资讯页排除 arxiv 论文，导航栏+footer 入口 |
| PAPER-03 | 论文雷达自动翻译 | shipped | auto-translate-radar.mjs 扫描 [x] 论文 → 去重 → 翻译入库。launchd 22:00 定时 |
| PAPER-04 | 论文雷达定时感知 | shipped | paper-radar.mjs launchd 每天 06:50 自动跑，三源采集 → Vault 输出 |

## 已占用的候选编号

为公开任务保留以下编号，避免重用。这里只做定位，范围、进度和验收回原任务核对。

- MCP-07 国内 MCP 专区 · [#29](https://github.com/skillnav-dev/skillnav/issues/29)
- CAT-04 自动质量分 · [#31](https://github.com/skillnav-dev/skillnav/issues/31)
- CAT-05 工具趋势榜 · [#32](https://github.com/skillnav-dev/skillnav/issues/32)
- SKILL-03 本地一键安装 · [#34](https://github.com/skillnav-dev/skillnav/issues/34)
- MOD-13 模型榜单徽章 · [#64](https://github.com/skillnav-dev/skillnav/issues/64)
- WKL-02 周刊邮件订阅 · [#65](https://github.com/skillnav-dev/skillnav/issues/65)
- MOD-14 模型赞助位 · [#66](https://github.com/skillnav-dev/skillnav/issues/66)
- MOD-15 模型上下线日历 · [#67](https://github.com/skillnav-dev/skillnav/issues/67)
- UI-08 工具与作品入口 · [#93](https://github.com/skillnav-dev/skillnav/pull/93)
- DAILY-05 日报邮件订阅 · [#94](https://github.com/skillnav-dev/skillnav/pull/94)
- UI-07 主导航与选型旅程 · [#105](https://github.com/skillnav-dev/skillnav/issues/105)
- OPS-18 信息收件箱与雷达试点 · [#119](https://github.com/skillnav-dev/skillnav/issues/119)、[#120](https://github.com/skillnav-dev/skillnav/pull/120)
