# SkillNav #108：同仓同名 Skill 候选对只读审计

日期：2026-12-22 · 代码基线：`d66ab4e8` · 性质：只读，未改数据库、未联网、未访问生产

## 1. 结论

1. **本次仓内审计不能确认当前 17 对名单。** [#108](https://github.com/skillnav-dev/skillnav/issues/108) 记录了历史候选数和 PPT 示例，当前基线不含数据库快照。
2. **已确认两种写入规则可造成重复。** 两个同步任务曾导入同一个仓库 `anthropics/skills`，一个写 `anthropic-<name>`，一个写 `anthropic--<name>`。旧任务已在 `deeac788`（2026-12-11）删除。
3. **不能只比 `github_url`。** 旧任务把它写成仓库根地址，目录只存在 `source_url` 里。只比 `github_url` 会漏判，只比仓库加名称又证明不了是同一目录。
4. **现在不具备合并、隐藏或删除的条件。** 先用第 6 节的只读查询取快照，再逐对判定。
5. **有一个现存风险与名单无关：** `Publish Whitelist` 可能把已隐藏的旧行重新发布，见 5.1。

建议方向：保留 `anthropic--<name>`，旧行只隐藏不删除，并为旧地址逐条加 301。前提是该对通过第 6 节的判定。

## 2. 证据等级

| 标记 | 含义 |
|---|---|
| 已证实 | 当前代码、git 历史或仓库内运营数据直接可见 |
| 推导 | 由代码规则算出，未与线上行核对 |
| 未知 | 仓库内没有证据 |

## 3. 两种行是怎么写出来的（已证实）

| 字段 | 旧行 `anthropic-<name>` | 新行 `anthropic--<name>` |
|---|---|---|
| 写入者 | `deeac788~1:scripts/sync-anthropic-skills.mjs`（已删） | `scripts/lib/curated-adapters.mjs:41`、`scripts/sync-curated-skills.mjs:289` |
| `source` | `anthropic` | `curated` |
| `author` 默认值 | `anthropic` | `anthropics` |
| `github_url` | `https://github.com/anthropics/skills`（仓库根） | `…/tree/main/<目录>` |
| `source_url` | `…/tree/main/<目录>` | `…/tree/main/<目录>` |
| ref | `main` | `main` |
| 扫描范围 | 所有以 `SKILL.md` 结尾的文件 | 仅 `skills/` 下的 `SKILL.md` |
| `security_score` / `is_verified` | 写死为 `safe` / `true` | `unscanned` / 不写 |

由此得出：

- 唯一索引 `idx_skills_dedup` 包含 `source`（`supabase/migrations/001_initial_schema.sql:56`），两行来源不同，所以数据库不会拦住这种重复。
- `author` 默认值不同，不能要求作者相等才算一对。
- 两边的 slug 都只取最后一级目录名。`skills/a/foo` 和 `skills/b/foo` 会得到相同名称，**名称相同不等于路径相同**。
- 旧行的 `safe` 和 `is_verified` 是写死的默认值，不是扫描或审核结果，合并时不能当作可信字段搬过去。
- 上表是脚本写入时的形态。`backfill-skill-source-paths.mjs` 之后可能把已发布旧行的 `github_url` 改成目录地址，线上现值未知。

现有保护的边界：`hasLegacySlug`（`scripts/lib/curated-identity.mjs:27`）只比仓库和 slug，作用是阻止再插入新行。它不核对目录，不能当作重复的证明，也不会清理已有的行。

## 4. 证据映射

### 4.1 新行一侧：仓库内能看到 13 个 slug

下表**不是 17 对名单**，只说明这些新 slug 在仓库里出现过。"预期目录"按适配器规则推导；上游若有分类层级，实际路径会不同。ref 均为推导值 `main`。

| 新 slug | 仓库内证据 | 预期目录（推导） | 对应旧行 |
|---|---|---|---|
| `anthropic--brand-guidelines` | `src/data/roles.ts:159` | `skills/brand-guidelines` | 未知 |
| `anthropic--canvas-design` | `src/data/roles.ts:160` | `skills/canvas-design` | 未知 |
| `anthropic--doc-coauthoring` | `src/data/roles.ts:137` | `skills/doc-coauthoring` | 未知 |
| `anthropic--docx` | `docs/ops-data/index-status/2026-12-21.md:90` | `skills/docx` | 未知 |
| `anthropic--frontend-design` | `src/data/packs.ts:38`、`src/data/roles.ts:37`、`docs/ops-data/traffic-detail/2026-12-21.md:129` | `skills/frontend-design` | 未知 |
| `anthropic--internal-comms` | `src/data/roles.ts:146` | `skills/internal-comms` | 未知 |
| `anthropic--mcp-builder` | `docs/ops-data/index-status/2026-12-21.md:89` | `skills/mcp-builder` | 未知 |
| `anthropic--pdf` | `src/data/packs.ts:108` | `skills/pdf` | 未知 |
| `anthropic--pptx` | `src/data/roles.ts:138` | `skills/pptx` | 任务描述提到 `anthropic-pptx`，行内容未知 |
| `anthropic--skill-creator` | `docs/ops-data/index-status/2026-12-21.md:88` | `skills/skill-creator` | 未知 |
| `anthropic--web-artifacts-builder` | `docs/ops-data/index-status/2026-12-21.md:87` | `skills/web-artifacts-builder` | 未知 |
| `anthropic--webapp-testing` | `src/data/roles.ts:56`、`docs/ops-data/index-status/2026-12-21.md:86` | `skills/webapp-testing` | 未知 |
| `anthropic--xlsx` | `src/data/packs.ts:107`、`src/data/roles.ts:111`、`docs/ops-data/index-status/2026-12-21.md:85` | `skills/xlsx` | 未知 |

若候选确为 17 对，至少还有 4 个名称在仓库内没有证据，不作猜测。

### 4.2 数量对不上的地方

ADR-007 记录 2026-08-23 时有 18 条 `source='anthropic'`，任务说 17 对，差 1。可能的解释是旧任务会收录 `template/SKILL.md`，而新任务排除了它（`scripts/lib/curated-identity.test.mjs:41`）。**这只是推测**，旧任务在此后也可能增加过行。

### 4.3 旧行现在是什么状态

证据互相不完全一致，所以判为未知：

- `deeac788` 的提交说明称它们是 "hidden duplicates"。
- 但 2026-11-01 的白名单发布按仓库匹配，不区分 `source`，旧行当时有可能被重新发布。
- `backfill-skill-source-paths.mjs:81` 专门处理"两个公开地址指向同一目录"，说明写它时至少考虑过两行同时公开。

## 5. 风险与外部链接保留

### 5.1 白名单发布会把旧行带回来（代码已证实，是否命中未知）

`scripts/publish-whitelist.mjs:71` 读取所有状态的行，`:105` 只按仓库匹配。`anthropics/skills` 在白名单内，而 `scripts/catalog/skills-whitelist.json` 没有 `exclude`。旧行只要有 `name_zh` 和 `description_zh`，下一次 `--apply` 就会发布它。

任何隐藏操作之前，都应先把确认过的旧 slug 写进 `exclude`，否则隐藏结果留不住。

### 5.2 旧地址涉及的入口

| 入口 | 当前行为 | 处理要求 |
|---|---|---|
| `/skills/<旧>` | 非 `published` 返回 404（`src/lib/data/skills.ts:95`） | 单跳 301 到 `/skills/<新>` |
| `/en/skills/<旧>` | 同上 | 单独 301 到 `/en/skills/<新>`，不能跳到中文页 |
| `/badge/skills/<旧>.svg` | 非 `published` 返回 404（`src/app/badge/[type]/[slug]/route.ts`） | 外部 README 可能引用，单独 301 |
| `/skills/<旧>/opengraph-image*` | 按 slug 取数据 | 核对社交平台旧缓存，可不跳转 |
| Giscus 评论 | 按 `pathname` 绑定（`src/components/shared/giscus-comments.tsx:34`） | 跳转不会迁移评论，先查旧路径有无讨论 |
| 站内引用 | `packs.ts`、`roles.ts` 都用新 slug | 无需改 |
| 站点地图 | 只收 `source='curated'`（`src/lib/data/skills.ts:350`） | `source` 未变的旧行不在内，无需改 |

- **目前没有 Skill 跳转。** `next.config.ts:10` 只处理模型对比页，所以旧地址一旦隐藏就是 404。
- **ADR-009 写明不做批量 301。** 那里针对的是没有对应内容的数千个页面。这里每条都有同内容目标，建议作为例外，但需要负责人确认。
- **上线顺序：** 先确认新页已发布且返回 200，再加跳转，最后隐藏旧行。反过来会产生 404 空窗，或跳到 404。
- **上游链接：** 保留新行的目录级 `github_url`。仓库根地址会让安装命令缺少 `--skill`，装下整个仓库（`src/lib/skill-install.ts:72`）。

外链存量未知。仓库内的索引和搜索样本没有出现旧 slug，但索引检查每次只抽 8 个 Skill，搜索数据也只含有展示的页面，**不能据此认为没有外链**。

### 5.3 按 slug 或 ID 关联的数据

| 数据 | 关联键 | 合并时的影响 |
|---|---|---|
| `tool_permissions` | `(item_type, slug)` | 旧行若有已审核的 `final`，新页不会显示，需人工迁移 |
| `stars_snapshots` | `(tool_type, tool_slug, date)` | 历史不会自动合并；同日两行有唯一键冲突 |
| `outbound_clicks` | `item` / `path` 文本 | 保留原记录，不改写 |
| `skills.similar_skills` | UUID 数组 | 查是否有行引用旧行的 `id` |

另外比较两行的中文名称、中文介绍、编辑点评、评分、`quality_tier` 和 `created_at`。新行为空而旧行有值的，由编辑决定是否搬。

## 6. 取得真实名单

由有权限的人在获批后执行。以下查询只读，本次**未执行**。用全连接是为了同时看到只有一侧的行。

```sql
BEGIN TRANSACTION READ ONLY;

WITH legacy AS (
  SELECT substr(slug, length('anthropic-') + 1) AS stem, *
  FROM skills
  WHERE slug LIKE 'anthropic-%' AND slug NOT LIKE 'anthropic--%'
    AND (github_url ILIKE '%github.com/anthropics/skills%'
      OR source_url ILIKE '%github.com/anthropics/skills%')
), canonical AS (
  SELECT substr(slug, length('anthropic--') + 1) AS stem, *
  FROM skills
  WHERE slug LIKE 'anthropic--%'
)
SELECT stem, to_jsonb(l) AS legacy_row, to_jsonb(c) AS canonical_row
FROM legacy l FULL JOIN canonical c USING (stem)
ORDER BY stem;

ROLLBACK;
```

导出文件放在已忽略的 `/data` 下，不提交。记录导出时间、行数和 SHA-256。结果不是 17 对时，以快照为准并解释差额。

### 逐对判定

| 判定 | 条件 | 处理 |
|---|---|---|
| `same-folder` | 仓库、目录、ref 都一致 | 可进入合并候选 |
| `same-folder-ref-differs` | 目录一致，ref 不同 | 人工比较两个 ref 的内容 |
| `different-folder` | 目录或大小写不同，或分支名含斜杠 | 不合并，人工核对 |
| `unknown-path` | 缺目录，或同一行两个地址互相矛盾 | 不合并，先补证据 |
| `not-same-repo` | 仓库不同 | 不是一对 |
| `legacy-only` | 没有新行 | 不隐藏、不跳转 |

`main` 是会移动的分支。要证明内容相同，还需记录核对时的上游提交号和 `SKILL.md` 的 blob SHA；这一步要联网，本次未做。

## 7. 仍然未知

- 17 对的名单，以及每对的 `status`、目录、中文文案和编辑字段。
- 旧 slug 的外链、徽章引用和评论数量。
- 上游目录现在是否还存在、是否改名。
- `scripts/lib/curated-identity.test.mjs:34` 用到 `academy-guide` 和 `discernment-nudge`。它们是测试样例，不能证明线上存在同名旧行。
- 主工作树的 `/data` 可能有本地快照。该目录在本次允许范围之外，未读取。

## 8. 回滚检查

**现有工具不够用。** `unpublish-catalog.mjs` 的快照只含 `slug`、`status`、`quality_tier`，不支持只选这 17 个 slug，恢复时一律改成 `published`。夜间备份保留 7 天，整库恢复会覆盖其他写入，只适合兜底。

执行前：

- [ ] 保存两侧整行，以及 `tool_permissions` 和 `stars_snapshots` 的关联行，核对行数与哈希。
- [ ] 手动跑一次数据库备份，并确认最近一次恢复演练成功。
- [ ] 每对都是 `same-folder`，新行为 `published`，中英文新页都返回 200。
- [ ] 旧 slug 已加入白名单 `exclude`，`Publish Whitelist` 预演不再列为待发布。
- [ ] 确认执行期间没有同步或发布任务在跑。

执行时：

- [ ] 只改 `status`，不删行，不改 slug。
- [ ] 每行以 `slug`、`source`、`github_url` 和原 `status` 为条件，影响行数必须等于 1，否则停止。
- [ ] 先做 1 对，验证后再做其余。

执行后：

- [ ] 旧中文页、英文页、徽章各自单跳 301，且落在同语言目标的 200 页面。
- [ ] 隐藏数等于批准数，新行除批准字段外没有变化。
- [ ] 等过 24 小时 ISR 窗口再判定页面结果。
- [ ] 下一次周同步后，没有新增重复行。

回滚：

- [ ] 按快照逐行恢复**原来的** `status`，本来就隐藏的保持隐藏。
- [ ] 恢复前核对当前值仍是本次写入的值，避免覆盖他人改动。
- [ ] 同时撤掉对应跳转，否则旧页恢复了也访问不到。301 会被浏览器和搜索引擎缓存，撤销不会立即生效；试运行可先用 302。
- [ ] `updated_at` 由触发器改写，不会还原，对比时排除它。

**不要误删新行。** 只要旧行还在，`hasLegacySlug` 就会阻止同步重建新行，隐藏的旧行也一样。

## 9. 离线夹具

- `scripts/lib/__fixtures__/same-repo-skill-pairs.synthetic.json`：10 个虚构案例，名称均为 `demo-*`。
- `scripts/lib/same-repo-skill-pairs.test.mjs`：验证第 6 节的判定，以及现有保护的边界。判定函数只存在于测试内，没有接入生产脚本。

```bash
node --test scripts/lib/same-repo-skill-pairs.test.mjs
```

独立离线测试通过 11/11，未连接数据库。

## 10. 需要负责人决定

1. 是否批准第 6 节的只读导出，由谁执行。
2. 是否同意对这批旧地址做逐条 301，作为 ADR-009 的例外。建议同意。
3. 是否先单独修 5.1 的白名单缺口。建议先修，它不依赖 17 对全部判定完，但仍需已确认的旧 slug。
