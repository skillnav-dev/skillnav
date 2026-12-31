import Image from "next/image";
import localFont from "next/font/local";
import { cn } from "@/lib/utils";

const brush = localFont({
  src: "../../../public/showcase/jingdu/river-title.ttf",
  display: "swap",
});

export const jingdu = "https://jingdu.guoxue.si";

export function River({ compact = false }: { compact?: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
    >
      <div
        className={cn(
          "absolute inset-x-0 top-0 md:bottom-0 md:h-auto",
          compact ? "h-[320px] md:left-[27%]" : "h-[410px] md:left-0",
        )}
      >
        <picture className="absolute inset-0">
          <source
            media="(max-width: 767px)"
            srcSet="/showcase/jingdu/night-river.webp"
          />
          <Image
            src="/showcase/jingdu/night-river-wide.webp"
            alt=""
            fill
            unoptimized
            loading={compact ? "lazy" : "eager"}
            className="object-cover object-[50%_60%] md:object-[50%_65%]"
          />
        </picture>
        <div
          className={cn(
            "absolute left-1/2 -translate-x-1/2 -translate-y-1/2 rounded-full bg-radial-[at_34%_28%] from-[#fffee4] via-[#ffedbc] to-[#f1ca85] shadow-[0_0_38px_#ffd78570,0_0_105px_#ffcb676b] ring-1 ring-[#ffefc8] outline-1 outline-offset-8 outline-[#ffe0a361]",
            compact
              ? "top-[29%] size-16 md:top-[28%] md:size-14"
              : "top-[27%] size-[84px] md:top-[29%] md:size-[88px] lg:size-[106px]",
          )}
        >
          <span className="absolute -inset-5 rounded-full border border-amber-100/20 motion-safe:animate-[pulse_6s_ease-in-out_infinite]" />
        </div>
        <div className="absolute top-[61%] left-[47%] size-2 rounded-full bg-[#fff8bf] shadow-[0_0_14px_4px_#ffab25] blur-[3px] motion-safe:animate-[pulse_3s_ease-in-out_infinite] md:top-[67%]" />
        <div className="absolute inset-0 bg-gradient-to-b from-transparent via-transparent via-50% to-[#041c1c] md:hidden" />
      </div>
      <div
        className={cn(
          "absolute inset-0 hidden md:block",
          compact
            ? "bg-linear-to-r from-[#041c1c] from-28% via-[#041c1c]/40 via-50% to-transparent to-65%"
            : "bg-linear-to-r from-[#021919]/95 via-[#041919]/70 via-24% to-transparent to-45%",
        )}
      />
    </div>
  );
}

export function Wordmark({ compact = false }: { compact?: boolean }) {
  return (
    <span className="inline-flex items-center gap-3 align-middle text-[#fff3d6]">
      <span
        className={cn(
          brush.className,
          "tracking-[0.07em] drop-shadow-sm",
          compact
            ? "text-5xl md:text-6xl"
            : "text-[68px] leading-[1.1] md:text-[82px] lg:text-[100px]",
        )}
      >
        静读
      </span>
      <span
        aria-hidden="true"
        className="rotate-3 rounded-[3px] bg-[#a63b24] px-[3px] py-[5px] font-serif text-[13px] leading-none font-semibold tracking-widest text-[#fff5d8] ring-1 ring-[#ffbb89] [writing-mode:vertical-rl]"
      >
        月夜
      </span>
    </span>
  );
}

export function NoteSignature() {
  return (
    <p className="my-8 text-center leading-none sm:my-12">
      <strong
        className={cn(
          brush.className,
          "text-[52px] font-normal tracking-[0.08em] sm:text-[62px]",
        )}
      >
        静读
        <span className="absolute mt-[0.85em] font-serif text-[0.52em] text-[#a63b24] dark:text-[#ecad88]">
          。
        </span>
      </strong>
    </p>
  );
}
