"use client";

import { useState } from "react";
import { Terminal } from "lucide-react";
import { cn } from "@/lib/utils";
import { trackEvent } from "@/lib/track";
import { buildSkillInstallTabs, parseSkillSource } from "@/lib/skill-install";
import { isDeadSourceUrl, isPinnedSourceUrl } from "@/lib/skill-source";
import { CopyButton } from "@/components/shared/copy-button";

interface SkillInstallTabsProps {
  installCommand?: string;
  requiresEnv?: string[];
  requiresBins?: string[];
  githubUrl?: string;
  platform?: string[];
  skillName?: string;
  locale?: "zh" | "en";
}

const COPY = {
  zh: {
    title: "安装",
    defaultProject: "默认装到当前项目，加",
    toGlobal: "装到全局。",
    manual: "也可以手动安装：把",
    repoPathBefore: "仓库里的",
    repoPathAfter: "文件夹",
    repoRoot: "仓库根目录（含 SKILL.md）",
    copyTo: "复制到",
    end: "。",
    deadSource: "原始来源已失效，暂不提供安装命令。",
    pinnedSource:
      "此 Skill 指向仓库的特定版本，一键命令无法保证装到该版本，因此不提供。请打开源链接，手动安装该版本。",
    viewSource: "查看该版本源码",
    noCommand: "暂无可用的安装命令，请前往源仓库查看安装说明。",
    requiredEnv: "必需环境变量",
    requiredBins: "必需命令行工具",
  },
  en: {
    title: "Install",
    defaultProject: "Installs to the current project by default; add",
    toGlobal: "to install globally.",
    manual: " You can also install manually: copy",
    repoPathBefore: "the",
    repoPathAfter: "folder from the repository",
    repoRoot: "the repository root (containing SKILL.md)",
    copyTo: "to",
    end: ".",
    deadSource:
      "The original source is no longer available, so no install command is provided.",
    pinnedSource:
      "This skill points to a specific version of its repository. A one-line command cannot be guaranteed to install that version, so none is provided. Open the source link and install that version manually.",
    viewSource: "View source at this version",
    noCommand:
      "No install command is available. Please check the source repository for installation instructions.",
    requiredEnv: "Required environment variables",
    requiredBins: "Required command-line tools",
  },
} as const;

export function SkillInstallTabs({
  installCommand,
  requiresEnv,
  requiresBins,
  githubUrl,
  skillName,
  locale = "zh",
}: SkillInstallTabsProps) {
  const t = COPY[locale];
  const tabs = buildSkillInstallTabs(githubUrl, installCommand);
  const source = parseSkillSource(githubUrl);
  const isDead = isDeadSourceUrl(githubUrl);
  const isPinned = !isDead && isPinnedSourceUrl(githubUrl);
  const folder = source?.folder ?? skillName ?? "skill-name";
  const [activeTab, setActiveTab] = useState(tabs[0]?.id ?? "");

  const hasEnv = requiresEnv && requiresEnv.length > 0;
  const hasBins = requiresBins && requiresBins.length > 0;

  const activeCommand = tabs.find((t) => t.id === activeTab)?.command ?? "";

  return (
    <div className="rounded-xl ring-1 ring-gray-950/10 bg-card p-6 dark:ring-gray-50/10">
      <div className="mb-4 flex items-center gap-2">
        <Terminal className="size-4 text-muted-foreground" />
        <h2 className="text-lg font-semibold">{t.title}</h2>
      </div>

      {/* Tab buttons */}
      {tabs.length > 1 && (
        <div className="mb-3 flex gap-1 overflow-x-auto rounded-md bg-muted p-1">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "rounded-sm px-3 py-1.5 text-xs font-medium transition-colors",
                activeTab === tab.id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}

      {/* Command block */}
      {activeCommand && (
        <div className="mb-4 space-y-2">
          <div className="flex items-center justify-between gap-2 rounded-md bg-muted px-4 py-3">
            <code className="flex-1 overflow-x-auto font-mono text-xs sm:text-sm">
              {activeCommand}
            </code>
            <CopyButton
              locale={locale}
              text={activeCommand}
              onCopy={() =>
                trackEvent("install-copy", {
                  type: "skill",
                  slug: skillName ?? "",
                  client: activeTab,
                })
              }
            />
          </div>
          {source && (
            <p className="text-xs text-muted-foreground">
              {t.defaultProject} <code className="font-mono">-g</code>{" "}
              {t.toGlobal}
              {activeTab === "claude-code" && (
                <>
                  {t.manual}
                  {locale === "en" && " "}
                  {source.path ? (
                    <>
                      {t.repoPathBefore}{" "}
                      <code className="font-mono">{source.path}</code>{" "}
                      {t.repoPathAfter}
                    </>
                  ) : (
                    t.repoRoot
                  )}
                  {locale === "en" && " "}
                  {t.copyTo}{" "}
                  <code className="font-mono">~/.claude/skills/{folder}/</code>
                  {t.end}
                </>
              )}
            </p>
          )}
        </div>
      )}
      {!activeCommand && (
        <p className="mb-4 text-sm text-muted-foreground">
          {isDead ? t.deadSource : isPinned ? t.pinnedSource : t.noCommand}
          {isPinned && (
            <>
              {" "}
              <a
                href={githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-primary hover:underline"
              >
                {t.viewSource}
              </a>
            </>
          )}
        </p>
      )}

      {/* Dependencies section */}
      {(hasEnv || hasBins) && (
        <div className="space-y-3 pt-2">
          {hasEnv && (
            <div>
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                {t.requiredEnv}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {requiresEnv!.map((env) => (
                  <code
                    key={env}
                    className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs"
                  >
                    {env}
                  </code>
                ))}
              </div>
            </div>
          )}
          {hasBins && (
            <div>
              <p className="mb-1.5 text-xs font-medium text-muted-foreground">
                {t.requiredBins}
              </p>
              <div className="flex flex-wrap gap-1.5">
                {requiresBins!.map((bin) => (
                  <code
                    key={bin}
                    className="rounded-md bg-muted px-2 py-0.5 font-mono text-xs"
                  >
                    {bin}
                  </code>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
