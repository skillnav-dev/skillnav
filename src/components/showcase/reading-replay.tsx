"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// Character positions from chapter one, replayed without microphone access.
const positions = [0, 3, 5, 6, 9, 11, 12];
const source = ["道可道", "非常道", "名可名", "非常名"];

export function ReadingReplay() {
  const [step, setStep] = useState(1);
  const [playing, setPlaying] = useState(false);
  const last = positions.length - 1;
  const position = positions[step];

  useEffect(() => {
    if (!playing) return;
    const id = setTimeout(() => {
      const next = step + 1;
      setStep(next);
      if (next === last) setPlaying(false);
    }, 850);
    return () => clearTimeout(id);
  }, [step, playing, last]);

  return (
    <figure className="my-8 rounded-2xl border bg-card p-5 text-card-foreground sm:p-8">
      <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>《道德经》第一章</span>
        <span>跟读预览 · 无声</span>
      </div>
      <div className="mt-5 flex min-h-16 flex-col justify-center gap-3 text-center">
        <div className="font-serif text-[21px] leading-relaxed min-[365px]:text-2xl font-semibold tracking-wider text-muted-foreground md:text-[26px]">
          {source.map((part, i) => (
            <span key={part} className="inline-block">
              {[...part].map((char, j) => (
                <span
                  key={j}
                  className={cn(
                    "motion-safe:transition-colors",
                    i * 3 + j < position &&
                      "text-[#89551b] dark:text-[#ffd384]",
                  )}
                >
                  {char}
                </span>
              ))}
              {i === 3 ? "；" : "，"}
            </span>
          ))}
        </div>
      </div>
      <div className="mt-5 flex items-center gap-4">
        <Button
          type="button"
          size="icon"
          aria-label={playing ? "暂停回放" : "播放追字演示"}
          className="size-11 rounded-full"
          onClick={() => {
            if (step === last) setStep(0);
            setPlaying(!playing);
          }}
        >
          {playing ? (
            <Pause />
          ) : step === last ? (
            <RotateCcw />
          ) : (
            <Play fill="currentColor" />
          )}
        </Button>
        <input
          type="range"
          className="h-11 w-full min-w-0 cursor-pointer accent-primary"
          min={0}
          max={last}
          value={step}
          aria-label="追字演示进度"
          aria-valuetext={position + " / 12 字"}
          onChange={(e) => {
            setPlaying(false);
            setStep(Number(e.target.value));
          }}
        />
      </div>
      <figcaption className="mt-3 text-xs leading-6 text-muted-foreground">
        点播放，跟着金色的字读一遍。也可以拖动进度条，停在喜欢的地方。
      </figcaption>
    </figure>
  );
}
