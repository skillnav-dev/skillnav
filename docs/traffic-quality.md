# SkillNav 流量周报

沿用 Traffic Baseline，每周一 09:00 北京时间计划运行。查看 Actions 运行摘要及 docs/ops-data/traffic-detail/ 下以运行日期命名的文件。窗口是运行日零点之前的七个完整北京时间自然日。手动运行也按此规则，旧版历史报表不回填。

## 如何看数据

* 真人参考按前台可见页面的可信按键、指针按下或滚轮事件计数。标签页静默 30 分钟后重计，存储被禁用时仅在当前文档去重。只阅读不互动会漏计，浏览器自动化仍可能模拟交互。不可据此声称独立真人数。
* 抓取按 Worker 实际处理的主域 GET 200 HTML 请求计数。排除预取、RSC、管理页和静态资源。普通 Chrome、无标识请求分别保留，不能从总量减去爬虫来估算真人。单页应用内切换不会重复产生 HTML 请求。
* AI 和搜索按 UA 声明归类，每条请求只进一个桶。双用途爬虫 PetalBot、Amazonbot 归 AI。未验证公司身份，不能据此做访问控制。未知工具特征单列。地区只分 SG 与其他，不按云厂商或国家排除访客。
* 旧版基线仍保留作趋势对照。只用新分类回答访问质量问题。聚合引擎仅写类别、固定标签、地区组，不写原始地址、UA、URL 或访客 ID。统计异常不会阻塞应用响应。公开交互端点可能被伪造，不用于结算。

## 内部测试约定

生产站自动化首个请求前设置域限定 Cookie。Playwright 推荐如下，仅限独立测试上下文，结束时关闭。

```js
await context.addCookies([{ name: "sn_internal", value: "1", url: "https://skillnav.dev", secure: true }]);
```

HTTP 监控用专用 UA SkillNav-Monitor/1 或只向本站发 X-SkillNav-Internal: 1。带该头的 HTML 响应会给当前浏览器写会话 Cookie。手工验收使用独立上下文，清除 sn_internal 恢复统计。标记优先于爬虫分类，只影响统计。未标记的历史外部脚本无法追认。webdriver 仅能在前端跳过交互与埋点，边缘请求需带标记。

## 上线与复核

1. 确认账户启用 Workers Analytics Engine，部署权限支持 TRAFFIC 绑定，读取令牌有 Account Analytics Read。默认复用 CF_ANALYTICS_TOKEN，可另设只读 CF_TRAFFIC_READ_TOKEN。勿将写入令牌放进周报。无需建表，首次写入生成 skillnav_traffic_v1。
2. 部署后用隔离上下文分别验证内部标记、普通浏览器交互与爬虫 UA，检查分类与 SG 分项。重复点击应去重，带标记的页面不加载应用内分析脚本，不写点击。Cloudflare 自行注入的分析不属于此控制范围。
3. 首个完整自然日结束后查 Actions 摘要。HTTP 401/403 检查凭据和权限，空表检查绑定、部署时间和真实流量。覆盖不足七天有警告，覆盖天数不能证明当天完整。原工作流手动触发还会执行百度推送等既有步骤。
4. 回退时一并还原 worker 入口、客户端及报表代码，不删除已生成的报表。

## 选择与证据

复用现有 Cloudflare 和周报流程。Umami 当前套餐缺 API，Web Analytics 的 PV 无法关联每次抓取，安全日志抽样也不适合逐会话去重。采用 [Workers Analytics Engine](https://developers.cloudflare.com/analytics/analytics-engine/sql-api/) 加固定维度计数。替代用总 PV 和跳出率猜测真人数的方式，不新增调度器。

本地执行 node --test scripts/traffic-quality.test.mjs，覆盖真实日志中出现的 UA 类型、内部排除、交互去重、窗口、抽样加权和缺数。真实写入、读取权限、定时运行及线上流量仍需部署后复核。
