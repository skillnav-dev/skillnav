# 信息收件箱 · 本地试跑 #119

仅供编辑离线试用。复用 rss-parser、Cheerio 和论文雷达的先选后加工流程。替代本次试点中先批量翻译再筛选的做法。与站点、生产数据库、社区信号和发布任务隔离。

## 复现

在已有 Node 依赖及支持 --retry-all-errors 的 curl 环境执行。探测只访问配置指定的公开来源及其 HTTPS 重定向，不抓正文。失败项写入 error，退出码非零。页面标题可读不代表已发现订阅。

```sh
node --test scripts/radar.test.mjs
snapshot=$(mktemp)
node scripts/radar-probe.mjs > "$snapshot"
node scripts/radar-inbox.mjs "$snapshot"
```

每行粘贴一条公开链接，空格后可写备注，Ctrl-D 退出。未传快照也可登记链接。例子：

```text
https://simonwillison.net/2026/Dec/13/shot-scraper-video/ 热点 事件=录屏 反馈=稍后看
https://example.org/article 只收藏
```

仅本地单用户使用。数据以明文保存在 ~/.skillnav-radar 下。只收藏、仅收藏、不发布、私密进入 private，其余进入 review。请勿输入密钥、签名链接或敏感内容。输入链接不会被请求。未知链接保留待补原文。事件标签由编辑指定，反馈支持采用、稍后看、忽略，不触发发布。重复投递保留不同备注。并发冲突报错时重试；异常退出后排查同名 .lock 后再恢复。停止本地命令即可暂停试点。

## 2026-12-15 人工选题简报

1. **优先实测 · Agent 能否交付可复核的操作录像？** [Simon Willison，12 月 13 日](https://simonwillison.net/2026/Dec/13/shot-scraper-video/) 介绍用 YAML 描述网页操作并生成视频。建议用一条安装流程比较录像、复制事件和最终安装结果。录屏可辅助定位卡点，不能单独证明安装成功。
2. **专题储备 · 公开评测能否替代任务验收？** [Eugene Yan，11 月 22 日](https://eugeneyan.com/writing/public-evals) 讨论评测构造和缺陷。建议选同一工具的两个真实任务，比较榜单与任务完成证据。待复核全文。
3. **暂缓 · 主动操作是否等同于故意破坏？** [Drew Breunig，11 月 27 日](https://www.dbreunig.com/2026/11/27/proactivity-can-read-as-sabotage.html) 涉及争议性推断。未有足够可复现实验，不做事实快讯。
4. **本轮不选**　[路由器调试](https://lucumr.pocoo.org/2026/12/12/debugging-routers/) 与当前工具安装选题关联弱。只保留来源。

## 探测证据

截至 2026-12-15T09:02:51.529Z 。20 个订阅、2 个列表、4 个仅首页。首批 8 源近 30 天可得 41 条，Simon 占 30 条。仅统计各源当前返回的有日期、有效链接且源内去重后的条目。无分页，零条不代表作者停更。首次 Emil 连接失败，单站重试和最终整批均成功。未调用付费模型。

| 来源 | 方法 | 可解析条数 | 最近日期 UTC | 30 天条数 |
|---|---|---:|---|---:|
| www.anthropic.com/engineering | list | 3 | 2026-11-25 | 1 |
| humanlayer.dev/blog | list | 13 | 2026-11-04 | 0 |
| hamel.dev | feed | 13 | 2026-10-20 | 0 |
| simonwillison.net | feed | 30 | 2026-12-14 | 30 |
| www.dbreunig.com | feed | 20 | 2026-12-10 | 4 |
| eugeneyan.com | feed | 216 | 2026-12-12 | 2 |
| lucumr.pocoo.org | feed | 10 | 2026-12-13 | 4 |
| steipete.me | feed | 107 | 2026-02-15 | 0 |
| emilkowal.ski | homepage-only | — | — | — |
| rauno.me | homepage-only | — | — | — |
| ishadeed.com | feed | 170 | 2026-11-26 | 1 |
| adrianroselli.com | feed | 10 | 2026-12-07 | 2 |
| adamsilver.io | homepage-only | — | — | — |
| www.joshwcomeau.com | feed | 91 | 2026-12-01 | 2 |
| nolanlawson.com | feed | 10 | 2026-10-28 | 0 |
| www.jeffgeerling.com | feed | 20 | 2026-12-14 | 8 |
| jetsonhacks.com | feed | 10 | 2026-09-04 | 0 |
| blog.alexellis.io | feed | 15 | 2026-09-15 | 0 |
| xeiaso.net | feed | 10 | 2026-12-13 | 3 |
| interrupt.memfault.com | feed | 221 | 2026-12-04 | 2 |
| www.bunniestudios.com/blog/ | feed | 5 | 2026-11-27 | 3 |
| nuitblanche.dev | feed | 13 | 2026-09-09 | 0 |
| thomasthelliez.com | homepage-only | — | — | — |
| articulatedrobotics.xyz | feed | 1 | 2024-03-26 | 0 |
| automaticaddison.com | feed | 3 | 2026-11-25 | 1 |
| www.weeklyrobotics.com | feed | 10 | 2026-12-14 | 5 |

## 编辑初筛 · 全部 41 条

按来源查看全部标题和链接，优先能提出具体工具操作或评测问题的条目。仅为本轮人工判断，不等同于全文核实或算法准确率。6 条进入选题复核，10 条待补证，25 条暂不选。相同产品的版本条目保留为佐证；两篇 Evals 先关联再判断是否重复。

| 日期 | 原始链接 | 处理理由 |
|---|---|---|
| 2026-11-25 | https://www.anthropic.com/research/migrating-api-to-rust | 待补证 · 核实原始材料或关联版本 |
| 2026-12-14 | https://simonwillison.net/2026/Dec/14/refactoring-tables/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-14 | https://simonwillison.net/2026/Dec/14/sarah-drasner/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-14 | https://simonwillison.net/2026/Dec/14/sqlite-utils/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-13 | https://simonwillison.net/2026/Dec/13/shot-scraper-video/ | 复核 · 安装路径录像 |
| 2026-12-13 | https://simonwillison.net/2026/Dec/13/astra-is-a-beast/ | 待补证 · 核实原始材料或关联版本 |
| 2026-12-12 | https://simonwillison.net/2026/Dec/12/sign-in-with-bluesky/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-12 | https://simonwillison.net/2026/Dec/12/datasette-auth-atproto/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-11 | https://simonwillison.net/2026/Dec/11/adding-graphql-support-to-datasette/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-11 | https://simonwillison.net/2026/Dec/11/gpt-63-astra/ | 待补证 · 核实原始材料或关联版本 |
| 2026-12-11 | https://simonwillison.net/2026/Dec/11/datasette-graphql/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-11 | https://simonwillison.net/2026/Dec/11/unpatched-critical-vulnerabilities-in-orjson/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-10 | https://simonwillison.net/2026/Dec/10/sqlite-utils-migrations/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-10 | https://simonwillison.net/2026/Dec/10/sqlite-utils/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-10 | https://simonwillison.net/2026/Dec/10/claude-model-4/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-10 | https://simonwillison.net/2026/Dec/10/donate/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-09 | https://simonwillison.net/2026/Dec/9/running-local-llms/ | 复核 · 本地模型接入 |
| 2026-12-09 | https://simonwillison.net/2026/Dec/9/datasette-llama-server-mac/ | 待补证 · 核实原始材料或关联版本 |
| 2026-12-09 | https://simonwillison.net/2026/Dec/9/datasette-llama-server/ | 待补证 · 核实原始材料或关联版本 |
| 2026-12-09 | https://simonwillison.net/2026/Dec/9/datasette/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-09 | https://simonwillison.net/2026/Dec/9/dbshare-town/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-08 | https://simonwillison.net/2026/Dec/8/the-datasette-json-api/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-08 | https://simonwillison.net/2026/Dec/8/earshot/ | 待补证 · 核实原始材料或关联版本 |
| 2026-12-08 | https://simonwillison.net/2026/Dec/8/anthropic/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-08 | https://simonwillison.net/2026/Dec/8/datasette/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-07 | https://simonwillison.net/2026/Dec/7/llm/ | 复核 · CLI 配置复现 |
| 2026-12-07 | https://simonwillison.net/2026/Dec/7/transcribe-2/ | 待补证 · 核实原始材料或关联版本 |
| 2026-12-07 | https://simonwillison.net/2026/Dec/7/datasette-llm-2/ | 待补证 · 核实原始材料或关联版本 |
| 2026-12-07 | https://simonwillison.net/2026/Dec/7/llm-ui-smells/ | 复核 · 生成界面缺陷 |
| 2026-12-07 | https://simonwillison.net/2026/Dec/7/datasette-release-notes/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-06 | https://simonwillison.net/2026/Dec/6/datasette-apps/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-10 | https://www.dbreunig.com/2026/12/10/the-revenge-of-the-slow-pace-layers-ai-progress.html | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-02 | https://www.dbreunig.com/2026/12/02/silicon-valley-embraces-the-franchise-player.html | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-11-27 | https://www.dbreunig.com/2026/11/27/proactivity-can-read-as-sabotage.html | 待补证 · 核实原始材料或关联版本 |
| 2026-11-24 | https://www.dbreunig.com/2026/11/24/using-ai-without-losing-your-humanity.html | 待补证 · 核实原始材料或关联版本 |
| 2026-12-12 | https://eugeneyan.com/speaking/neurips-2026 | 复核 · 评测边界 |
| 2026-11-22 | https://eugeneyan.com/writing/public-evals | 复核 · 评测案例 |
| 2026-12-13 | https://lucumr.pocoo.org/2026/12/13/a-language-for-nobody/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-12-12 | https://lucumr.pocoo.org/2026/12/12/debugging-routers/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-11-28 | https://lucumr.pocoo.org/2026/11/28/bob/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
| 2026-11-25 | https://lucumr.pocoo.org/2026/11/25/poisoning/ | 暂不选 · 标题不足以提出本轮工具实测问题 |
