"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, ExternalLink } from "lucide-react";
import { trackEvent } from "@/lib/track";

type TabKey = "skill" | "api" | "feeds";

const INSTALL_PROMPT = `请安装 SkillNav Skill：https://skillnav.dev/agent/skill.md
装完后用 https://skillnav.dev/api/models?tab=free 验证一次连通性；如果当前环境未开联网，告诉我如何开启。`;

const SAMPLE_PROMPTS = [
  "帮我在 SkillNav 上找几个处理 PDF 或浏览器自动化的 MCP Server",
  "查一下 SkillNav 上目前最便宜的推理模型和上下文长度",
  "列出 SkillNav 上有公开核对依据的免费大模型额度",
  "查询 SkillNav 最新日报，注明实际日期",
];

const API_EXAMPLES = [
  ...[["brief", "最新日报与日期"], ["skill&q=pptx", "查找 PPT 技能"]].map(([query, label]) => {
    const endpoint = "https://skillnav.dev/api/skill/query?type=" + query;
    return { id: query, label, endpoint, method: "GET", curl: 'curl -s "' + endpoint + '"' };
  }),
  {
    id: "query-mcp",
    label: "搜索精选 MCP / Skills / 日报 / 论文",
    method: "GET",
    endpoint: "https://skillnav.dev/api/skill/query?type=mcp&q=browser&limit=5",
    curl: `curl -s "https://skillnav.dev/api/skill/query?type=mcp&q=browser&limit=5"`,
  },
  {
    id: "models-pricing",
    label: "查询主流模型 API 实时价格与上下文（每日自动同步）",
    method: "GET",
    endpoint: "https://skillnav.dev/api/models?tab=pricing&provider=deepseek",
    curl: `curl -s "https://skillnav.dev/api/models?tab=pricing&provider=deepseek"`,
  },
  {
    id: "models-free",
    label: "查询免费 API 与试用条件",
    method: "GET",
    endpoint: "https://skillnav.dev/api/models?tab=free",
    curl: `curl -s "https://skillnav.dev/api/models?tab=free"`,
  },
];

const FEED_LINKS = [
  {
    id: "skill-md",
    label: "Agent Skill 源文件",
    desc: "Claude Code / Codex / Cursor / Gemini CLI / Antigravity 直接读取",
    url: "https://skillnav.dev/agent/skill.md",
  },
  {
    id: "llms-txt",
    label: "llms.txt",
    desc: "面向大模型的站点结构与接口总览",
    url: "https://skillnav.dev/llms.txt",
  },
  {
    id: "rss",
    label: "RSS 订阅",
    desc: "Reeder / Folo / Inoreader / n8n 自动化接入",
    url: "https://skillnav.dev/api/rss/daily",
  },
];

export function AgentConnect() {
  const [tab, setTab] = useState<TabKey>("skill");
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const copyText = async (id: string, text: string, kind: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      trackEvent("agent_copy", { kind, target: id });
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 2000);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Bar: Tabs + Status */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/60 pb-3">
        <div className="flex items-center gap-1">
          {(
            [
              { key: "skill", label: "Agent Skill" },
              { key: "api", label: "REST API" },
              { key: "feeds", label: "RSS & llms.txt" },
            ] as const
          ).map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`rounded-md px-3 py-1.5 text-sm font-medium transition-colors ${
                tab === item.key
                  ? "bg-foreground text-background"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <span className="inline-block size-1.5 rounded-full bg-emerald-500" />
          <span>匿名只读 · 免 Key</span>
        </div>
      </div>

      {tab === "skill" && (
        <div className="space-y-6">
          {/* Install Prompt Box */}
          <div className="rounded-lg border border-border/60 bg-muted/20 p-4">
            <div className="mb-2.5 flex items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground">
                复制发给你的 Agent（Claude Code / Codex / Cursor / Antigravity）
              </span>
              <button
                type="button"
                onClick={() =>
                  copyText("install-prompt", INSTALL_PROMPT, "install_prompt")
                }
                className="inline-flex items-center gap-1 rounded-md border border-border/60 bg-background px-2.5 py-1 text-xs font-medium text-foreground transition-colors hover:bg-accent"
              >
                {copiedId === "install-prompt" ? (
                  <>
                    <Check className="size-3 text-emerald-500" />
                    <span>已复制</span>
                  </>
                ) : (
                  <>
                    <Copy className="size-3" />
                    <span>复制提示词</span>
                  </>
                )}
              </button>
            </div>
            <pre className="overflow-x-auto whitespace-pre-wrap rounded-md bg-background p-3 font-mono text-xs leading-relaxed text-foreground/90 ring-1 ring-border/40">
              {INSTALL_PROMPT}
            </pre>
          </div>

          {/* Try Asking */}
          <div className="space-y-2.5">
            <h2 className="text-xs font-medium text-muted-foreground">
              装好后可以直接问
            </h2>
            <div className="grid gap-2 sm:grid-cols-2">
              {SAMPLE_PROMPTS.map((prompt, idx) => {
                const id = `sample-${idx}`;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => copyText(id, prompt, "sample_prompt")}
                    className="flex items-center justify-between gap-3 rounded-lg border border-border/60 px-3.5 py-2.5 text-left text-xs text-foreground/90 transition-colors hover:border-foreground/30 hover:bg-muted/30"
                  >
                    <span>{prompt}</span>
                    {copiedId === id ? (
                      <Check className="size-3.5 shrink-0 text-emerald-500" />
                    ) : (
                      <Copy className="size-3.5 shrink-0 text-muted-foreground" />
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {tab === "api" && (
        <div className="space-y-4">
          {API_EXAMPLES.map((api) => (
            <div
              key={api.id}
              className="rounded-lg border border-border/60 p-4 space-y-2.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="rounded bg-emerald-500/10 px-1.5 py-0.5 font-mono text-[11px] font-medium text-emerald-600 dark:text-emerald-400">
                    {api.method}
                  </span>
                  <span className="text-sm font-medium text-foreground">
                    {api.label}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => copyText(api.id, api.curl, "api_curl")}
                  className="inline-flex items-center gap-1 rounded-md border border-border/60 px-2 py-0.5 text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  {copiedId === api.id ? (
                    <>
                      <Check className="size-3 text-emerald-500" />
                      <span>已复制</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3" />
                      <span>复制 curl</span>
                    </>
                  )}
                </button>
              </div>
              <code className="block overflow-x-auto rounded bg-muted/40 px-3 py-2 font-mono text-xs text-foreground/90">
                {api.endpoint}
              </code>
            </div>
          ))}

          <div className="pt-1 text-xs text-muted-foreground">
            完整参数与返回字段说明见{" "}
            <Link
              href="/docs/api"
              className="text-foreground underline underline-offset-2"
            >
              /docs/api
            </Link>
          </div>
        </div>
      )}

      {tab === "feeds" && (
        <div className="divide-y divide-border/40 rounded-lg border border-border/60">
          {FEED_LINKS.map((item) => (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
            >
              <div className="min-w-0 space-y-0.5">
                <div className="text-sm font-medium text-foreground">
                  {item.label}
                </div>
                <div className="text-xs text-muted-foreground">{item.desc}</div>
                <code className="block font-mono text-xs text-muted-foreground">
                  {item.url}
                </code>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => copyText(item.id, item.url, "feed_url")}
                  className="inline-flex items-center gap-1 rounded-md border border-border/60 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  {copiedId === item.id ? (
                    <>
                      <Check className="size-3 text-emerald-500" />
                      <span>已复制</span>
                    </>
                  ) : (
                    <>
                      <Copy className="size-3" />
                      <span>复制</span>
                    </>
                  )}
                </button>
                <a
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 rounded-md border border-border/60 px-2.5 py-1 text-xs text-muted-foreground transition-colors hover:text-foreground"
                >
                  打开
                  <ExternalLink className="size-3" />
                </a>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
