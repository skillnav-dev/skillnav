import Image from "next/image";
import { ArrowUpRight } from "lucide-react";
import { jingdu, NoteSignature } from "./river";
import { ReadingReplay } from "./reading-replay";

function Passage() {
  return (
    <blockquote className="relative isolate my-10 flex justify-center overflow-hidden rounded-[3px] bg-[#062221] pt-9 pb-[92px] text-[#fff1cd] sm:-mx-5 sm:my-12 sm:pt-12 sm:pb-[105px] lg:-mx-14">
      <Image
        unoptimized
        fill
        src="/showcase/jingdu/night-river-wide.webp"
        alt=""
        className="-z-20 object-cover object-[50%_15%]"
      />
      <div
        aria-hidden="true"
        className="absolute inset-0 -z-10 bg-linear-to-b from-[#051918]/25 via-[#051918]/65 via-48% to-transparent to-85%"
      />
      <p className="flex flex-row-reverse gap-[clamp(14px,5vw,38px)] text-[20px] leading-none font-semibold tracking-[0.16em] [text-shadow:0_1px_8px_#041514] sm:text-[24px]">
        {[
          "知止而后有定，",
          "定而后能静，",
          "静而后能安，",
          "安而后能虑，",
          "虑而后能得。",
        ].map((clause) => (
          <span
            className="whitespace-nowrap [writing-mode:vertical-rl]"
            key={clause}
          >
            {clause}
          </span>
        ))}
      </p>
    </blockquote>
  );
}

function Colophon() {
  return (
    <aside
      aria-label="体验静读与制作笔记"
      className="mx-auto mt-10 max-w-[660px] px-1"
    >
      <div className="flex items-center justify-between gap-6">
        <div className="flex flex-wrap gap-x-7 gap-y-1 text-sm font-medium text-primary">
          <a
            className="inline-flex min-h-11 items-center gap-1 hover:underline"
            href={jingdu + "/#shelf"}
            target="_blank"
            rel="noopener noreferrer"
          >
            翻开一部经典 <ArrowUpRight className="size-4" />
          </a>
          <a
            className="inline-flex min-h-11 items-center gap-1 hover:underline"
            href={jingdu + "/juan"}
            target="_blank"
            rel="noopener noreferrer"
          >
            手抄一卷 <ArrowUpRight className="size-4" />
          </a>
        </div>
        <a
          href={jingdu + "/follow"}
          target="_blank"
          rel="noopener noreferrer"
          className="hidden shrink-0 items-center gap-4 text-xs text-muted-foreground md:flex"
        >
          扫码试读《心经》
          <Image
            unoptimized
            src="/showcase/jingdu/follow-qr.png"
            width={86}
            height={86}
            alt="静读跟读页二维码"
            className="rounded-md border"
          />
        </a>
      </div>
      <details className="mt-6 border-t pt-3 text-sm leading-7 text-muted-foreground">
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
        <ReadingReplay />
        <a
          className="inline-flex min-h-11 items-center gap-2 text-primary hover:underline"
          href={jingdu + "/follow?book=daodejing"}
          target="_blank"
          rel="noopener noreferrer"
        >
          试读《道德经》 <ArrowUpRight className="size-4" />
        </a>
      </details>
    </aside>
  );
}

export function StudioNote() {
  return (
    <section
      id="process"
      aria-labelledby="note-heading"
      className="mt-10 scroll-mt-[72px] sm:mt-16"
    >
      <article className="relative isolate -mx-4 overflow-hidden bg-[#fcf9f1] px-6 pt-12 pb-14 font-serif text-[#203b35] ring-1 ring-[#b49863]/20 sm:mx-auto sm:max-w-[964px] sm:rounded-sm sm:px-14 sm:py-20 dark:bg-[#0e2423] dark:text-[#f1ebd8]">
        <div
          aria-hidden="true"
          className="absolute inset-x-0 top-0 -z-10 h-60 [mask-image:linear-gradient(black_10%,transparent_100%)] opacity-[0.12] sm:h-72 dark:opacity-30"
        >
          <Image
            unoptimized
            fill
            alt=""
            src="/showcase/jingdu/night-river-wide.webp"
            className="object-cover object-[50%_32%] grayscale-[65%]"
          />
        </div>
        <header className="text-center">
          <h2 className="flex items-center justify-center gap-4 text-sm font-semibold tracking-[0.31em] text-[#775728] dark:text-[#efd09a]">
            <span className="h-px w-12 bg-linear-to-l from-current to-transparent" />
            创作手记
            <span className="h-px w-12 bg-linear-to-r from-current to-transparent" />
          </h2>
          <h3
            id="note-heading"
            className="mt-5 text-[clamp(26px,7.3vw,32px)] leading-[1.5] font-bold tracking-[0.035em] sm:mt-7 sm:text-[34px] lg:text-[42px]"
          >
            <span className="block sm:inline">AI 越快，</span>我们越需要静下来
          </h3>
          <p className="mt-5 text-[15px] tracking-wider text-[#52695d] sm:text-lg dark:text-[#c1cfc7]">
            这大概是我做静读最初的原因。
          </p>
          <div
            aria-hidden="true"
            className="mx-auto my-9 size-2 rotate-45 bg-[#b79358] outline-1 outline-offset-[4px] outline-[#b793585e] sm:my-12"
          />
        </header>
        <div className="mx-auto max-w-[660px] text-[17px] leading-[2] tracking-[0.02em] text-pretty sm:text-[18px] sm:leading-[2.1]">
          <p>
            每天醒来，世界似乎又变了。新的模型、
            <span className="inline-block">新的工具、</span>
            <span className="inline-block">新的可能性，</span>
            一个接一个。昨天还在学习的东西，今天可能已经过时了。
          </p>
          <p className="mt-5">
            我热爱这个时代，也享受 AI
            带来的创造力。但有时候，面对如此庞大的信息量，内心也会有一种说不出的压迫感。总觉得还有太多东西要学，太多事情要做，
            <span className="inline-block">生怕慢了一步，</span>就被时代落下。
          </p>
          <p className="my-8 text-[19px] leading-[1.9] font-semibold text-[#89452d] sm:my-10 sm:text-[21px] dark:text-[#f7d198]">
            AI 帮我们节省了越来越多的时间，
            <span className="inline-block">我们却好像越来越没有时间了。</span>
          </p>
          <p>
            后来，我开始重新思考，几千年前的
            <span className="inline-block">中国人，</span>是如何理解时间、变化
            <span className="inline-block">与自己的内心的。</span>
          </p>
          <p className="mt-5">《大学》里有一段话。</p>
          <Passage />
          <p>今天再读，依然觉得有力量。</p>
          <p className="mt-5">
            当获取知识变得前所未有的容易，独立思考的能力、内心的安定，以及判断什么真正重要的智慧，反而显得愈发珍贵。
          </p>
          <p className="mt-5">这或许就是传统文化在 AI 时代的意义。</p>
          <p className="mt-8 sm:mt-12">
            于是，我用这个时代最前沿的技术，
            <span className="inline-block">做了一件很古老的事。</span>
          </p>
          <NoteSignature />
          <p>
            一处可以暂时放下外界纷扰的地方。翻开一部经典，静静地读，轻声地诵，
            <span className="inline-block">一笔一画地抄。</span>
            哪怕每天只有十分钟，也给自己的内心留一点余地。
          </p>
          <p className="mt-5">
            我相信，未来我们会越来越擅长借助 AI
            <span className="inline-block">向外探索，</span>也需要学会借助
            <span className="inline-block">先人的智慧，向内观照。</span>
          </p>
        </div>
        <footer className="relative mt-14 text-center sm:mt-20">
          <div
            aria-hidden="true"
            className="mx-auto mb-7 size-8 rounded-full bg-radial-[at_35%_25%] from-[#ffedb9] to-[#daac61] shadow-[0_0_30px_#ffca6a61] outline-1 outline-offset-[5px] outline-[#b9945355]"
          />
          <p className="text-[17px] leading-[2.1] tracking-wider sm:text-[19px]">
            世界依然会很快。
            <br />
            而我们，可以有自己的节奏。
          </p>
          <p className="mt-5 text-[clamp(18px,5.25vw,24px)] leading-relaxed font-bold text-[#89452d] sm:text-[27px] sm:tracking-widest dark:text-[#ffdb9a]">
            静下来，慢慢来，反而更快。
          </p>
        </footer>
      </article>
      <Colophon />
    </section>
  );
}
