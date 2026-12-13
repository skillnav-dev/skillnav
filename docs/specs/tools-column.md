# 工具栏目与作者作品页

状态：草案（2026-12-13）｜范围：`/tools`、`/works`、`tools.skillnav.dev`、`hub.skillnav.dev`

## 1. 目标与判据

把已经做好、分散部署的小工具收进 SkillNav，做成长尾搜索入口，并让作者的开源作品与主站互相导流。

| 判据 | 计算方式 | 读数时间 |
|---|---|---|
| 工具页自然点击占全站 ≥ 20% | GSC 网域资源 `sc-domain:skillnav.dev`，过去 28 天，网页筛选「包含 `/tools`」的点击 + `tools.skillnav.dev` 与 `hub.skillnav.dev` 的点击，除以全部点击 | 上线后第 4 周 |
| 工具栏目有站内引流 | `outbound_clicks` 表 `event = 'tool_outbound_click'` 的行数 | 每周 |
| 作品页带来 GitHub 访问 | `outbound_clicks` 表 `event = 'work_outbound_click'`；各仓库 Insights → Traffic 的 Referring sites 出现 skillnav.dev | 第 4 周 |

失效条件：第 4 周工具页点击占比低于 5%，或 `tools.skillnav.dev` 在 GSC 里收录页少于 4 个，就回到本文第 3 节重新评估「子域还是并回主站目录」。

## 2. 收录范围

- 收录：站内 `/tools/cost-calculator`；`tools.skillnav.dev` 的 Markdown 转 Word、Markdown 转 PDF、GB/T 9704 公文格式化、SVG 转 PNG、Spec 可视化、提示词组合器；`hub.skillnav.dev` 装机自助台首页。
- 不收录：一切代理与网络隧道类工具（VLESS 转 Clash、3x-ui、railway-xray 部署及 hub 上的网络脚本）。`tools` 站内的 VLESS 转 Clash 页面保留可用，但从导航、首页列表、sitemap 中移除，并加 `noindex`。
- 作品页只收公开仓库，文案只取其 README 已写明的事实；私有仓库不出现名字。

## 3. 方案选择

| 方案 | 做法 | 优点 | 代价 | 结论 |
|---|---|---|---|---|
| A 子域 + 主站目录页 | 工具站继续独立部署，绑 `tools.skillnav.dev`；主站新增 `/tools` 汇总页 | 两个站的技术栈（Next 16 静态导出 / Next 15 + OpenNext）不用合并；半天可上线；主站目录页承接站内权重 | 搜索权重分在两个主机名 | 采用 |
| B 反向代理到子目录 | Worker 把 `skillnav.dev/tools/*` 转发到 Pages | URL 在主域下 | 要改主站 Worker 路由，和已有 `/tools/cost-calculator` 冲突；排障面变大 | 不采用 |
| C 代码并入主站 | 把工具页迁进 skillnav 仓库 | 一个站点 | 依赖（docx、mammoth、mermaid）要进主站审批；数天工作；违背 12-12 至 1-9 只打捞不开新坑 | 不采用 |

依据：Google 表示子域和子目录在一般情况下同等对待（[Search Engine Journal 转述 John Mueller，2018-05](https://www.searchenginejournal.com/google-treats-subdomains-subdirectories-john-mueller-says/254687/)）；同类个人站 [tools.simonwillison.net](https://tools.simonwillison.net/colophon) 采用「主站 + tools 子域 + 工具总表」的结构并长期运行。主要风险是工具页正文过薄，所以每个工具页都补了独立标题和描述，主站汇总页写用途和常见搜索词。

## 4. 子域绑定步骤（需要账号所有者操作）

`hub.skillnav.dev` 已经在线，不用改。只绑 `tools.skillnav.dev`：

1. Cloudflare 控制台 → Workers & Pages → 项目 `tools` → Custom domains → Set up a custom domain。
2. 输入 `tools.skillnav.dev` → Continue → Activate domain。`skillnav.dev` 的 DNS 在 Cloudflare，系统会自动加一条记录，不要提前手动加：

   | 类型 | 名称 | 目标 | 代理 |
   |---|---|---|---|
   | CNAME | `tools` | `tools-2kk.pages.dev` | 已代理（橙云） |

   先手动加 CNAME 再绑定会返回 522（见 [Cloudflare Pages 自定义域名文档](https://developers.cloudflare.com/pages/platform/custom-domains/)）。
3. 等状态变成 Active（通常几分钟，证书自动签发），浏览器打开 `https://tools.skillnav.dev/markdown-to-word` 确认。
4. 合并并部署 `HuiW86/tools` 的 PR（`npm run build && npx wrangler pages deploy out --project-name tools`）。该 PR 把规范地址改成 `tools.skillnav.dev`，所以要在第 3 步之后部署。
5. 可选：账户级 Bulk Redirects 把 `tools-2kk.pages.dev/*` 301 到 `https://tools.skillnav.dev/*`。不做也可以，规范地址标签已经告诉搜索引擎哪个是正本。
6. GSC：确认已有的是网域资源 `sc-domain:skillnav.dev`（会自动覆盖子域）；如果只有 `https://skillnav.dev/` 网址前缀资源，再加一个网域资源，DNS 验证记录 Cloudflare 一键添加。然后在新资源里提交 `https://tools.skillnav.dev/sitemap.xml`。
7. 合并并部署 SkillNav 的 PR，`/tools` 和 `/works` 上线。

回滚：在 Pages 项目里删掉自定义域名即可，CNAME 会一并删除；主站 `/tools` 页的外链改回 `tools-2kk.pages.dev` 只需改 `src/data/tool-directory.ts` 的 `TOOLS_ORIGIN`。

## 5. 互链

- 主站：导航「工具」→ `/tools`；页脚「工具箱」「作者作品」；`/tools` 底部链每日简报、模型页、作品页；`/works` 底部链工具箱和每日简报。
- `tools.skillnav.dev`：页头加「SkillNav」「每日简报」「全部工具」，页脚链主站、每日简报、装机自助台、作者作品。
- `hub.skillnav.dev`：侧栏「SkillNav 主站」组链主站工具箱和每日简报。
- 各作品仓库 README 末尾加「作者」小节，链 SkillNav 和 `/works`（格式沿用 VaultX README 已有的作者小节）。
