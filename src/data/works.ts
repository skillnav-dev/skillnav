/**
 * Open-source works by SkillNav's author, shown on /works.
 *
 * Only public repositories, and only facts their own README already states.
 * Before adding an entry, confirm the repo is public on GitHub; private repos
 * never go here, not even by name.
 */

export interface AuthorWork {
  slug: string;
  name: string;
  /** One-line pitch, taken from the repo README */
  tagline: string;
  /** Short facts from the README, shown as chips */
  points: string[];
  platform: string;
  stack: string;
  repo: string;
  /** Public release page, only when one has been published */
  release?: string;
}

export const AUTHOR_GITHUB = "https://github.com/HuiW86";

export const AUTHOR_WORKS: AuthorWork[] = [
  {
    slug: "prompt-hub",
    name: "Prompt Hub",
    tagline: "macOS 本地提示词工作台：在任何应用里按 ⌥ Space 唤起，找到提示词复制到当前任务，再按一次收起。",
    points: ["全局快捷键", "本地存储", "Apple 芯片与 Intel 分包"],
    platform: "macOS 桌面应用",
    stack: "Tauri · React · TypeScript",
    repo: "https://github.com/HuiW86/prompt-hub",
  },
  {
    slug: "vaultx",
    name: "VaultX",
    tagline: "纯本地的 macOS 密码管理器，不需要云订阅，界面参考 1Password 8 的三栏布局。",
    points: ["SQLCipher 整库加密", "Argon2id + AES-256-GCM", "Touch ID 解锁", "剪贴板自动清除"],
    platform: "macOS 桌面应用",
    stack: "Tauri 2 · Rust · React",
    repo: "https://github.com/HuiW86/VaultX",
    release: "https://github.com/HuiW86/VaultX/releases/tag/v0.1.0",
  },
  {
    slug: "orca-hud",
    name: "Orca HUD",
    tagline: "原生 macOS 菜单栏面板，集中查看 Orca 机器人、多台主机上的编程 Agent 和等你拍板的编排决策。",
    points: ["⌥Space 呼出", "等你处理 / 正在干活 / 最近完成", "只用官方 orca CLI"],
    platform: "macOS 菜单栏应用",
    stack: "Swift · SwiftUI",
    repo: "https://github.com/HuiW86/orca-hud",
  },
  {
    slug: "dnote-revive",
    name: "闻笺 · Revive",
    tagline: "为 D·NOTE 录音卡提供 iPhone 蓝牙录音同步与回放，并在 Mac 上导入、转写和整理录音。",
    points: ["蓝牙直连，无账号可用", "本机转写可选", "CLI 与 MCP 接入"],
    platform: "iOS · macOS · 命令行",
    stack: "Swift · Python",
    repo: "https://github.com/HuiW86/dnote-recorder-reuse",
  },
  {
    slug: "mapcore",
    name: "MapCore",
    tagline: "基于 CesiumJS 和 Resium 的三维地图底座，为巡检与车队页面提供图层管理、点选交互和轨迹回放。",
    points: ["图层服务", "插件接入", "天地图与 Cesium ion"],
    platform: "Web 组件",
    stack: "CesiumJS · Resium · React",
    repo: "https://github.com/HuiW86/mapcore",
  },
];
