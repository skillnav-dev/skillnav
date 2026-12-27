import Link from "next/link";
import { ArrowUpRight, ArrowDown, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { SectionHeader } from "@/components/shared/section-header";
import { jingdu, River, Wordmark } from "./river";
import { Screens } from "./screens";

export function Feature() {
  return (
    <article
      aria-label="静读"
      className="relative isolate overflow-hidden rounded-[22px] bg-[#041c1c] pb-7 text-[#fff4d7] shadow-[0_18px_48px_-30px_#0b302e80] md:flex md:min-h-[558px] md:items-center md:pb-0 lg:min-h-[588px]"
    >
      <River />
      <div className="relative px-4 pt-[285px] pb-5 text-center md:w-[45%] md:py-16 md:pl-[5.5%] md:text-left">
        <div className="mb-4 flex items-center justify-center gap-3 text-xs tracking-[0.19em] text-[#ffdf9f] md:mb-9 md:justify-start">
          <span className="font-mono">Nº 001</span>
          <span className="h-px w-8 bg-current opacity-60" />
          数字书斋
        </div>
        <h2>
          <Wordmark />
        </h2>
        <p className="mt-4 font-serif text-base leading-[1.9] font-medium tracking-wider text-[#fff7e5] md:mt-8 lg:text-[19px]">
          月下翻书，提笔手抄。
          <br />
          轻声读，字就跟着亮起来。
        </p>
        <div className="mt-6 flex items-center justify-center gap-5 md:mt-10 md:justify-start lg:gap-8">
          <Button
            asChild
            className="h-12 gap-3 rounded-full bg-[#ffe1a3] text-[15px] font-semibold text-[#122a25] hover:bg-[#fff0c8] has-[>svg]:px-5"
          >
            <a href={jingdu} target="_blank" rel="noopener noreferrer">
              体验静读 <ArrowUpRight className="size-[18px]" />
            </a>
          </Button>
          <a
            className="flex min-h-11 items-center gap-1.5 text-sm tracking-wide text-[#fff2d4] hover:underline hover:underline-offset-4"
            href="#process"
          >
            创作手记 <ArrowDown className="size-4" />
          </a>
        </div>
      </div>
      <Screens origin={jingdu} />
    </article>
  );
}

export function ShowcaseEntry() {
  return (
    <section
      aria-label="AI 作品集"
      className="mx-auto max-w-6xl px-4 py-12 sm:px-6"
    >
      <SectionHeader title="AI 作品集" href="/showcase" linkText="进入作品集" />
      <Link
        href="/showcase"
        className="group relative mt-6 flex items-center overflow-hidden rounded-2xl bg-[#041c1c] pt-[224px] pb-8 text-[#fff3d6] md:min-h-72 md:py-8"
      >
        <River compact />
        <div className="relative w-full px-6 text-center md:w-[55%] md:pl-[5%] md:text-left">
          <h3>
            <Wordmark compact />
          </h3>
          <p className="mt-3 font-serif leading-7 tracking-wide">
            一间随身书斋。读给自己听，写给惦念的人。
          </p>
          <span className="mt-5 inline-flex items-center gap-2 text-sm text-[#ffdb94]">
            看作品与创作手记{" "}
            <ArrowRight className="size-4 transition-transform group-hover:translate-x-1" />
          </span>
        </div>
      </Link>
    </section>
  );
}
