import Link from "next/link";
import { TaskShortcut } from "./task-shortcut";
import { ArrowUpRight, FolderOpen, Newspaper, Presentation, Scale, Ticket } from "lucide-react";
import { HeroSearch } from "./hero-search";

const shortcuts = [
  { label: "找免费 API", note: "地区、限额和条件", href: "/models/free", icon: Ticket },
  { label: "选编程模型", note: "比较能力和价格", href: "/models/best/coding", icon: Scale },
  { label: "做周报 PPT", note: "生成可编辑的文件", href: "/skills/anthropic--pptx", icon: Presentation },
  { label: "让 AI 读写文件", note: "限定目录，安全练习", href: "/mcp/filesystem#install", icon: FolderOpen },
];

// Contours frame the search field without sitting behind the text.
function Contours() {
  return (
    <svg aria-hidden="true" className="pointer-events-none absolute inset-0 size-full text-emerald-800/15 dark:text-emerald-300/15"
      viewBox="0 0 1440 490" preserveAspectRatio="none" fill="none" stroke="currentColor">
      {Array.from({ length: 22 }, (_, i) => (
        <g key={i} transform={`translate(${i * 9} ${i * 3})`}>
          <path d="M-270 70 C-120 66 -90 147 -85 224 S5 291 8 359 S-75 390 -32 522" />
          <path transform="rotate(180 720 245)" d="M-260 -35 Q-30 60 -58 143 T22 259 Q99 316 2 371 T-19 529" />
        </g>
      ))}
    </svg>
  );
}

export function HeroSection({ standalone = false }: { standalone?: boolean }) {
  return (
    <section className="relative isolate overflow-hidden border-b bg-[#f3f7f1] dark:bg-[#0d2222]">
      <Contours />
      <div className="relative mx-auto max-w-6xl px-4 pt-8 pb-7 text-center sm:px-6 sm:pt-14 sm:pb-11">
        <Link href="/daily" className="inline-flex min-h-10 items-center gap-2 border-b border-emerald-800/25 text-sm font-medium text-[#176452] dark:text-emerald-200">
          <Newspaper className="size-4" /> 最近一期 AI 日报 <ArrowUpRight className="size-4" />
        </Link>
        <h1 className="mt-4 font-serif text-[clamp(1.8rem,7.7vw,3.75rem)] leading-tight font-bold tracking-tight text-[#103e3a] dark:text-[#e9f7ec]">
          你想用 <span className="font-latin-serif italic">AI</span> 做什么？
        </h1>
        <p className="mt-3 mb-6 text-sm text-muted-foreground sm:mb-8 sm:text-base">
          说说你的目标，找模型、工具和具体做法。
        </p>
        <HeroSearch />
        {!standalone && (
          <nav aria-label="常用任务" className="mx-auto mt-6 grid max-w-4xl grid-cols-2 gap-2 text-left sm:mt-9 sm:grid-cols-4 sm:gap-3">
            {shortcuts.map(({ label, note, href, icon: Icon }) => (
              <TaskShortcut key={href} href={href} className="group relative rounded-xl border border-emerald-950/10 bg-background p-3 transition hover:-translate-y-0.5 hover:border-emerald-600 sm:p-4 dark:border-white/20">
                <Icon className="mb-2 size-5 text-emerald-700 dark:text-emerald-300" />
                <ArrowUpRight className="absolute top-3 right-3 size-4 text-muted-foreground group-hover:text-foreground" />
                <span className="block text-sm font-semibold sm:text-base">{label}</span>
                <span className="mt-1 block text-xs text-muted-foreground">{note}</span>
              </TaskShortcut>
            ))}
          </nav>
        )}
      </div>
    </section>
  );
}
