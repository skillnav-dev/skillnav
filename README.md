# SkillNav

[协作与接手](AGENTS.md) · [功能编号](docs/features.md) · [项目文档](docs/README.md)

**中文开发者的 AI 智能体工具站** — Skills · MCP · 实战资讯

[skillnav.dev](https://skillnav.dev) · [@skillnav_dev](https://x.com/skillnav_dev)

[![Deploy](https://github.com/skillnav-dev/skillnav/actions/workflows/deploy.yml/badge.svg)](https://github.com/skillnav-dev/skillnav/actions/workflows/deploy.yml)
[![Sync Articles](https://github.com/skillnav-dev/skillnav/actions/workflows/sync-articles.yml/badge.svg)](https://github.com/skillnav-dev/skillnav/actions/workflows/sync-articles.yml)
[![Health Check](https://github.com/skillnav-dev/skillnav/actions/workflows/health-check.yml/badge.svg)](https://github.com/skillnav-dev/skillnav/actions/workflows/health-check.yml)

---

SkillNav 帮助中文开发者发现、评估和使用 AI Agent 工具。我们持续追踪 AI 智能体生态，提供结构化的工具导航、精选资讯和深度技术专栏。

## 收录内容

- **[Skills](https://skillnav.dev/skills)** 与 **[MCP Servers](https://skillnav.dev/mcp)** — 只收录通过审核的精选条目，附中文说明和多客户端安装配置。2026-10-31 起清空重建，旧条目按新标准陆续重新上架
- **[装机包](https://skillnav.dev/packs)** — 按场景搭配好的 Skills 与 MCP 组合，附上手步骤
- **[模型](https://skillnav.dev/models)** — 价格、榜单、两两对比、编程套餐与免费额度
- **[资讯](https://skillnav.dev/articles)** — 每天两次自动采集海外 AI 源并编译成中文。模型打分达标的自动发布，不确定的留给人工审核，不合格的隐藏
- **[论文](https://skillnav.dev/papers)** — 自动收集候选论文，人工挑选后翻译成中文草稿，再由人工发布
- **[深度专栏](https://skillnav.dev/guides)** — 11 篇交互式指南，涵盖 AI 架构、Prompt 工程、RAG vs 微调等
- **[日报](https://skillnav.dev/daily)** 与 **[周刊](https://skillnav.dev/weekly)** — AI 热点速览
- **[AI 作品集](https://skillnav.dev/showcase)** — 用 AI 做出来的作品和创作手记

## 技术栈

Next.js 16 (App Router + RSC + ISR) · Tailwind CSS + shadcn/ui · Supabase (PostgreSQL + PGroonga 中文全文搜索) · Cloudflare Workers (OpenNext) · GitHub Actions CI/CD

## 本地开发

CI 使用 Node.js 22。不配置数据库时，多数页面使用 `src/data/` 里的样例数据；日报、趋势等页面要连接数据库后才能用。

```bash
npm install
npm run dev    # http://localhost:3000
```

需要连接数据库时，参照 [.env.example](.env.example) 填写环境变量。提交前运行 `npm run lint` 和 `npm run build`。

## License

MIT
