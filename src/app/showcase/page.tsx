import Image from "next/image";
import type { Metadata } from "next";
import { ArrowUpRight } from "lucide-react";
import { Feature } from "@/components/showcase/feature";
import { jingdu } from "@/components/showcase/river";
import { ReadingReplay } from "@/components/showcase/reading-replay";

export const metadata: Metadata = {
  title: "AI 作品集 · 静读",
  description:
    "静读是一间随身书斋。翻开一本经典，照自己的节奏读出声，或为惦念的人亲手抄一卷经。",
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
            STUDIO NOTES
          </p>
          <h2 className="mt-3 text-2xl font-semibold sm:text-3xl">创作手记</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">
            静读 <span className="mx-1 text-border">/</span> 随身书斋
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
            这一卷，为谁而抄？
          </h3>
          <p>
            打开静读的「手抄一卷」，选好《心经》。纸已经铺好，落下第一笔之前，屏幕上有这样一问。
          </p>
          <p className="mt-4">
            也许你会选「母亲」。每次通电话，她总要问你吃得好不好，睡得够不够。你想让她放心，说来说去，也就是一句「别老惦记我」。
          </p>
          <p className="mt-4">
            《心经》有二百六十个字。今晚写下「观自在」，明晚再接着写。等写到「心无挂碍」，忽然觉得，想对她说的话就在这四个字里。
          </p>
          <a
            className="mt-4 inline-flex min-h-11 items-center gap-2 font-medium text-primary underline decoration-primary/30 underline-offset-8 hover:decoration-primary"
            href={jingdu + "/juan"}
            target="_blank"
            rel="noopener noreferrer"
          >
            为一个人抄一卷 <ArrowUpRight className="size-4" />
          </a>
          <h3 className="mt-10 mb-3 font-serif text-2xl font-semibold text-foreground">
            一根手指，两种速度
          </h3>
          <p>
            在手机上，手指轻轻一划，就能翻过一整页。用同一根手指写一个「心」，得停下来，先点一笔，写一道卧钩，再落两点。
          </p>
          <p className="mt-4">
            做静读时，我们想把这份从容也留给朗读的人。你念一句，金色的字就跟着亮起来。喜欢哪一句，轻点一下，再念一遍。至于两句之间要留多久，听你的。
          </p>
          <ReadingReplay />
          <p>十四部经典里，挑一本你一直想读的。今晚，读一句也好。</p>
          <a
            className="mt-4 inline-flex min-h-11 items-center gap-2 font-medium text-primary underline decoration-primary/30 underline-offset-8 hover:decoration-primary"
            href={jingdu + "/#shelf"}
            target="_blank"
            rel="noopener noreferrer"
          >
            去书架挑一本 <ArrowUpRight className="size-4" />
          </a>
          <details className="mt-9 border-t pt-3 text-sm leading-7 text-muted-foreground">
            <summary className="cursor-pointer py-3 font-medium text-foreground">
              制作笔记 · AI 在静读里做了什么？
            </summary>
            <p>
              我们用 Codex
              把十四部经典的每个阅读段落和跟读位置一一对应。这样，哪怕从一本书的半途中打开跟读，也能从眼前这一段开始。
            </p>
            <p className="mt-3">
              朗读时，AI
              听你的声音，静读根据读音找到书上的位置。即使把「道」听成「到」，书上的字也不会改。首次准备跟读约需下载
              24 MB，之后由浏览器在本机识别，声音不上传。
            </p>
            <a
              className="mt-3 inline-flex min-h-11 items-center gap-2 text-primary hover:underline"
              href={jingdu + "/follow?book=daodejing"}
              target="_blank"
              rel="noopener noreferrer"
            >
              试读《道德经》 <ArrowUpRight className="size-4" />
            </a>
          </details>
        </div>
      </article>
    </div>
  );
}
