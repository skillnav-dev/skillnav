---
slug: ai-reverse-engineering-skills
title: "AI Reverse Engineering: 10 Agent Skills Plus Craft Anything, With Licenses Checked"
title_zh: "AI 逆向专题：10 个逆向 Skill 与 Craft Anything，按场景选、许可逐条核过"
summary: "Eleven open-source Skills and agent tools for reverse engineering with coding agents, grouped by scenario (binaries and apps, Android, front-end JS, product rebuilds, CTF and security research), each with its repository, license and status checked on 2026-12-12. For learning, CTF and authorized targets only."
summary_zh: "让 Claude Code 等编码 Agent 做逆向分析的 11 个开源 Skill 与工具，按二进制与应用、安卓、前端 JS、产品复刻、CTF 与安全研究五个场景分组，每条写明原仓库、许可证和收录状态，2026-12-12 逐条核对。仅限学习、CTF 和自有或已授权的目标。"
article_type: guide
relevance_score: 4
---

AI Agent 做逆向分析，已经有成套的 Skill 和集成方案：拆安卓包、追前端签名、读二进制、分析产品功能，再照着做出自己的版本。本专题收录铁锤人（@lxfater）整理的 10 个逆向方向 Skill，外加 ArtCraft 团队开源的 Craft Anything，按使用场景分组，逐条标出原仓库、许可证和收录状态。

> **仅限学习研究。** 本页所有项目只适合学习、研究、CTF，以及分析你**自己拥有**或已获**明确书面授权**的软件、App 和网站。仓库里的免责声明不能替使用者免责，逆向第三方软件可能违反用户协议、著作权或当地法律。本页只介绍项目，不转载技能内容，也不提供绕过、破解或攻击步骤。

如果你还不熟悉 Skill 和 MCP 的区别，可以先看 [什么是 MCP](/learn/what-is-mcp) 和 [什么是 AI Agent](/learn/what-is-agent)。

## 先看结论：按场景选

| 场景 | 推荐先看 | 形态 | 许可 |
|---|---|---|---|
| 桌面应用、二进制、Electron | REA | Skill + MCP 服务 | MIT |
| 同上，不想起 MCP 服务 | leanrea | 单个 SKILL.md | MIT |
| 想要一个完整工作台 | Open-ReverseLab | 桌面工作区 + MCP | Apache-2.0 |
| 安卓 APK | android-reverse-engineering-skill | Skill | Apache-2.0 |
| 前端 JS 签名与混淆 | hello_js_reverse_skill | Skill | Apache-2.0 |
| 前端签名自动化定位 | js-reverse-automation--skill | Skill | Apache-2.0 |
| 研究一个产品再做自己的版本 | Craft Anything | CLI + MCP | MIT 或 Apache-2.0 |
| 同上，偏完整开发流程 | replica-skill | 11 个子 Skill | MIT |
| CTF 比赛与练习 | ctf-skills | 按题型拆分的 Skill | MIT |
| 授权渗透与安全研究 | reverse-skill | Skill 路由包 | MIT |
| 配合 IDA 做深度分析 | reverse-skills | 8 个子 Skill | 待核实 |

## 一、桌面应用与二进制

### REA（Reverse Engineer Anything）

把 JS、Electron、原生二进制等分析工具通过 MCP 接进编码 Agent，让 Agent 从应用行为一路追到底层实现，并给出证据和分析局限。它已收录在 SkillNav 精选目录，可在 [REA 技能页](/skills?repo=morluto/rea) 查看。

- 仓库：[morluto/rea](https://github.com/morluto/rea)
- 许可：MIT，另附免责声明和第三方组件许可目录
- 注意：GitHub 上有多个同名或近似仓库，认准 morluto/rea

### leanrea

一个约 8 KB 的 SKILL.md，不起 MCP 服务，直接指导 Agent 调用本机已有的命令行逆向工具（asar、otool、jadx、Ghidra 等）。README 附有与 REA 的对比，属于作者自测，SkillNav 未独立复核。适合不想多装一层服务、只想要一份方法说明的人。

- 仓库：[aicodeking/leanrea](https://github.com/aicodeking/leanrea)
- 许可：MIT

### Open-ReverseLab

开源的 AI 逆向工作台，提供 Windows 桌面端和 MCP 服务，对接 Ghidra、Frida、x64dbg、Rizin，把知识库、工具调用和证据报告放进同一个工作区，可以按目标并行推进多个分析任务。

- 仓库：[LING71671/open-reverselab](https://github.com/LING71671/open-reverselab)
- 许可：Apache-2.0（11 月初核查时为 GPL-3.0，现已改为 Apache-2.0），另附中英文免责声明
- 注意：同名仓库多为个人副本

## 二、移动端

### android-reverse-engineering-skill

反编译 APK 和 XAPK，借助 Kotlin 元数据恢复被 R8 混淆的类名，并提取 Retrofit、OkHttp、Ktor、Apollo 等框架的接口与网络调用。对 Kotlin 写的 App 尤其友好。

- 仓库：[SimoneAvogadro/android-reverse-engineering-skill](https://github.com/SimoneAvogadro/android-reverse-engineering-skill)
- 许可：Apache-2.0，另附第三方声明
- 注意：另有同名 fork 类仓库，认准作者 SimoneAvogadro

## 三、前端 JS

### hello_js_reverse_skill

面向前端签名分析和接口改版回归的方法论 Skill，覆盖混淆分析、签名追踪、Cookie 归因、WASM 与对照实验。它更强调"问题在哪一层、做到什么证据才算收口"，配套作者自己的浏览器 MCP 使用。

- 仓库：[WhiteNightShadow/hello_js_reverse_skill](https://github.com/WhiteNightShadow/hello_js_reverse_skill)
- 许可：Apache-2.0（11 月初核查时仓库还没有许可文件，现已补上）

### js-reverse-automation--skill

结合 chrome-devtools-mcp、JSRPC、Flask 与 Burp autoDecoder，把定位前端 JS 签名的分析流程自动化。Skill 本体在仓库的 js-reverse-automation 子目录。

- 仓库：[Fausto-404/js-reverse-automation--skill](https://github.com/Fausto-404/js-reverse-automation--skill)
- 许可：Apache-2.0

## 四、研究一个产品，再做自己的版本

### Craft Anything

先研究、再构建：收集目标的外观、布局和行为，交给编码 Agent 做出你自己的版本，并在多种屏幕宽度下做差异检查，提供 CLI 和 MCP 两种接口。分"净室模式"（只用外部可见的信息）和"深度模式"（分析代码与脚本）。构建优先支持本机已登录的 Claude Code；README 写明 Codex 适配尚未在真实安装上验证，另可通过 ACP 接入 Copilot CLI、Grok 等。

- 仓库：[storytold/craft-anything](https://github.com/storytold/craft-anything)
- 许可：MIT 或 Apache-2.0 双许可。ArtCraft 名称和 logo 是商标，不在许可范围内
- 注意：README 要求只用于自己拥有或获准检查的软件，不复制他人的 logo、图片和文字

### replica-skill

由 recon、architect、design、backend、build、test、diff、deploy 等 11 个子 Skill 组成的完整流程：从公开页面和操作流程分析一个产品，再做架构、开发、测试和差异对比。

- 仓库：[Jakeschincariol/replica-skill](https://github.com/Jakeschincariol/replica-skill)
- 许可：MIT
- 注意：做"复刻"时，不要照搬他人的品牌、商标和内容，只学功能思路

## 五、CTF 与安全研究

### ctf-skills

按 CTF 题型拆分的 Agent Skill，覆盖 web、pwn、crypto、reverse、forensics、osint 等，每类配解题思路和工具依赖，遵循通用的 Agent Skills 规范，可装进多种编码 Agent。

- 仓库：[ljagiello/ctf-skills](https://github.com/ljagiello/ctf-skills)
- 许可：MIT
- 范围：限 CTF 赛题与练习环境

### reverse-skill

逆向、授权渗透测试与安全研究的 Skill 路由包：先判断目标场景，再选分析方法、工具链和报告流程，分 Windows 和 Kali 两套入口，工具链按需安装。

- 仓库：[zhaoxuya520/reverse-skill](https://github.com/zhaoxuya520/reverse-skill)
- 许可：主体 MIT；README 说明它通过命令行或 MCP 调用的部分工具采用 AGPL-3.0 等各自的许可
- 范围：README 自述仅限合法安全研究、CTF 和自有或明确授权的目标

### reverse-skills

配合 IDA 导出的反编译结果使用，含符号分析、结构重建、动态插桩、模拟调试等 8 个子 Skill，其中部分子 Skill 面向移动端加固应用的安全分析，敏感度较高。

- 仓库：[P4nda0s/reverse-skills](https://github.com/P4nda0s/reverse-skills)
- 许可：**待核实**。README 写"MIT"，但仓库里没有许可文件，GitHub 也未识别出许可证。在作者补上许可文件之前，本页只做链接介绍

## 收录说明

- **核查日期**：2026-12-12。许可证以仓库里的许可文件为准，仓库仍在更新，使用前请再看一眼。
- **仓库匹配**：铁锤人的原帖只列了名称，没有附仓库链接，前 10 项的仓库由 SkillNav 编辑按名称在 GitHub 检索匹配。如发现匹配有误，欢迎反馈。
- **不写热度**：Star 数变化快，本页不做热度排名。
- **想看更多**：[AI Agent 专题](/topics/agent)、[MCP 专题](/topics/mcp) 和 [AI 编码专题](/topics/ai-coding) 汇总了相关工具与最新资讯。

## 来源

- 铁锤人「10 大逆向 Skill」清单：<https://x.com/lxfater/status/2118943523915317709>
- Craft Anything 介绍帖：<https://x.com/shao__meng/status/2119056100565946630>
- 各项目仓库：见上文每条的链接
