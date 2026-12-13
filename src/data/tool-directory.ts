/**
 * Directory for the /tools column. Tools live in three places:
 * - this site (/tools/*),
 * - the static tools site on tools.skillnav.dev (repo HuiW86/tools),
 * - the setup desk on hub.skillnav.dev (repo HuiW86/hub).
 *
 * Proxy / network tunnelling tools (VLESS→Clash, 3x-ui, xray deploys) are
 * deliberately NOT listed here, even though some of them run on the same
 * hosts. Keep it that way; see docs/specs/tools-column.md.
 */

export const TOOLS_ORIGIN = "https://tools.skillnav.dev";
export const HUB_ORIGIN = "https://hub.skillnav.dev";

export type ToolGroupId = "ai" | "docs" | "design" | "setup";

export interface ToolGroup {
  id: ToolGroupId;
  title: string;
  description: string;
}

export interface DirectoryTool {
  slug: string;
  name: string;
  /** One sentence: what goes in, what comes out */
  summary: string;
  /** Typical searches this tool answers, shown as chips */
  useCases: string[];
  href: string;
  /** "site" = page on skillnav.dev; "tools" / "hub" = sub-domain sites */
  host: "site" | "tools" | "hub";
  group: ToolGroupId;
}

export const TOOL_GROUPS: ToolGroup[] = [
  {
    id: "ai",
    title: "AI 与模型",
    description: "算 API 账单、拼提示词，用 AI 前先把成本和输入准备好。",
  },
  {
    id: "docs",
    title: "文档转换",
    description: "Markdown、Word、PDF、公文格式之间互转，全部在浏览器里完成。",
  },
  {
    id: "design",
    title: "图片与设计",
    description: "把矢量图和设计规格变成能直接交付的图片和图表。",
  },
  {
    id: "setup",
    title: "装机与运维",
    description: "新电脑到手时的装机清单、一行脚本和常用命令。",
  },
];

export const DIRECTORY_TOOLS: DirectoryTool[] = [
  {
    slug: "cost-calculator",
    name: "大模型 API 费用计算器",
    summary: "填每月请求数和平均 token，算出各家模型每月花多少钱，并列出同档更便宜的模型。",
    useCases: ["API 每月多少钱", "Claude 和 DeepSeek 哪个省", "token 费用估算"],
    href: "/tools/cost-calculator",
    host: "site",
    group: "ai",
  },
  {
    slug: "prompt-combiner",
    name: "提示词组合器",
    summary: "按规划、调研、开发、排查等场景挑选常用提示词，一键复制，也能组合成完整指令。",
    useCases: ["AI 编程提示词", "提示词模板", "常用指令一键复制"],
    href: `${TOOLS_ORIGIN}/prompt-combiner`,
    host: "tools",
    group: "ai",
  },
  {
    slug: "markdown-to-word",
    name: "Markdown 转 Word",
    summary: "把 AI 写好的 Markdown 复制成带格式的富文本，或下载带目录和导航窗格的 .docx。",
    useCases: ["ChatGPT 回答转 Word", "Markdown 导出 docx", "粘贴到公众号保留格式"],
    href: `${TOOLS_ORIGIN}/markdown-to-word`,
    host: "tools",
    group: "docs",
  },
  {
    slug: "gbt9704fmt",
    name: "GB/T 9704 公文格式化",
    summary: "把 Markdown 或 Word 稿件排成符合 GB/T 9704-2012 的公文 .docx：字体、字号、行距和版心一次到位。",
    useCases: ["公文格式排版", "党政机关公文格式", "Word 公文模板"],
    href: `${TOOLS_ORIGIN}/gbt9704fmt`,
    host: "tools",
    group: "docs",
  },
  {
    slug: "md-to-pdf",
    name: "Markdown 转 PDF",
    summary: "把 Markdown 排成可打印的 PDF，可选正式版、审阅版和极限压缩三种版式。",
    useCases: ["Markdown 导出 PDF", "文档打印排版", "方案转 PDF"],
    href: `${TOOLS_ORIGIN}/md-to-pdf`,
    host: "tools",
    group: "docs",
  },
  {
    slug: "svg2png",
    name: "SVG 转 PNG",
    summary: "粘贴 SVG 代码或上传文件，按 1 到 4 倍导出高清 PNG，不上传到服务器。",
    useCases: ["SVG 转图片", "AI 生成的 SVG 导出", "高清 PNG 导出"],
    href: `${TOOLS_ORIGIN}/svg2png`,
    host: "tools",
    group: "design",
  },
  {
    slug: "spec-visualizer",
    name: "Spec 可视化",
    summary: "把 product-spec.md、design-spec.md 画成站点地图、状态机、色板和字体阶梯。",
    useCases: ["产品规格可视化", "站点地图生成", "设计规范色板"],
    href: `${TOOLS_ORIGIN}/spec-visualizer`,
    host: "tools",
    group: "design",
  },
  {
    slug: "setup-desk",
    name: "装机自助台",
    summary: "macOS、Windows、Ubuntu 装机清单，软件官方下载入口、一行配置脚本和常用命令速查。",
    useCases: ["新 Mac 装什么软件", "Windows 重装步骤", "Ubuntu 装机清单"],
    href: `${HUB_ORIGIN}/`,
    host: "hub",
    group: "setup",
  },
];

export function getToolsByGroup(group: ToolGroupId): DirectoryTool[] {
  return DIRECTORY_TOOLS.filter((t) => t.group === group);
}
