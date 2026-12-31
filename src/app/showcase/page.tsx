import type { Metadata } from "next";
import { Feature } from "@/components/showcase/feature";
import { StudioNote } from "@/components/showcase/studio-note";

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
      <StudioNote />
    </div>
  );
}
