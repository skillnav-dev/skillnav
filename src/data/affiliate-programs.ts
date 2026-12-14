/**
 * Single registry of affiliate / referral programs SkillNav takes part in or
 * plans to join. Pages never hard-code referral URLs: they read
 * AFFILIATE_OVERRIDES (derived below), keyed by the free-token row id
 * (`src/data/free-tokens.ts`), so one row here lights up the free-quota
 * table, provider page, model pages, compare/best/alternatives pages, the
 * coding-plan cards and /about/affiliate together.
 *
 * To go live with a new program (see docs/specs/affiliate-ops.md):
 *   1. The owner signs up on the program's own page and gets the link.
 *   2. Paste it into `url`, set `status: "live"` and `liveSince`.
 *   3. Run `npm run check:affiliate`, open a PR, merge.
 */

export type AffiliateStatus =
  /** Link is on the site */
  | "live"
  /** Program checked, waiting for the owner to apply */
  | "to_apply"
  /** Applied, waiting for approval */
  | "applied"
  /** Program not confirmed on an official page yet */
  | "to_verify"
  /** Taken off the site (expired, rejected, terms changed) */
  | "paused";

export interface AffiliateProgram {
  /** Free-token row id the link attaches to (`FreeTokenItem.id`) */
  id: string;
  /** Vendor as shown on the site */
  vendor: string;
  /** Name of the vendor's program */
  program: string;
  /** Which users the program pays for */
  market: "cn" | "intl";
  /** Payee decided 2026-11-30: individuals on both sides */
  payee: "cn_individual" | "intl_individual";
  status: AffiliateStatus;
  /** Referral URL; only read when status is "live" */
  url?: string;
  /** Official page describing the program, for applying and re-checking terms */
  programUrl?: string;
  /** Our summary of the terms that matter for how we promote (not legal text) */
  terms: string;
  /** Last date someone read the program's own terms page (YYYY-MM-DD) */
  termsCheckedAt?: string;
  liveSince?: string;
}

export const AFFILIATE_PROGRAMS: AffiliateProgram[] = [
  // ---- Live -------------------------------------------------------------
  {
    id: "siliconflow",
    vendor: "硅基流动",
    program: "邀请奖励",
    market: "cn",
    payee: "cn_individual",
    status: "live",
    url: "https://cloud.siliconflow.cn/i/cpZlRoZv",
    terms: "邀请链接；奖励规则未在本仓库记录，下次复核时补上官方页面。",
    liveSince: "2026-12-03",
  },
  {
    id: "z-ai-zhipu-ai",
    vendor: "智谱 BigModel",
    program: "邀请返佣",
    market: "cn",
    payee: "cn_individual",
    status: "live",
    url: "https://www.bigmodel.cn/invite?icode=ZJjyZVA6Im2s0tGsooIiMrC%2Fk7jQAKmT1mpEiZXXnFw%3D",
    terms: "邀请链接，站内同时用于 API 免费额度和 GLM Coding Plan 卡片；奖励规则未在本仓库记录，下次复核时补上官方页面。",
    liveSince: "2026-12-03",
  },
  {
    id: "aliyun-bailian",
    vendor: "阿里云",
    program: "云大使",
    market: "cn",
    payee: "cn_individual",
    status: "live",
    url: "https://www.aliyun.com/minisite/goods?userCode=n8tlbu7p",
    programUrl: "https://developer.aliyun.com/article/1738497",
    terms:
      "按产品类别 5%–35%，大模型与 Agent 产品 10%–35%；归因 90 天，30 天内买大模型产品延长到 365 天；只计大陆用户；规则按月调整。",
    termsCheckedAt: "2026-11-30",
    liveSince: "2026-12-03",
  },

  // ---- Next round (provider pages already exist; only the link is missing)
  {
    id: "tencent-hunyuan",
    vendor: "腾讯云",
    program: "推广大使",
    market: "cn",
    payee: "cn_individual",
    status: "to_apply",
    terms:
      "新客 20%，按星级最高 35%，单客户单笔封顶 5,000 元；月结、代扣个税；只收实名个人。规则里「是否含首购」一处前后矛盾，申请时确认。",
    termsCheckedAt: "2026-11-30",
  },
  {
    id: "huawei-modelarts",
    vendor: "华为云",
    program: "奖励推广计划",
    market: "cn",
    payee: "cn_individual",
    status: "to_apply",
    programUrl: "https://support.huaweicloud.com/cps_agreement/cps_agreement_0000001.html",
    terms:
      "只收实名个人会员；计被推广用户注册后 30 天内首购实付金额，扣退款；月度对账、代扣个税。禁止夸大优惠、冒用华为云名义或仿冒官网页面；转载官方信息要注明「不代表华为云官方观点」。",
    termsCheckedAt: "2026-12-12",
  },
  {
    id: "volcengine-ark",
    vendor: "火山引擎",
    program: "火山方舟邀请 / 推广计划",
    market: "cn",
    payee: "cn_individual",
    status: "to_verify",
    terms:
      "官方推广条款尚未核实。方舟 Coding Plan 文档提到一个「9.5 折裂变活动」，可能带推荐奖励，规则需另查。方舟 Coding Plan 卡片已预接，拿到链接即生效。",
  },
  {
    id: "baidu-qianfan",
    vendor: "百度智能云",
    program: "推广计划",
    market: "cn",
    payee: "cn_individual",
    status: "to_verify",
    terms: "官方推广条款尚未在官方页面核实。",
  },
];

/** Referral URL by free-token row id, for live programs only. */
export const AFFILIATE_OVERRIDES: Record<string, string> = Object.fromEntries(
  AFFILIATE_PROGRAMS.filter((p) => p.status === "live" && p.url).map((p) => [p.id, p.url!]),
);

export function getLiveAffiliatePrograms(): AffiliateProgram[] {
  return AFFILIATE_PROGRAMS.filter((p) => p.status === "live" && p.url);
}
