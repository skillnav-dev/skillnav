/**
 * Products run by SkillNav's own operator. Promoting them is self-promotion,
 * not an affiliate deal, so they carry a "自营" label instead of "推广" and are
 * listed separately on /about/affiliate.
 *
 * Every entry is off until its build-time flag is set, so merging this file
 * publishes nothing. Placement and copy: docs/specs/xtem-entry.md.
 */

export interface OwnedProduct {
  id: string;
  name: string;
  /** One-line pitch shown on the card */
  tagline: string;
  /** Short facts shown as chips; keep each verifiable on the product's own site */
  points: string[];
  url: string;
  cta: string;
  /** Build-time switch; the entry renders only when this env var is "on" */
  flag: string;
}

export const XTEM_RELAY: OwnedProduct = {
  id: "xtem",
  name: "XTEM API",
  tagline: "一个 Key 调国内主流模型，同时支持 OpenAI 和 Anthropic 两种接口格式。",
  points: ["OpenAI 兼容", "Anthropic 兼容", "国内直连", "按量计费"],
  url: "https://xtemapi.com/",
  cta: "了解 XTEM",
  flag: "NEXT_PUBLIC_XTEM_ENTRY",
};

const OWNED_PRODUCTS: OwnedProduct[] = [XTEM_RELAY];

/**
 * Next.js inlines NEXT_PUBLIC_* only for literal property access, so each
 * flag is read by name here rather than through process.env[flag].
 */
function flagValue(flag: string): string | undefined {
  switch (flag) {
    case "NEXT_PUBLIC_XTEM_ENTRY":
      return process.env.NEXT_PUBLIC_XTEM_ENTRY;
    default:
      return undefined;
  }
}

export function isOwnedProductLive(product: OwnedProduct): boolean {
  return flagValue(product.flag) === "on";
}

export function getLiveOwnedProducts(): OwnedProduct[] {
  return OWNED_PRODUCTS.filter(isOwnedProductLive);
}
