# SkillNav

**中文开发者的 AI 智能体工具站** — Skills · MCP · 实战资讯

[skillnav.dev](https://skillnav.dev) · [@skillnav_dev](https://x.com/skillnav_dev)

[![Deploy](https://github.com/skillnav-dev/skillnav/actions/workflows/deploy.yml/badge.svg)](https://github.com/skillnav-dev/skillnav/actions/workflows/deploy.yml)
[![Sync Articles](https://github.com/skillnav-dev/skillnav/actions/workflows/sync-articles.yml/badge.svg)](https://github.com/skillnav-dev/skillnav/actions/workflows/sync-articles.yml)
[![Health Check](https://github.com/skillnav-dev/skillnav/actions/workflows/health-check.yml/badge.svg)](https://github.com/skillnav-dev/skillnav/actions/workflows/health-check.yml)

---

SkillNav 帮助中文开发者发现、评估和使用 AI Agent 工具。我们持续追踪 AI 智能体生态，提供结构化的工具导航、每日精选资讯和深度技术专栏。

## 收录内容

- **168+ Skills** — Claude Code 自定义技能，按场景分类、安全评分
- **3,900+ MCP Servers** — 模型上下文协议服务器精选导航，S/A/B 分级
- **240+ 资讯** — 每日自动采集 10+ 海外 AI 源，中文编译发布
- **11 深度专栏** — AI 架构、Prompt 工程、RAG vs 微调等交互式指南
- **每日简报** — AI 热点 5 分钟速览，多平台同步分发

## 技术栈

Next.js 15 (App Router + RSC + ISR) · Tailwind CSS + shadcn/ui · Supabase (PostgreSQL + PGroonga 中文全文搜索) · Cloudflare Workers (OpenNext) · GitHub Actions CI/CD

## 本地开发

```bash
npm install
npm run dev    # http://localhost:3000
```

### 目录搜索与分页回归

```bash
npm run test:catalog
```

改动首页搜索、列表页分页、筛选栏、MCP 卡片（链接、文案、状态徽标）或对应的数据查询后运行。

**前置条件**：Node.js 22（与部署流水线一致），已按 `package-lock.json` 装好依赖。测试本身不联网，不需要 `.env` 或任何密钥，也不用先启动站点。

**范围**：命令逐个列出以下十四份文件，不使用通配符，各平台 shell 行为一致。新增、改名或删除文件时，同步修改 `package.json` 和下表。

| 文件（`scripts/`） | 页面 | 验证内容 |
|------|------|------|
| `hero-search.test.mjs` | 首页 → `/skills` `/mcp` `/articles` | 关键词经 URL 原样到达数据查询 |
| `catalog-pagination.test.mjs` | `/skills` `/mcp` `/articles` | 页码边界、翻页链接保留筛选、改筛选回第 1 页 |
| `papers-pagination.test.mjs` | `/papers` | 页码边界、空列表、查询错误处理 |
| `oversized-pagination.test.mjs` | `/skills` `/mcp` `/articles` `/en/mcp` | 超大页码不发查询，直接回到保留筛选的第 1 页 |
| `en-mcp-pagination.test.mjs` | `/en/mcp` | 翻页链接保留英文路径和筛选、改筛选回第 1 页、合法深链直接显示对应行 |
| `mcp-card-links.test.mjs` | `/mcp` `/en/mcp` → 详情页 | 卡片进入同语言详情页（含翻页和带筛选时）、GitHub 外链不变、未指定语言时默认中文 |
| `mcp-list-copy.test.mjs` | `/mcp` `/en/mcp` | 卡片、空列表、翻页的固定文案跟随页面语言；英文卡片优先显示英文名称和简介；未指定语言时默认中文 |
| `mcp-toolbar-copy.test.mjs` | `/mcp` `/en/mcp` | 筛选栏的固定文案跟随页面语言，未指定语言时默认中文；两种语言写入相同的原始筛选值和查询参数，改筛选回第 1 页；搜索、清空、排序控件的可访问名称跟随页面语言，筛选按钮的按下状态与高亮一致 |
| `list-toolbar-a11y.test.mjs` | `/skills` `/articles` | 搜索、清空、排序、来源控件有固定的可访问名称，下拉框仍显示当前值；标签页和分类按钮的按下状态与高亮一致；`/skills` 平铺列表时不高亮「按仓库」 |
| `skills-repo-tabs.test.mjs` | `/skills` 仓库详情 | 点「精选」「最新」离开仓库并显示对应的全站列表，保留关键词和分类；「按仓库」、搜索、分类、排序仍留在该仓库；详情深链直接显示该仓库 |
| `skills-repo-count.test.mjs` | `/skills` 仓库详情 | 顶部数量等于该仓库筛选后实际显示的卡片数，同名仓库（不同所有者）分开计数，没有结果时为 0；500 条以内的仓库只查一次 Skills 列表；平铺列表仍显示全站匹配总数 |
| `skills-repo-range.test.mjs` | `/skills` 仓库详情 | 仓库的 Skills 全部排在全站第 501 条以后，或跨越第 500 条时，仍完整显示；名称相似的仓库（同前缀，或只差 `_` `.` 处一个字符）不混入，也不占用读取上限；筛选、卡片和数量一致；分批读取不重不漏，最多读 1000 条，超出时页面注明 |
| `skills-repo-index.test.mjs` | `/skills` 仓库索引 | 全站第 501 条起才出现的仓库也列出；跨批次的同一仓库只有一张卡片，数量完整；同星时顺序固定、不重不漏；服务端单次返回行数更少时继续读取；最多读 1000 条，超出时页面注明 |
| `skills-flat-order.test.mjs` | `/skills` 平铺列表 | 同星或同创建时间的 Skills 跨页时，逐页翻完不重不漏；先按所选字段排序，相同时才按 `id`；关键词、分类、精选筛选和总数不变 |

**反例**：以下是测试固定下来的异常输入和预期结果。

| 输入 | 预期 |
|------|------|
| 首页搜索只输入空格（含全角空格） | 不跳转 |
| 关键词含 `&` `#` `%` `+` | 不截断、不重复解码 |
| `page=0`、`-1`、`abc`、空值 | 显示第 1 页，不跳转 |
| 页码超过末页，或筛选后没有结果却带 `page=2` | 跳到保留筛选的第 1 页，不循环 |
| 页码大到行号超出安全整数 | 不查询数据库，直接跳转 |
| `/skills` 仓库视图带 `page=9` | 忽略页码，不跳转 |
| `/skills` 只带 `q`、`category` 或 `sort`，没有 `tab` 和 `repo` | 显示平铺列表，「按仓库」「精选」「最新」都不高亮 |
| `/skills?repo=…` 同时带 `tab=featured` 或 `tab=latest` | 仍显示该仓库详情，再点「精选」或「最新」才离开 |
| `/skills?repo=…` 的仓库不存在，或只有其他仓库匹配筛选 | 顶部数量为 0，显示空状态，不跳转 |
| `/skills?repo=…` 不是「所有者/仓库名」格式，或含 `%` `*` `,` 等字符 | 不查询 Skills 列表，顶部数量为 0，显示空状态 |
| 仓库索引的两批读取之间新增了 Skill，后面的行整体后移 | 重复读到的行只计一次；漏读的新增行按未读完处理，页面注明 |
| 第 1 页遇到 `PGRST103`，或任意页遇到其他查询错误 | 照常抛出，不伪装成空列表 |
| `/en/mcp` 卡片的英文名称或简介缺失、为空字符串 | 回退显示中文 |
| `/en/mcp` 的分类值是中文 | 按钮原样显示，`category` 参数写入原值，不翻译 |

**未覆盖**：

- 框架路由、Supabase 客户端和叶子组件是替身。真实数据库的筛选与排序结果、HTTP 状态码、浏览器交互、样式和 Cloudflare CPU 限制都不在范围内。
- 筛选栏的 URL 状态（nuqs）也是替身：只验证参数怎么改，不验证浏览器地址栏的实际更新和路径保持。
- 筛选栏的可访问名称和按下状态只核对传给组件的属性，不验证浏览器无障碍树和读屏软件的实际播报。
- `/en/mcp` 不测 `page=0`、`abc` 等无效页码；后台列表分页未测。
- 卡片链接只核对到详情路由文件、按 slug 的查询和 canonical，不渲染详情页正文。`/en/skills` 的详情链接未测。
- 分类（筛选栏和卡片）和编辑点评是数据内容，没有英文字段，两种语言都原样显示。
- 测试只转译源码，不检查类型。类型检查、lint 和构建仍需单独运行。
- 部署流水线目前不运行此命令，需要手动执行。
- `scripts/` 下其他测试不在此命令内。`scripts/pagination-smoke.mjs` 需要先启动本地 OpenNext 预览，也要单独运行。

## License

MIT
