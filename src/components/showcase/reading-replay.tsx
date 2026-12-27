"use client";

import { useEffect, useState } from "react";
import { Pause, Play, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

// First seven partial transcripts from a synthetic Mandarin reading of chapter one.
// Replay only the text. The portfolio never initializes audio capture or inference.
const transcript = [
  "道",
  "道可到",
  "道可到非常",
  "道可到非常到",
  "道可到非常到明可明",
  "道可到非常到明可明非常",
  "道可到非常到明可明非常明",
];
const source = ["道可道", "非常道", "名可名", "非常名"];

export function ReadingReplay() {
  const [step, setStep] = useState(1);
  const [playing, setPlaying] = useState(false);
  const last = transcript.length - 1;
  const heard = transcript[step];
  const position = step ? heard.length : 0;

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
        <span>合成朗读 · 文字回放</span>
      </div>
      <div className="mt-7 flex min-h-24 flex-col justify-center gap-3 text-center">
        <div className="text-sm text-muted-foreground">识别结果　{heard}</div>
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
          aria-valuetext={heard}
          onChange={(e) => {
            setPlaying(false);
            setStep(Number(e.target.value));
          }}
        />
      </div>
      <figcaption className="mt-3 text-xs leading-6 text-muted-foreground">
        拖动进度条，对照识别结果和原文。此处为无声演示，不使用麦克风。
      </figcaption>
    </figure>
  );
}
