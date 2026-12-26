import { CopyButton } from "@/components/shared/copy-button";

const revision = "719bc4d770751e89b8937629f83a2f87bcdef070";
const source = `https://github.com/anthropics/skills/blob/${revision}/skills/pptx/SKILL.md`;

const guides = {
  zh: {
    title: "安装后，想用 PPT 做什么？",
    intro:
      "在所选客户端打开项目，把下面的示例发给助手。请先用不含敏感信息的测试文件。",
    back: "返回任务选择",
    copy: "复制示例",
    tasks: [
      {
        id: "pptx-edit",
        title: "编辑已有 PPT",
        first:
          "把原稿的副本放进项目，命名为 input.pptx。先确认要改的页码和内容。",
        prompt:
          "用 pptx 技能读取 input.pptx，先告诉我第一页的标题。确认后，只把标题改成「项目进展」，保留原版式和备注，另存为 updated.pptx。",
        check:
          "让助手解包副本、修改对应幻灯片的 XML 并重新打包。用 validate.py 加 --original input.pptx 对照验证，检查标题、备注和其他页是否保持预期。",
      },
      {
        id: "pptx-create",
        title: "从零新建 PPT",
        first: "先说明听众、目标和页数。新建时无需上传模板。",
        prompt:
          "用 pptx 技能为项目组做三页周报，分别写本周进展、风险和下周计划。先给我大纲，确认后用 pptxgenjs 设置统一主题和版式，生成可编辑的 weekly.pptx。缺失数据标为待填。",
        check:
          "让助手用 validate.py 检查新文件。打开 weekly.pptx，确认有三页，标题和正文能单独编辑。",
      },
    ],
    qa: "交付前请助手提取文字、逐页渲染并检查遮挡和越界，修正后重新检查。",
    version:
      "安装命令跟随上游，未锁定版本。示例依据 2026-12-27 核对的英文原文。如有差异，请以所装版本的 SKILL.md 为准。",
  },
  en: {
    title: "After installation, choose a PowerPoint task",
    intro:
      "Open the project in your selected client and send the example to your assistant. Use non-sensitive test files.",
    back: "Back to tasks",
    copy: "Copy example",
    tasks: [
      {
        id: "pptx-edit",
        title: "Edit an existing deck",
        first:
          "Save a copy of your deck in the project as input.pptx. Identify the slide and the change.",
        prompt:
          "Use the pptx skill to read input.pptx and show me the first slide title. After I confirm, change only that title to Project update. Preserve layouts and notes. Save as updated.pptx.",
        check:
          "Ask the assistant to unpack the copy, edit the slide XML and repack. Run validate.py with --original input.pptx and verify the title, notes and other slides.",
      },
      {
        id: "pptx-create",
        title: "Create a new deck",
        first:
          "Specify the audience, goal and slide count. No template is required.",
        prompt:
          "Use the pptx skill to draft three slides for a team update covering progress, risks and next steps. Show the outline first. After approval, use pptxgenjs with a consistent theme and layouts to create an editable weekly.pptx. Mark missing data as TBD.",
        check:
          "Ask the assistant to run validate.py on the new file. Open weekly.pptx and check for three slides with editable titles and body text.",
      },
    ],
    qa: "Before delivery, have the assistant extract the text, render every slide, check for overlaps and overflow, fix issues and check again.",
    version:
      "Installation follows upstream and is unpinned. Examples reviewed on 2026-12-27. If versions differ, follow the installed SKILL.md.",
  },
};

export function PptxGuide({ locale = "zh" }: { locale?: "zh" | "en" }) {
  const t = guides[locale];
  return (
    <section className="space-y-5 rounded-xl bg-card p-5 text-sm leading-relaxed ring-1 ring-border sm:p-6">
      <h2
        id="pptx-tasks"
        tabIndex={-1}
        className="scroll-mt-24 text-lg font-semibold"
      >
        {t.title}
      </h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {t.tasks.map(({ id, title }) => (
          <a
            key={id}
            href={`#${id}`}
            className="rounded-lg border px-4 py-3 text-center font-medium hover:bg-muted"
          >
            {title}
          </a>
        ))}
      </div>
      <p>{t.intro}</p>
      <p className="text-xs leading-relaxed text-muted-foreground">
        {t.version}{" "}
        <a
          href={source}
          target="_blank"
          rel="noopener noreferrer"
          className="underline underline-offset-4"
        >
          SKILL.md @ {revision.slice(0, 7)}
        </a>
      </p>
      {t.tasks.map(({ id, title, first, prompt, check }) => (
        <section
          key={id}
          id={id}
          tabIndex={-1}
          className="scroll-mt-24 space-y-3 border-t pt-4"
        >
          <h3 className="text-base font-semibold">{title}</h3>
          <p>{first}</p>
          <div className="flex items-start gap-2 rounded-lg bg-muted p-3">
            <p className="min-w-0 flex-1 break-words">{prompt}</p>
            <CopyButton
              text={prompt}
              locale={locale}
              label={`${t.copy} · ${title}`}
            />
          </div>
          <p>{check}</p>
          <a
            href="#pptx-tasks"
            className="inline-block py-2 underline underline-offset-4"
          >
            {t.back}
          </a>
        </section>
      ))}
      <p>{t.qa}</p>
    </section>
  );
}
