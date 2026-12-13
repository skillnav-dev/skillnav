export const SKILL_VERSION = "2.0.0";

export const siteConfig = {
  name: "SkillNav",
  nameZh: "SkillNav - 中文开发者的 AI 智能体工具站",
  description:
    "中文开发者的 AI 智能体工具站 — Skills · MCP · 实战资讯，发现最好用的 AI Agent 工具。",
  url: "https://skillnav.dev",
  ogImage: "https://skillnav.dev/opengraph-image",
  links: {
    github: "https://github.com/skillnav-dev",
    twitter: "https://x.com/skillnav_dev",
  },
} as const;

export const navItems = [
  { title: "Skills", href: "/skills" },
  { title: "MCP", href: "/mcp" },
  { title: "模型", href: "/models" },
  { title: "工具", href: "/tools" },
  { title: "专题", href: "/topics" },
  { title: "Grok Bot", href: "/grok-bot" },
  { title: "热度", href: "/trending" },
  { title: "日报", href: "/daily" },
  { title: "周刊", href: "/weekly" },
  { title: "专栏", href: "/guides" },
  { title: "资讯", href: "/articles" },
  { title: "论文", href: "/papers" },
  { title: "学习", href: "/learn" },
  { title: "Agent", href: "/agent" },
  { title: "关于", href: "/about" },
] as const;

export const footerLinks = {
  product: {
    title: "产品",
    links: [
      { title: "Skills 导航", href: "/skills" },
      { title: "MCP 导航", href: "/mcp" },
      { title: "装机包", href: "/packs" },
      { title: "模型价格与免费额度", href: "/models" },
      { title: "工具箱", href: "/tools" },
      { title: "AI 专题中枢", href: "/topics" },
      { title: "Grok Bot", href: "/grok-bot" },
      { title: "日报", href: "/daily" },
      { title: "专栏", href: "/guides" },
      { title: "资讯", href: "/articles" },
      { title: "论文", href: "/papers" },
      { title: "学习中心", href: "/learn" },
      { title: "HN 灵感站", href: "/hackeragain" },
      { title: "Agent 接入", href: "/agent" },
      { title: "公开 API", href: "/docs/api" },
    ],
  },
  community: {
    title: "社区",
    links: [
      { title: "GitHub", href: "https://github.com/skillnav-dev" },
      { title: "Twitter", href: "https://x.com/skillnav_dev" },
    ],
  },
  about: {
    title: "关于",
    links: [
      { title: "关于我们", href: "/about" },
      { title: "作者作品", href: "/works" },
      { title: "推广链接说明", href: "/about/affiliate" },
      { title: "隐私政策", href: "/privacy" },
    ],
  },
} as const;
