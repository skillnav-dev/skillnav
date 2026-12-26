# SkillNav · 接手与协作

项目代号 `SkillNav`。有内部权限的协作者在 Notion 搜索 **SkillNav｜当前上下文与迭代入口**，从卡片打开 **SkillNav｜功能决策表**，按编号查本次决定。公开仓库只留代号、功能编号和公开证据。不得贴内部地址、凭据或受限样本。

外部贡献者请从 [Issues](https://github.com/skillnav-dev/skillnav/issues) 和[功能索引](docs/features.md)进入。找不到决定或无权读取时，列出缺口和待确认项，按公开范围复现问题，不推断优先级或批准状态。

## 接手顺序

1. 先回答服务对象与阶段、已定结论、实测与未测、禁止事项、下一步和批准人。只读相关功能行、任务、规格段落与证据。
2. 取舍与验收标准看功能决策行，进度看原 Issue / PR，技术约束看 [CLAUDE.md](CLAUDE.md#key-rules) 和 [ADR](docs/adr/)，实际行为看代码和有版本的测试。硬性安全规则始终有效。资料冲突时记录差距，保留各自依据。
3. 开发前读 [CLAUDE.md](CLAUDE.md#commands) 的命令、规范与工作方式，先给方案并取得批准。遵守[目录审核规则](docs/adr/009-strict-catalog-rebuild.md)。合并、上线分别需要负责人明确批准。推送 main 会触发[部署](.github/workflows/deploy.yml)，合并前核对两项授权。
4. 任务标题以功能编号开头，PR 正文写编号及关联任务。无对应功能就写明原因。内部功能行回链公开任务。收工在原任务或 PR 留版本、改动、证据、未测、下一步。决定、实现、验收、发布分别核对。
5. 阶段、长期要求或下一步变化时当场更新同一张入口卡。仅有未推送改动需要交接时才写 [HANDOFF.md](HANDOFF.md)，带日期、基准提交、风险和续办任务。主线前进后先重核。

[文档索引](docs/README.md) · [收录检查](docs/ops-data/index-status/) · [工作流记录](https://github.com/skillnav-dev/skillnav/actions)
