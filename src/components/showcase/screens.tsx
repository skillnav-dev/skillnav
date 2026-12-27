"use client";

import Image from "next/image";
import { useRef, useState } from "react";
import {
  ArrowUpRight,
  BookOpen,
  Maximize2,
  Mic,
  PenTool,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

const shots = [
  {
    name: "跟读",
    key: "voice",
    icon: Mic,
    path: "/follow?book=zengguang&page=105",
    description: "《增广贤文》第 105 段，声音带动金色高亮",
  },
  {
    name: "阅读",
    key: "read",
    icon: BookOpen,
    path: "/#shelf",
    description: "月夜山水中的《道德经》阅读页",
  },
  {
    name: "手抄",
    key: "write",
    icon: PenTool,
    path: "/juan",
    description: "为一个人亲手抄一卷经，选择书目与落款",
  },
];

export function Screens({ origin }: { origin: string }) {
  const [selected, select] = useState(0);
  const viewer = useRef<HTMLDialogElement>(null);
  const current = shots[selected];

  function controls(expanded: boolean) {
    return (
      <div
        className="flex items-center justify-center gap-1 text-sm"
        role="group"
        aria-label="浏览手机实景"
      >
        {shots.map(({ name, icon: Icon }, index) => (
          <button
            key={name}
            type="button"
            aria-label={name + "实景"}
            aria-pressed={selected === index}
            onClick={() => {
              select(index);
              if (!expanded && window.matchMedia("(max-width:767px)").matches)
                viewer.current?.showModal();
            }}
            className={cn(
              "flex min-h-11 cursor-pointer items-center gap-1.5 rounded-lg px-2 transition-colors min-[365px]:px-3 hover:bg-white/10 focus-visible:outline-2 md:px-2.5",
              selected === index ? "text-[#ffdd9a]" : "text-[#e3e8e5]",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            <span
              className={cn(
                "py-1",
                selected === index &&
                  "underline decoration-[#ffdc9699] underline-offset-[7px]",
              )}
            >
              {name}
            </span>
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className="relative flex flex-col items-center justify-center md:absolute md:top-1/2 md:right-[4%] md:-translate-y-1/2 lg:right-[7%]">
      <button
        type="button"
        onClick={() => viewer.current?.showModal()}
        aria-label={"放大查看" + current.name + "实景"}
        className="group relative mb-4 hidden w-[186px] cursor-zoom-in rounded-[33px] bg-linear-to-br from-[#fff1c8] via-[#645f55] to-[#e1ccae] p-[2px] shadow-[0_24px_48px_#031112cc] ring-1 ring-black/90 transition-transform duration-500 motion-safe:hover:-translate-y-1 md:block lg:w-[208px]"
      >
        <span className="relative block rounded-[31px] bg-[#0a0c0c] p-[6px]">
          <span className="relative block aspect-[390/844] overflow-hidden rounded-[25px] bg-[#051d1e]">
            {shots.map(({ key, description }, i) => (
              <Image
                key={key}
                src={"/showcase/jingdu/" + key + ".webp"}
                unoptimized
                fill
                alt={description}
                aria-hidden={selected !== i}
                className={cn(
                  "object-cover object-top motion-safe:transition-opacity motion-safe:duration-500",
                  selected === i ? "opacity-100" : "opacity-0",
                )}
              />
            ))}
          </span>
        </span>
        <span className="absolute -right-2 -bottom-2 rounded-full border border-amber-100/35 bg-[#0f302f] p-2 text-[#ffe1aa] transition-colors group-hover:bg-[#28504a]">
          <Maximize2 className="size-4" />
        </span>
      </button>
      <div className="rounded-full border border-[#ffe2a436] bg-[#041b1bbf] px-1 backdrop-blur-sm">
        {controls(false)}
      </div>
      <dialog
        ref={viewer}
        aria-label="静读手机实景"
        onClick={(e) => {
          if (e.target === e.currentTarget) viewer.current?.close();
        }}
        className="fixed inset-0 m-auto max-h-[98dvh] w-full max-w-lg overflow-auto bg-transparent text-white backdrop:bg-[#011111]/95 backdrop:backdrop-blur-md"
      >
        <div className="mx-auto flex w-fit flex-col items-center gap-3 py-3">
          <div className="flex w-full items-center justify-between gap-1">
            {controls(true)}
            <Button
              variant="ghost"
              size="icon"
              onClick={() => viewer.current?.close()}
              aria-label="关闭实景"
            >
              <X />
            </Button>
          </div>
          <Image
            src={"/showcase/jingdu/" + current.key + ".webp"}
            alt={current.description}
            unoptimized
            width={390}
            height={current.key === "write" ? 954 : 844}
            className="max-h-[calc(95dvh-146px)] w-auto max-w-[88vw] rounded-2xl ring-1 ring-white/25"
          />
          <a
            href={origin + current.path}
            target="_blank"
            rel="noopener noreferrer"
            className="flex min-h-11 items-center gap-2 text-[#ffdd9a] hover:underline"
          >
            去静读体验{current.name}
            <ArrowUpRight className="size-4" />
          </a>
        </div>
      </dialog>
    </div>
  );
}
