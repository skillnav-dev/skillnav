# SkillNav 运营手册

> 版本: 1.2 | 日期: 2026-12-11 | 维护人: CEO + Claude Code
>
> 技术栈、架构、编码规范 → 见 `CLAUDE.md`
> 本手册覆盖**运营 SOP、编辑标准、监控与故障排查**。

## 目录

- [0. 快速开始](#0-快速开始)
- [1. 项目概览](#1-项目概览)
- [2. 内容管线 SOP](#2-内容管线-sop)
- [3. 数据运维 SOP](#3-数据运维-sop)
- [4. CI/CD 调度表](#4-cicd-调度表)
- [5. 编辑标准](#5-编辑标准)
- [6. Skill 分发](#6-skill-分发)
- [7. 监控与指标](#7-监控与指标)
- [8. 故障排查](#8-故障排查)

---

## 0. 快速开始

### 本地开发

```bash
git clone <repo> && cd skillnav
npm install
npm run dev          # http://localhost:3000
```

### 必需环境变量 (`.env.local`)

```bash
# Supabase（所有功能必需）
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
SUPABASE_SERVICE_ROLE_KEY=

# LLM 提供商（内容管线必需）
DEEPSEEK_API_KEY=              # sync-articles, generate-daily
GEMINI_API_KEY=                # 以上脚本的 fallback
GPT_API_KEY=                   # backfill, curated-skills（经代理）

# GitHub（元数据刷新必需）
GITHUB_TOKEN=

# 数据分析（本地开发可选）
NEXT_PUBLIC_UMAMI_WEBSITE_ID=
NEXT_PUBLIC_CF_BEACON_TOKEN=
NEXT_PUBLIC_GSC_VERIFICATION=

# 通知（仅 CI 使用）
SLACK_WEBHOOK_URL=
```

### 管理后台

管理后台入口 `/admin/login`，基于 Session Cookie 认证。

### 卡片图生成

需要 `gstack browse`（即 `$B` 变量），安装方式见 gstack 文档。

---

## 1. 项目概览

**SkillNav** — 中文开发者的 AI 智能体工具站 (skillnav.dev)

**核心飞轮**: 资讯翻译(引流) → 工具导航(留存) → Skill 套件(变现)

**当前阶段**: 内容 + 工具基础建设。变现通过 Skill 付费层级（规划中，详见 `skillnav-monetization-roadmap.md`）。

### 1.1 数据规模（近似值）

| 类型 | 规模 | 更新频率 |
|------|------|---------|
| Skills | 150+ 已发布 | 每周（周一） |
| MCP Servers | ~4,000 已发布 | 每周（周一） |
| 文章 | 240+ 已发布 | 每日（2 次采集） |
| 日报 | 持续增长 | 每日 |
| RSS 信源 | 15 个 | 稳定 |
| 信号源 | 5 个 newsletter | 稳定 |

> 精确数据：运行 `node scripts/audit-content.mjs` 或查看 `/admin`。

### 1.2 成本结构

| 项目 | 提供商 | 预估月费 |
|------|--------|---------|
| LLM（翻译、日报） | DeepSeek | ~$5-10 |
| LLM（回填、推理任务） | GPT 经代理 | ~$10-20 |
| LLM（fallback） | Gemini | ~$1-2 |
| 数据库 | Supabase (Free/Pro) | $0-25 |
| 托管 | Cloudflare Workers | $0（免费额度） |
| 域名 | Cloudflare Registrar | ~$10/年 |
| CI/CD | GitHub Actions | 免费额度 |

---

## 2. 内容管线 SOP

### 2.1 文章采集管线

```
15 个 RSS 信源 → 抓取 → 相关性过滤 (L0) → 内容提取 → 翻译 → 质量门控 (L1/L2) → 入库
```

**调度**: 每日 06:15 CST（晨间）+ 18:15 CST（午后）

**LLM**: DeepSeek（主）+ Gemini（fallback）

**命令**:
```bash
node scripts/sync-articles.mjs                          # 全量同步（15 个信源）
node scripts/sync-articles.mjs --source anthropic       # 单信源同步
node scripts/sync-articles.mjs --dry-run --limit 5      # 预览模式
node scripts/sync-articles.mjs --retranslate-published   # 用新 prompt 重译已发布文章
node scripts/sync-articles.mjs --retranslate-drafts      # 重译草稿
```

**质量门控（三层）**:

| 层级 | 方法 | 成本 | 效果 |
|------|------|------|------|
| L0 | 按信源配置关键词白名单 | 零 | 74% 无关内容拦截，0 误杀 |
| L1 | content_zh < 200 字 → draft | 零 | 捕获翻译失败 |
| L2 | LLM 双维度评分：audience_fit + credibility（各 0-10） | ~$0.01/篇 | af≥7 且 cr≥7 → 发布，af<4 或 cr<4 → 隐藏，其余 → 草稿 |

**关键配置**: 在 `scripts/sync-articles.mjs` 中搜索 `RELEVANCE_KEYWORDS` 和 `SOURCES` 数组。`relevanceFilter: null` 的信源（CrewAI、AI Coding Daily）全量接收，其余信源（包括 Anthropic）使用关键词过滤。

### 2.2 日报生成管线

```
信号采集 → 加载文章（24h）→ LLM 编辑漏斗 → 多格式输出 → 入库（draft）
→ 后台预览 → 审批 → 发布（多渠道）
```

**触发**: 2026-12-24 起暂停自动生成，只在 Actions 页手动运行 Generate Daily Brief。恢复方法写在 `generate-daily.yml` 开头

**LLM**: DeepSeek（主）+ Gemini（fallback）

**命令**:
```bash
# 第 1 步：信号采集（已内置于 generate-daily，也可手动运行）
node scripts/scrape-signals.mjs
node scripts/scrape-signals.mjs --date 2026-03-23

# 第 2 步：生成日报
node scripts/generate-daily.mjs                  # 今日
node scripts/generate-daily.mjs --dry-run         # 预览
node scripts/generate-daily.mjs --hours 48        # 扩展回看窗口

# 第 3 步：在 /admin/daily 审阅并审批
#   - 打开 /admin/daily → 预览各格式
#   - 如需编辑（内联编辑器）
#   - 点击 Approve → 状态变为 'approved'

# 第 4 步：发布
node scripts/publish-daily.mjs                    # 全渠道
node scripts/publish-daily.mjs --channel rss      # 仅 RSS
node scripts/publish-daily.mjs --channel wechat   # 微信版本
node scripts/publish-daily.mjs --channel x        # X 推文版本
```

> 注意: `--skip-signals` 仅在 CI workflow 输入中有效，不是 CLI 参数。

**信号源**（5 个）: TLDR AI、Ben's Bites、The Rundown AI、Superhuman、The Neuron

**输出格式**: Markdown（DB）、微信 HTML、X 推文线程、小红书文案、知乎 Markdown

**卡片图**（手动，需要 gstack browse `$B`）:
```bash
python3 -m http.server 8765 --directory scripts/templates &
$B goto http://localhost:8765/daily-card.html
$B screenshot --clip 0,0,1080,1350 xhs-1.png    # 6 张小红书卡片
$B screenshot --clip 0,8240,1080,608 wechat-header.png
```

**状态流转**: `draft` →（后台审批）→ `approved` →（publish-daily）→ `published`

对未审批的日报运行 `publish-daily.mjs` 会被跳过，必须先审批。

---

## 3. 数据运维 SOP

### 3.1 Skills 管线

| 来源 | 脚本 | 调度 | LLM |
|------|------|------|-----|
| 精选仓库 | `sync-curated-skills.mjs` | 周一 09:00 CST | GPT（使用 --evaluate 时） |

**命令**:
```bash
node scripts/sync-curated-skills.mjs --incremental --evaluate  # 增量同步 + LLM 评估
node scripts/govern-skills.mjs --audit                          # 质量审计（仅报告）
node scripts/govern-skills.mjs --apply                          # 应用治理规则
```

### 3.2 MCP Servers 管线

| 来源 | 脚本 | 调度 |
|------|------|------|
| MCP 官方 Registry | `sync-mcp-servers.mjs --source mcp-registry` | 周一 13:00 CST |
| Smithery | `sync-mcp-servers.mjs --source smithery` | 周一 13:00 CST |

**命令**:
```bash
node scripts/sync-mcp-servers.mjs --dry-run                    # 预览
node scripts/govern-mcp-servers.mjs --audit                     # 治理审计
node scripts/govern-mcp-servers.mjs --apply                     # 回填 tools_count + 隐藏垃圾条目（不会发布，发布只走白名单，ADR-009）
```

**编辑字段保护**: 同步时会剥离 `status`、`quality_tier`、`editor_comment_zh`，防止覆盖人工编辑。

### 3.3 元数据刷新

```bash
node scripts/refresh-tool-metadata.mjs              # 每日：stars、活跃度
node scripts/refresh-tool-metadata.mjs --snapshot    # 每周（周一）：+ 趋势计算
```

**更新字段**: `stars`、`forks_count`、`pushed_at`、`is_archived`、`freshness`、`weekly_stars_delta`、`is_trending`

**活跃度规则**（按顺序检查）:
1. `is_archived = true` → `archived`
2. `pushed_at` 为 null → `stale`
3. 最后更新 < 30 天 → `fresh`
4. 最后更新 30-180 天 → `active`
5. 最后更新 > 180 天 → `stale`

**趋势阈值**: `weekly_stars_delta > 10` 或 `growth_rate > 5%`

### 3.4 数据回填

**调度**: 每日 13:30 CST（sync-mcp-servers 之后）

**LLM**: GPT 经代理（推理任务）

| 任务 | 脚本 | 目标字段 |
|------|------|---------|
| 中文名 | `backfill-skills-name-zh.mjs` | skills.name_zh |
| 标签 | `backfill-skills-tags.mjs` | skills.tags |
| MCP 中文描述 | `backfill-mcp-description-zh.mjs --tier A` | mcp_servers.description_zh |
| 重新分类 | `reclassify-all.mjs --mcp-only --llm-assist` | mcp_servers.category |
| 编辑点评 | `backfill-editor-comments.mjs --type all` | editor_comment_zh（两张表） |

**手动回填**:
```bash
node scripts/backfill-skills-name-zh.mjs --apply --limit 50
node scripts/backfill-mcp-description-zh.mjs --apply --tier B
node scripts/backfill-editor-comments.mjs --type skills --limit 30
```

编辑点评只写入完整的句子：模型返回 JSON、过短或被截断时跳过，下次再试。已存成 JSON 的旧点评，页面和 API 不显示，回填时会重写。

### 3.5 内容审计

```bash
node scripts/audit-content.mjs                    # Skills 内容质量审计
node scripts/govern-articles.mjs --audit           # 文章状态/评分报告
node scripts/govern-articles.mjs --apply           # 按评分调整状态
```

---

## 4. CI/CD 调度表

### 4.1 设计原则

- **每天只有心跳**（采集 + 健康检查），零人工
- **周任务按品类分天**，互不干扰，故障隔离
- **降频即降本** — backfill 每周一次，元数据刷新每周两次（月省 ~1900min CI）
- **周末自治** — 采集照跑，CEO 零投入

### 4.2 每日心跳（每天自动运行）

| 时间 CST | 工作流 | 触发方式 | 时长 | LLM |
|---------|--------|---------|------|-----|
| 06:15 | sync-articles（晨间） | cron | 30-60min | DeepSeek |
| 03:17 | db-backup（数据库备份） | cron | ~3min | — |
| 07:45 | health-check | cron | 5min | — |
| 18:15 | sync-articles（午后） | cron | 30-60min | DeepSeek |

### 4.3 周任务分布

| 时间 CST | 周一 | 周二 | 周三 | 周四 | 周五 |
|---------|------|------|------|------|------|
| 08:00 | 周刊生成 | | | | |
| 09:00 | 精选 Skills 同步 | | | | |
| 10:00 | Skills 全量同步 | 元数据刷新 | | | 元数据刷新 |
| 11:00 | 元数据快照(trending) | | | | |
| 13:00 | | | 数据回填 | MCP 同步 | |
| 13:30 | | | | | MCP 治理 |

**周末**：仅每日心跳（采集 + 健康检查），无周任务。

### 4.4 CEO 周节奏

日报暂停期间没有每日审批（2026-12-24 起）。

| 日 | 事项 |
|----|------|
| 周一 | 周刊审批 + 清理周末 draft |
| 周五 | 可选周回顾 |
| 周末 | 采集自动跑，draft 攒着周一处理 |

### 4.5 依赖关系图

```
每日心跳：
  sync-articles (06:15 + 18:15)

日报（2026-12-24 起暂停自动触发，需要时手动运行）：
  generate-daily（含 scrape-signals）→ 写入 daily_briefs（draft）
  publish-daily ← 人工审批 via /admin/daily

周任务（按品类分天，互不干扰）：
  周一: Skills 日   → sync-curated → metadata snapshot
  周二: 元数据刷新  → refresh-tool-metadata
  周三: 数据质量日  → backfill-data（回填周一新增数据）
  周四: MCP 日      → sync-mcp-servers
  周五: 治理日      → govern-mcp-servers + 元数据刷新
```

### 4.6 CI 预算

| 项目 | 优化前 (月) | 优化后 (月) |
|------|-----------|-----------|
| 文章采集 + 日报 | ~900min | ~900min |
| 健康检查 | ~60min | ~60min |
| 数据库备份（2026-10 新增） | — | ~90min |
| 元数据刷新 | ~450min | ~120min |
| 数据回填 | ~1800min | ~240min |
| Skills/MCP/治理 | ~360min | ~360min |
| 部署 + 其他 | ~120min | ~120min |
| **合计** | **~3,700min** | **~1,800min** |

GitHub Actions 免费额度 2,000min/月，优化后回到安全范围。

### 4.7 部署

- **触发**: 推送到 main 分支（自动）或 workflow_dispatch
- **步骤**: lint → 类型检查 → OpenNext 构建 + 部署到 Cloudflare Workers
- **超时**: 15 分钟
- **地址**: skillnav.dev

---

## 5. 编辑标准

> 权威来源: `docs/specs/content-strategy-v3.md`

### 5.1 核心原则

- **编辑品牌**: "SkillNav 推荐 = 值得用"
- **克制即品牌**: 宁漏发不误发
- **修源优先**: 62% 质量问题用配置解决，不需要 AI

### 5.2 日报编辑漏斗

| 层级 | 标准 | 日均量 |
|------|------|--------|
| **头条 (0-1)** | 2+ 个 newsletter 提及 或 行业格局变化 | 0-1 条 |
| **值得关注 (3-5)** | 值得 AI 开发者关注，有实操或趋势价值 | 3-5 条 |
| **跳过** | 纯 PR、重复、与 AI 工具生态无关 | 大部分 |

**信号通过率目标**: < 15%（大量输入，严格筛选）

**editor_comment_zh**（编辑点评）是核心差异化。每条 Brief 和 MCP 推荐必须包含编辑点评。格式：blockquote，30-80 字，讲清核心问题 + 差异化优势。

### 5.3 内容质量红线

**不发的情况**（品牌保护）:
- 内容低于 200 字中文（翻译失败）
- 纯广告稿 / PR 新闻稿（audience_fit < 4）
- 事实性错误或过期信息
- Brief 只有 1 条或 0 条高质量内容 → 当天不发，不凑数

### 5.4 角色与决策权

| 角色 | 权限 | 升级路径 |
|------|------|---------|
| CEO（主编） | 日报最终审批权、编辑评论终审、质量体系调参 | — |
| Claude Code | 管线执行、代码变更、数据运维 | 决策类问题问 CEO |
| 未来：运营实习生 | 日常管线执行、社交分发、后台审核 | 质量问题升级 CEO |

---

## 6. Skill 分发

### 6.1 API 端点

**GET** `/api/skill/query?type={brief|mcp|trending}&q={keyword}&limit={1-20}`

| 类型 | 用途 | 关键字段 |
|------|------|---------|
| brief | 今日日报 | headline, highlights, is_fallback |
| mcp | 搜索 MCP 服务器 | PGroonga + ILIKE fallback, editor_comment_zh, install_command |
| trending | 本周热门工具 | skills + mcp 合并按 weekly_stars_delta 排序 |

**缓存**: ISR 5 分钟 | **认证**: 无（anon key）

### 6.2 SKILL.md

位置: `skills/skillnav/SKILL.md`

**安装**:
```bash
mkdir -p ~/.claude/skills/skillnav && curl -sL \
  https://raw.githubusercontent.com/skillnav-dev/skillnav-skill/main/SKILL.md \
  -o ~/.claude/skills/skillnav/SKILL.md
```

**使用**: `/skillnav brief` | `/skillnav mcp <关键词>` | `/skillnav trending`

---

## 7. 监控与指标

### 7.1 Slack 通知

| 事件 | 消息 |
|------|------|
| 采集成功 | `✅ SkillNav 晨间采集完成 +N 篇` |
| 采集失败 | `❌ Sync Articles failed [链接]` |
| 日报失败 | `❌ Generate Daily Brief failed [链接]` |
| 回填失败 | `Backfill Data Quality had failures [链接]` |

### 7.2 关键指标

| 指标 | 查看方式 | 目标 |
|------|---------|------|
| 每日新增文章 | Slack 通知 / `govern-articles.mjs --audit` | 5-15 篇/天 |
| 日报发布 | `/admin/daily` | 暂停（2026-12-24 起） |
| API 响应时间 | Cloudflare Analytics | < 500ms |
| 网站流量 | Umami 仪表盘 / GA4 | 持续增长 |
| Skill 安装量 | API 日志（待建） | 上线后跟踪 |
| LLM 成本 | 各提供商后台 | 合计 < $30/月 |

### 7.3 每日检查清单

```
[ ] sync-articles: 运行成功（查看 Slack）
```

### 7.4 每周检查清单（周一）

```
[ ] 所有周一同步任务完成
[ ] refresh-tool-metadata --snapshot: 趋势数据已更新
[ ] 周刊已生成 (generate-weekly)
[ ] 审核草稿文章 /admin/articles
[ ] 查看 health-check 报告
[ ] 看 7.5 周记录是否自动追加了新行
```

**长期运营节奏（Claude 定时任务，北京时间，结果发在项目的运营复盘讨论串）**：

| 频率 | 时间 | 做什么 | 产出 |
|------|------|--------|------|
| 每天 | 10:37（模型同步 09:30 之后） | 跟进新模型发布和降价，有值得写的就当天出文章或补页面 | PR 自动合并；文章写进 `content/editorial/<slug>.md`，合并后 `publish-editorial.yml` 发布 |
| 每周一 | 09:47（流量基线 09:00 之后） | 周检 + 执行：GSC 有曝光无点击页改标题描述；按新搜索词补 2～3 个对比/选型/价格页；热门页加内链和推广卡片；起草 1～2 篇站外稿（掘金/知乎/V2EX） | 周报 + PR 自动合并；站外稿只起草，发布前由 CEO 确认 |
| 每月 1 日 | 09:53 | 月度复盘 + AI 可见度检查、技术体检（死链/收录/结构化数据/速度）、对比页结论复核、编程套餐页和免费额度页逐家核对官网并更新核对日期，套餐页再加一条变更记录（标题里的月份取自这些日期，不核对就会停在旧月份）、推广渠道和收入复盘 | 复盘报告 + 修复 PR；月度手动项提醒 |

已自动、不在上表：每日模型价格和榜单同步、IndexNow/百度推送、每月 1 日月榜冻结、每周一流量基线。第一指标是 PV/访问（2026-12 基线 ≈1.02，基本是单页访问）。

### 7.5 流量基线

分类周报的指标、测试排除和上线检查见[流量周报](traffic-quality.md)。本表保留原始基线口径。

> 来源：issue #53。后续每项对标功能都用这里的数字回答「带来多少流量和收入」。口径固定，不要中途改。

**自动采集**：`.github/workflows/traffic-baseline.yml` 每周一 CST 09:00 运行 `scripts/traffic-baseline.mjs`，往下面「周记录」表追加一行并提交（GITHUB_TOKEN 推送不会触发部署）。也可在 Actions 页手动运行；本地预览用 `node scripts/traffic-baseline.mjs --dry-run`。缺哪个 secret，那几列就是「—」，其余照常。

#### 口径定义

| 列 | 来源 | 口径 |
|----|------|------|
| 日期 | 运行日 | 窗口截止到当天 00:00 CST |
| 7天访问 / 7天PV | Cloudflare Web Analytics GraphQL | `sum.visits` / `count`（Cloudflare 抽样估算，无独立访客指标） |
| 30天访问 / 30天PV | 同上 | 30 天窗口 |
| 推广点击 / 非推广点击 | Supabase `outbound_clicks` | `model_outbound_click` 按 `is_affiliate` 为 true / false 计数，7 天 |
| G曝光页 | GSC Search Analytics | 28 天内有曝光的页面数（收录数的代理指标） |
| G点击 / G展示 | 同上 | 28 天合计，截止日比窗口早 3 天（GSC 数据延迟） |
| sitemap URL | GSC Sitemaps API | Google 读到的 sitemap URL 数；脚本每次运行会重新提交 sitemap |
| 百度推送 | 百度普通收录 API | 本次推送成功数 / 当日剩余额度；按 `scripts/lib/push-priority.mjs` 轮推选型页和专题页，每天一批（`indexnow.yml` 每天推，周一由本任务推同一批）；2026-12-28 及以前推的是 sitemap 里最新的 10 条 |

**明细**：同一次运行还会写 `docs/ops-data/traffic-detail/<日期>.md`：7 天热门页面、来源域名、设备（Cloudflare，各 Top 15，含 PV/访问），出站点击按事件、服务商、来源页拆分，GSC 28 天热门页面和查询词。某项采不到会在该节写原因。

Umami 继续作为日常看板，但它的 API 要付费套餐，所以脚本不读 Umami。所有 `*_outbound_click` 事件除了发 Umami，还会经 `POST /api/track/click` 写进 `outbound_clicks` 表（`src/lib/track.ts`）。

API 拿不到的两个数每月手动记一次：GSC「索引 → 网页 → 已编入索引」和百度「数据统计 → 索引量」（百度没有读数据的 API）。

`model_outbound_click` 的埋点在 `src/components/models/model-detail/outbound-link.tsx` 和 `src/components/models/models-workbench.tsx`，属性有 `tab`、`provider`、`model_or_item`、`is_affiliate`。

#### 凭据（GitHub secrets）

Key 的唯一来源是私有仓库 `HuiW86/ai-dotfiles` 里 age 加密的 `keys.env`（chezmoi 管理）。CI 只拿同步过去的 GitHub secrets，**age 私钥永远不进 CI**。

| Secret | 用途 | 获取 |
|--------|------|------|
| `CLOUDFLARE_ACCOUNT_ID`、`NEXT_PUBLIC_SUPABASE_URL`、`SUPABASE_SERVICE_ROLE_KEY` | 已有，复用 | — |
| `NEXT_PUBLIC_CF_BEACON_TOKEN` | 页面加载 Cloudflare Web Analytics 脚本（部署时注入） | Cloudflare → Analytics & Logs → Web Analytics → Add a site → skillnav.dev → 选手动 JS 片段，复制 `token` 的值 |
| `CF_ANALYTICS_TOKEN` | 读 Web Analytics | Cloudflare → My Profile → API Tokens → Create Custom Token，权限 Account → Account Analytics → Read |
| `GSC_OAUTH_JSON` | 读 GSC、提交 sitemap（优先） | 自 2026-04 起新建服务账号加不进 Search Console（Google 已知 bug），改用本人授权：GCP → Google Auth Platform → 受众群体设为「正式版」（否则令牌 7 天过期）→ 客户端 → 创建「桌面应用」并下载 JSON → 本机运行 `node scripts/gsc-auth.mjs <client.json> \| gh secret set GSC_OAUTH_JSON -R skillnav-dev/skillnav` |
| `GSC_SERVICE_ACCOUNT_JSON` | 备选：服务账号 | GCP 建服务账号并下载 JSON 密钥；启用 Google Search Console API；把服务账号邮箱加到 GSC「设置 → 用户和权限」，权限选「完整」。存成一行 base64（原始 JSON 也能用） |
| `GSC_SITE_URL`（可选） | GSC 资源名 | 默认 `https://skillnav.dev/`；网域资源填 `sc-domain:skillnav.dev` |
| `BAIDU_PUSH_TOKEN` | 百度推送 | 百度搜索资源平台 → 普通收录 → API 提交，接口地址里 `token=` 后面那串 |

新增或轮换时：

```bash
# 1. 写进 keys.env（GSC 密钥先转成一行 base64：base64 -i key.json | tr -d '\n'）
chezmoi edit ~/.config/sandbox-keys/keys.env   # 加 CF_ANALYTICS_TOKEN= / NEXT_PUBLIC_CF_BEACON_TOKEN= / GSC_SERVICE_ACCOUNT_JSON= / BAIDU_PUSH_TOKEN=
chezmoi apply && rm key.json                    # 然后在 ai-dotfiles 里 commit + push

# 2. 只把这几项同步到 skillnav 的 GitHub secrets（值走 stdin，不进 shell 历史）
set -a; . ~/.config/sandbox-keys/keys.env; set +a
for k in CF_ANALYTICS_TOKEN NEXT_PUBLIC_CF_BEACON_TOKEN GSC_SERVICE_ACCOUNT_JSON BAIDU_PUSH_TOKEN GSC_SITE_URL; do
  v=$(printenv "$k") && printf %s "$v" | gh secret set "$k" -R skillnav-dev/skillnav
done
```

#### 一次性检查（2026-12）

```
[ ] 在 Supabase SQL Editor 执行 supabase/migrations/20261211_outbound_clicks.sql
[ ] 线上页面源码里有 static.cloudflareinsights.com/beacon.min.js（部署后）
[ ] 本地预跑（不写文件、不提交 sitemap、不推百度）：
    set -a; . ~/.config/sandbox-keys/keys.env; set +a
    CLOUDFLARE_ACCOUNT_ID=<账户 ID> node scripts/traffic-baseline.mjs --dry-run
[ ] 合并后在 Actions 手动运行一次 Traffic Baseline，日志里没有 ⚠️
[ ] 百度：站点管理添加并验证 https://skillnav.dev（推荐 CNAME，在 Cloudflare DNS 加一条）
[ ] 手动记一次 GSC 已编入索引页数和百度索引量（下表）
```

#### 月度手动项

| 月份 | Google 已编入索引 | 百度索引量 | 备注 |
|------|-----------------|-----------|------|
| 2026-12 | | | 基线 |

#### 周记录（自动追加，第一行即 12 月基线）

| 日期 | 7天访问 | 7天PV | 30天访问 | 30天PV | 推广点击 | 非推广点击 | G曝光页 | G点击 | G展示 | sitemap URL | 百度推送 |
|------|--------|------|---------|-------|---------|-----------|--------|------|------|------------|---------|
| 2026-12-12 | 1566 | 1601 | 5900 | 6010 | 0 | 0 | 174 | 0 | 274 | 1422 | 0/0 |
| 2026-12-14 | 3000 | 3000 | 7100 | 7200 | 0 | 0 | 175 | 0 | 277 | 1376 | 10/0 |
| 2026-12-16 | 2088 | 2129 | 6710 | 6850 | 0 | 0 | 175 | 0 | 278 | 2640 | 10/0 |
| 2026-12-21 | 2861 | 2889 | 7900 | 8030 | 1 | 1 | 8 | 0 | 13 | 2659 | 10/0 |
| 2026-12-28 | 3513 | 3681 | 9800 | 10030 | 6 | 11 | 14 | 4 | 34 | 2629 | 10/0 |
<!-- traffic-weekly:end -->

---

## 8. 故障排查

### 8.1 已知 Bug（已修复）

| Bug | 根因 | 修复 |
|-----|------|------|
| `is_hidden` 字段不存在 | 应使用 `status !== "hidden"` | 已修复 refresh-tool-metadata.mjs |
| 快照查询静默截断 | 无分页，>1000 行丢失 | 已修复：使用 `fetchAllRows()` |
| `ignoreDuplicates` 阻止更新 | upsert 跳过已有行 | 已修复：设为 false + 剥离编辑字段 |
| 日报时区错误 | `new Date()` 在 CI 返回 UTC | 已修复：显式 CST 转换 |
| Beehiiv CF 403 | GitHub Actions IP 被封 | 已修复：改用首页嵌入 JSON 解析 |

### 8.2 常见问题

| 症状 | 可能原因 | 处理 |
|------|---------|------|
| 过去 24h 无文章 | sync-articles 未运行或信源无新内容 | 手动运行 `sync-articles.mjs` 或 `--hours 48` |
| 日报生成为空 | 回看窗口内无已发布文章 | 检查采集状态，扩展 `--hours` |
| PGroonga 搜索返回 0 | 短查询或分词问题 | 自动 ILIKE fallback 会处理 |
| LLM 翻译超时 | API 配额耗尽 | 自动 fallback 到 Gemini；检查 token 有效期 |
| 部署失败 | TypeScript 或 lint 错误 | 先本地运行 `npm run build` |

### 8.3 紧急流程

**数据库不可达**:
1. 检查 Supabase 控制台状态
2. 验证 `.env.local` 凭证
3. 所有管线会在下次定时运行时自动重试

**LLM 提供商宕机**:
1. DeepSeek → 自动 fallback 到 Gemini（sync-articles、generate-daily）
2. GPT → 无 fallback（backfill、curated-skills）— 次日自动重试
3. 手动切换: `LLM_PROVIDER=gemini node scripts/sync-articles.mjs`

**旧译文移出站点地图要退回**：在 `src/app/sitemap.ts` 删掉 `.filter((a) => isListedInSitemap(a))` 和对应的 import，合并即恢复。上线当周流量基线表的「sitemap URL」会从约 2,600 降到约 670，属正常。

**站点地图的更新时间或收录范围要退回**（PR #129，两处修复合并时压成了一个提交 `062c3c0`）:

每日同步每天都会改写 `src/data/model-changes.json`，所以直接 `git revert` 会冲突。它是生成的数据，按下面处理，不用手工合并。在新分支上做，推送后开 PR，合并即部署。

- 只退「没有评测数据的模型页移出站点地图」：在 `src/app/sitemap.ts` 删掉 `.filter((m) => m.leaderboard)` 和它上面两行注释。不涉及数据文件，不会冲突。
- 只退「真实更新时间」，或两处都退：
  ```bash
  git fetch origin pull/129/head           # 取回压缩前的两个提交
  git revert --no-commit d559554           # 只退真实更新时间
  # git revert --no-commit 062c3c0         # 或者：两处都退（二选一）
  git rm -f src/data/model-changes.json scripts/lib/model-changes.mjs scripts/lib/model-changes.test.mjs
  git status                               # revert 会提示上面三个文件冲突，属正常；别的文件有冲突就停下来看
  git commit -m "revert(seo): ..."
  ```
  提交前跑 `npx tsc --noEmit` 和 `npm run lint`。退回后每日同步不再写这个文件，不用改别的设置。
- 要重新启用时，还原这次退回的提交即可。`model-changes.json` 里的旧日期会接着用，停用期间变过的模型记成重新启用后第一次同步的那天。

**数据库数据丢失或被改坏**（备份方案见 [ADR-008](adr/008-database-backup.md)）:
1. 先停掉会写库的工作流（sync-*、backfill-data），避免继续覆盖
2. 在本机安装 restic 和 PostgreSQL 17 客户端，从密码管理器取出 R2 和 restic 的凭证：
   ```bash
   export RESTIC_REPOSITORY=... RESTIC_PASSWORD=... AWS_ACCESS_KEY_ID=... AWS_SECRET_ACCESS_KEY=... AWS_DEFAULT_REGION=auto
   restic snapshots --tag skillnav-db              # 选要恢复的那天
   restic restore <snapshot-id> --target ./restore
   ```
3. 先恢复到临时库核对，再决定整库还是单表恢复。单表示例：
   ```bash
   pg_restore --no-owner --no-privileges --data-only -t skills -d "$TEMP_DB_URL" ./restore/.../skillnav-public.dump
   ```
4. 恢复到生产前，先手动跑一次 db-backup，保留出事后的现场

**备份是否可用**：每季度至少手动运行一次 db-backup，勾选 `restore_drill`，看 Job Summary 里的逐表对比。

**漏发日报**:
```bash
node scripts/generate-daily.mjs --hours 48    # 扩展回看窗口
# 在 /admin/daily 审阅，然后审批 + 发布
```
