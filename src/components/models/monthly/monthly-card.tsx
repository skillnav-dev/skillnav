"use client";

import { useEffect, useRef } from "react";
import { Download } from "lucide-react";
import { Button } from "@/components/ui/button";
import { trackEvent } from "@/lib/track";
import type { MonthlyEntry } from "@/data/monthly-rankings";

interface MonthlyCardProps {
  month: string;
  title: string;
  dataDate: string;
  overall: MonthlyEntry[];
  value: MonthlyEntry[];
}

const W = 1080;
const PAD = 64;
const ROW = 66;
const SECTION_GAP = 24;
const FONT = '"PingFang SC", "Microsoft YaHei", "Noto Sans SC", "Source Han Sans SC", sans-serif';

function sectionHeight(rows: number) {
  return 96 + rows * ROW + SECTION_GAP;
}

/** Draws the shareable long image; the user's own CJK fonts render the Chinese text. */
function draw(canvas: HTMLCanvasElement, p: MonthlyCardProps) {
  const height = 300 + sectionHeight(p.overall.length) + sectionHeight(p.value.length) + 150;
  canvas.width = W;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const bg = ctx.createLinearGradient(0, 0, W, height);
  bg.addColorStop(0, "#1e1b4b");
  bg.addColorStop(1, "#312e81");
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, height);

  ctx.fillStyle = "#c7d2fe";
  ctx.font = `600 30px ${FONT}`;
  ctx.fillText("SkillNav 大模型月榜", PAD, 110);
  ctx.fillStyle = "#ffffff";
  ctx.font = `800 64px ${FONT}`;
  ctx.fillText(p.title, PAD, 190);
  ctx.fillStyle = "rgba(255,255,255,0.65)";
  ctx.font = `400 26px ${FONT}`;
  ctx.fillText(`数据日期 ${p.dataDate} · Epoch AI、LMArena（CC BY 4.0）· 价格 OpenRouter`, PAD, 240);

  let y = 300;
  const section = (heading: string, entries: MonthlyEntry[], metric: (e: MonthlyEntry) => string) => {
    ctx.fillStyle = "#a5b4fc";
    ctx.font = `700 36px ${FONT}`;
    ctx.fillText(heading, PAD, y + 50);
    y += 96;
    entries.forEach((e, i) => {
      if (i % 2 === 0) {
        ctx.fillStyle = "rgba(255,255,255,0.05)";
        ctx.fillRect(PAD - 16, y, W - 2 * PAD + 32, ROW);
      }
      const mid = y + ROW / 2 + 11;
      ctx.fillStyle = "rgba(255,255,255,0.5)";
      ctx.font = `600 30px ${FONT}`;
      ctx.fillText(String(i + 1).padStart(2, " "), PAD, mid);
      ctx.fillStyle = "#ffffff";
      ctx.font = `600 32px ${FONT}`;
      ctx.fillText(e.name, PAD + 70, mid);
      const nameWidth = ctx.measureText(e.name).width;
      if (e.isChinese) {
        ctx.fillStyle = "#fbbf24";
        ctx.font = `500 22px ${FONT}`;
        ctx.fillText("国产", PAD + 86 + nameWidth, mid - 2);
      }
      ctx.fillStyle = "#e0e7ff";
      ctx.font = `700 32px ${FONT}`;
      ctx.textAlign = "right";
      ctx.fillText(metric(e), W - PAD, mid);
      ctx.textAlign = "left";
      y += ROW;
    });
    y += SECTION_GAP;
  };

  section("综合榜前 10", p.overall, (e) => e.score.toFixed(1));
  section("性价比前 10（每美元综合分）", p.value, (e) => (e.value ?? 0).toFixed(1));

  ctx.fillStyle = "rgba(255,255,255,0.85)";
  ctx.font = `700 34px ${FONT}`;
  ctx.fillText("skillnav.dev/models/monthly", PAD, height - 70);
  ctx.fillStyle = "rgba(255,255,255,0.5)";
  ctx.font = `400 24px ${FONT}`;
  ctx.textAlign = "right";
  ctx.fillText("排名不受推广影响", W - PAD, height - 70);
  ctx.textAlign = "left";
}

export function MonthlyCard(props: MonthlyCardProps) {
  const ref = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    if (ref.current) draw(ref.current, props);
  }, [props]);

  const download = () => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `skillnav-models-${props.month}.png`;
      a.click();
      URL.revokeObjectURL(a.href);
    }, "image/png");
    trackEvent("monthly_card_download", { month: props.month });
  };

  return (
    <div className="space-y-3">
      <canvas ref={ref} className="w-full max-w-xs rounded-lg border border-border/60" aria-label={`${props.title} 长图预览`} />
      <Button variant="outline" size="sm" onClick={download}>
        <Download className="size-4" />
        下载长图（1080 宽 PNG）
      </Button>
    </div>
  );
}
