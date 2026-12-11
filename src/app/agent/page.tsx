import type { Metadata } from "next";
import { BreadcrumbJsonLd } from "@/components/shared/json-ld";
import { AgentConnect } from "@/components/agent/agent-connect";
import { siteConfig } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Agent 接入",
  description:
    "通过 Agent Skill、免密钥 REST API、RSS 和 llms.txt，把 SkillNav 的精选 Skills、MCP、模型价格与免费额度直接接入你的 AI Agent。",
  alternates: { canonical: `${siteConfig.url}/agent` },
};

export default function AgentPage() {
  return (
    <>
      <BreadcrumbJsonLd
        items={[
          { name: "首页", href: "/" },
          { name: "Agent 接入", href: "/agent" },
        ]}
      />
      <div className="mx-auto max-w-4xl px-4 py-10 sm:px-6">
        <div className="mb-6 space-y-1.5">
          <h1 className="text-2xl font-semibold tracking-tight text-foreground">
            把 SkillNav 接进你的 Agent
          </h1>
          <p className="text-sm text-muted-foreground">
            Skills、MCP、日报、模型价格与免费额度，同一份数据，匿名只读。
          </p>
        </div>
        <AgentConnect />
      </div>
    </>
  );
}
