import Image from "next/image";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { Feature } from "@/components/showcase/feature";
import { jingdu } from "@/components/showcase/river";
import { ReadingReplay } from "@/components/showcase/reading-replay";

export const metadata: Metadata = {
  title: "AI 作品集 · 静读",
  description:
    "体验我们用 AI 做的作品。第一件作品是静读，一座能在浏览器里听你读经的数字书斋。",
  alternates: { canonical: "/showcase" },
};

export default function ShowcasePage() {
  return (
    <div className="mx-auto max-w-6xl px-4 pt-6 pb-20 sm:px-6 sm:pt-10">
      <div className="mb-5 flex items-center gap-2 whitespace-nowrap min-[365px]:gap-4 sm:mb-7 sm:gap-7">
        <h1 className="text-2xl leading-tight font-semibold tracking-tight min-[365px]:text-[28px] sm:text-[42px]">
          AI 作品集
        </h1>
        <span className="h-px flex-1 bg-border" />
        <span
          lang="en"
          className="flex items-center gap-2 font-latin-serif text-base min-[365px]:text-lg text-primary italic sm:gap-4 sm:text-[26px]"
        >
          Made with AI
          <svg
            viewBox="0 0 40 40"
            fill="none"
            aria-hidden="true"
            className="size-6 sm:size-10"
          >
            <ellipse
              cx="20"
              cy="20"
              rx="22"
              ry="8"
              transform="rotate(-40 20 20)"
              stroke="currentColor"
            />
            <path
              d="M20 1Q21 19 37 20Q21 21 20 39Q19 21 3 20Q19 19 20 1"
              fill="currentColor"
            />
          </svg>
        </span>
      </div>
      <Feature />
      <article
        id="process"
        className="mt-12 grid scroll-mt-20 gap-6 border-t pt-10 sm:mt-16 sm:pt-14 md:grid-cols-[27%_1fr] lg:grid-cols-[32%_1fr]"
      >
        <header>
          <p className="font-mono text-xs tracking-[0.19em] text-primary">
            BEHIND THE BUILD
          </p>
          <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">创作幕后</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            静读 <span className="mx-1 text-border">/</span> 本机语音跟读
          </p>
          <a
            href={jingdu + "/follow"}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-7 hidden w-fit text-center text-xs text-muted-foreground md:block"
          >
            <Image
              unoptimized
              src="/showcase/jingdu/follow-qr.png"
              width={120}
              height={120}
              alt="静读跟读页二维码"
              className="mx-auto mb-3 rounded-xl border"
            />
            用手机扫码，试读《心经》
          </a>
        </header>
        <div className="min-w-0 max-w-[680px] text-base leading-[1.95] text-foreground/80">
          <h3 className="mb-5 font-serif text-[25px] leading-snug font-semibold text-foreground sm:text-[32px]">
            把「道」听成「到」，怎么办？
          </h3>
          <p>
            我们用合成语音读《道德经》。开头三个字，模型听成了「道可到」。读音对了，字却错了。可跟读时，读者想知道的是自己读到了哪里。
          </p>
          <ReadingReplay />
          <h3 className="mt-10 mb-3 font-serif text-2xl font-semibold text-foreground">
            让模型听，让原文留在原处
          </h3>
          <p>
            静读把最近听见的几个字转成读音，与当前位置附近的经文比较。即使「名」被听成「明」，页面也只移动金色高亮。开口时先等几个字对上，尽量让身旁的闲聊少打断你。
          </p>
          <h3 className="mt-10 mb-3 font-serif text-2xl font-semibold text-foreground">
            从一部《心经》，到十四部经典
          </h3>
          <p>
            我们用 Codex 写了一个脚本，从书库原文生成跟读索引。每次更新都能核对
            915
            个段落的起点。为了试试长篇中途起读的效果，我们又从每本书的开头和中段各取了一段。28
            段合成朗读都带动了高亮，其中 4
            段停在倒数第二个字。遇到重复的句子，你可以轻点一句，告诉静读从哪里接着听。
          </p>
          <p className="mt-4">
            跟读用的是 sherpa-onnx。它通过 WebAssembly
            在你的浏览器里运行识别模型。首次准备约需下载 24
            MB，起诵后才需要麦克风。声音留在设备上。
          </p>
          <a
            className="mt-7 inline-flex min-h-11 items-center gap-2 font-medium text-primary underline decoration-primary/30 underline-offset-8 hover:decoration-primary"
            href={jingdu + "/follow?book=daodejing"}
            target="_blank"
            rel="noopener noreferrer"
          >
            亲自读一段《道德经》 <ArrowUpRight className="size-4" />
          </a>
        </div>
      </article>
    </div>
  );
}
