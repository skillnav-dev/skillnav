# ADR-010: 日报邮件订阅用 Resend 营销版 + 站内双重确认

Date: 2026-12-13
Status: proposed（PR 合并且 Resend 配好后改为 accepted）

## 背景

- 日报（`/daily`）每天生成、人工审核，目前只有 RSS 和公众号/X/知乎/小红书的复制稿，没有能让读者"留下来"的订阅渠道。
- 站内两张"订阅"卡片（首页 `NewsletterCta`、文章/周刊 `InlineNewsletterCta`）只链到 X 和周刊，design-spec 标注为 "Resend not integrated"。
- 目标：4 周内 100 位邮件订阅者。约束：优先免费；12/12–1/9 只做打捞与发布，不开新坑；不新增依赖为佳。
- 公众号：仓库计划文档（2026-05 remediation）写的是"账号若未注册"，目前没有可用账号；注册需要本人实名，不在本次范围。

## 对标（2026-12-12 读取各家页面）

| 样本 | 订阅做法 | 可借的点 | 不借的点 |
|---|---|---|---|
| TLDR AI（tldr.tech/ai） | 首屏一个按钮"Sign Up"，"free daily email"，"1.2M readers" | 首屏放表单；写清"每天一封、免费" | 百万级社会证明我们没有，不编数字 |
| AIBase AI 日报（news.aibase.com） | 输入邮箱直接订阅，条款写明每封带"退订"、不转给第三方 | 文案里写清退订与不外泄 | 单次确认：中文邮箱（QQ/163）对无效地址和投诉敏感，单确认会拖累发信信誉 |
| The Rundown AI（beehiiv） | 订阅后跳欢迎页，引导查收邮件 | 提交后提示"去收件箱/垃圾箱确认" | beehiiv 本身（见下） |
| 某中文 AI 周刊（掘金自述） | 公众号引流 + 邮件推送 | 公众号适合做二期入口 | 没有订阅数据可参照 |

## 服务商比较（2026-12-12 官网价格页）

| 选项 | 免费额度 | 每天自动发日报 | 结论 |
|---|---|---|---|
| **Resend 营销版** | 1,000 位联系人免费，发送量不限；事务邮件 100 封/天、3,000 封/月 | API 建 Broadcast 即发，退订链接 `{{{RESEND_UNSUBSCRIBE_URL}}}` 自带 | **采用** |
| Buttondown | 100 位以内免费 | RSS 转邮件是每月 +$9 的付费项 | 不采用：目标刚好等于免费上限，自动发信要付费 |
| beehiiv | 2,500 位以内免费 | RSS-to-Send 与 Send API 在 Pro（月付 $109） | 不采用：免费版只能手动排版发信 |
| 自建 SMTP / 自管名单表 | — | 要自己做退订、退信、投诉处理 | 不采用：合规与信誉成本高 |
| 公众号 | — | 现有 `content_wechat` 可直接粘贴 | 二期：等账号注册后在 `/newsletter` 加二维码 |

Resend 也是 CLAUDE.md 技术栈表里早就定下的邮件服务，不新增依赖（直接用 `fetch` 调 REST API）。

## 决定

1. **入口位置**：首页订阅区、`/daily` 列表页顶部、每期日报正文后、文章页与周刊页正文后，外加可单独分享的 `/newsletter` 落地页（发 X、V2EX、即刻时用这个链接）。
2. **双重确认**：表单提交只发一封确认信，链接里是 48 小时有效的 HS256 JWT（`jose`，与后台会话同法）；点击后才把地址加入 Resend 联系人分组。名单只存在 Resend，不建表。
3. **防刷**：隐藏蜜罐字段；接口不透露某地址是否已订阅。免费档确认信每天最多 100 封，够 4 周 100 人的目标。
4. **发送**：`scripts/send-daily-email.mjs` 取最近 2 天内最新的已审核日报，建 Resend Broadcast 发给分组，写 `brief_publications(channel='email')` 防重发。GitHub Actions 每小时（北京 08:17–22:17）检查一次；没配密钥时几秒内跳过。
5. **正文**：复用公众号排版器（内联样式，邮件客户端兼容），替换页脚为"网页版 + 往期 + 一键退订"；先转义正文里的 HTML。
6. **度量**：Umami 事件 `newsletter_submit` / `newsletter_confirm_sent` / `newsletter_confirmed` / `newsletter_error`，带 `source` 区分入口。

## 成功判据与失效条件

- 判据：上线 4 周内确认订阅 ≥ 100；确认率（confirmed / confirm_sent）≥ 50%；每期退信率 < 2%。
- 重开信号：确认率 < 30%（确认信进垃圾箱或文案不行）→ 检查域名 DMARC、换发件子域；订阅人数接近 1,000 → 评估 Resend 付费档（$40/月 5,000 人）或迁移；Resend 免费营销额度变化 → 重扫本表。
- 已知局限：部分企业邮箱的安全网关会预先打开邮件里的链接，可能替读者点了确认；对个人邮箱影响小，先接受。
- 流量前提：GSC 近期点击很少，单靠站内自然流量很难到 100，需要配合 X/社区分发 `/newsletter` 链接。

## 上线前需要本人完成

1. 注册 Resend，验证发信子域（建议 `updates.skillnav.dev`，在 Cloudflare DNS 加 Resend 给的 SPF/DKIM 记录，并加一条 DMARC）。
2. 在 Resend 建联系人分组（Segment），拿到分组 ID；建一个 API key（要选 Full access：加联系人和建 Broadcast 都需要，只能发信的 Sending access 不够）。
3. Cloudflare Worker 加 4 个密钥：`RESEND_API_KEY`、`RESEND_SEGMENT_ID`、`NEWSLETTER_FROM`、`NEWSLETTER_SECRET`；GitHub Actions 加前 3 个。
4. 合并并部署。没有这些密钥时，表单会提示"邮件订阅还没开放"，所以密钥要先于合并配好。
