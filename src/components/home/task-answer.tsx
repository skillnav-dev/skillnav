"use client";

import { DestinationLink } from "@/components/shared/destination-link";
import { useState } from "react";
import { ArrowRight, Check, Flag } from "lucide-react";
import { tasks, type TaskId, type Task } from "@/lib/task-search";
import { trackEvent } from "@/lib/track";

type Choose = (destination: string) => void;

export function TaskAnswer({ ids, choose }: { ids: TaskId[]; choose: Choose }) {
  const [selected, select] = useState<TaskId | null>(ids.length === 1 ? ids[0] : null);
  const [feedback, setFeedback] = useState("");
  const task: Task | null = selected && tasks[selected];
  return (
    <div className="mt-5 text-left">
      {ids.length > 1 && (
        <div className="mb-3 flex flex-wrap items-center gap-2 text-sm">
          <span>先做哪一步？</span>
          {ids.map(id => <button type="button" key={id} aria-pressed={id === selected}
            className="min-h-10 rounded-full border px-3 aria-pressed:bg-foreground aria-pressed:text-background"
            onClick={() => { select(id); setFeedback(""); }}>{tasks[id].title}</button>)}
        </div>
      )}
      {selected && task && <section className="grid gap-5 rounded-2xl bg-[#103e3a] p-5 text-white sm:grid-cols-[1.6fr_1fr] sm:p-7">
        <div>
          <p className="text-xs font-medium tracking-widest text-[#cdf49d]">建议下一步</p>
          <h2 className="mt-1.5 text-xl font-semibold sm:text-2xl">{task.title}</h2>
          <p className="mt-2 text-sm leading-6 text-emerald-50">{task.hint}</p>
          <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <DestinationLink href={task.href} onClick={() => choose(selected)} className="inline-flex min-h-11 items-center gap-2 rounded-lg bg-[#d4fa99] px-4 font-semibold text-[#103e3a] hover:bg-white">
              {task.action}<ArrowRight className="size-4 shrink-0" />
            </DestinationLink>
            {task.other && <DestinationLink href={task.other[1]} onClick={() => choose(selected + "-alt")} className="py-2 underline underline-offset-4">{task.other[0]}</DestinationLink>}
          </div>
        </div>
        <div className="border-t border-white/25 pt-4 sm:border-t-0 sm:border-l sm:pt-0 sm:pl-5">
          <p className="flex items-center gap-2 text-sm font-medium text-[#cdf49d]"><Flag className="size-4" />怎样算完成</p>
          <p className="mt-2 text-sm leading-6">{task.done}</p>
          <div className="mt-3 text-sm text-emerald-50">
            {feedback ? <span className="inline-flex items-center gap-1"><Check className="size-4" />{feedback}</span> :
              <>方向对吗？{["对", "不对"].map((v, i) => <button key={v} type="button"
                className="ml-1 min-h-10 min-w-10 rounded-lg border border-white/30 px-2 hover:bg-white/15"
                onClick={() => {
                  trackEvent("task_feedback", { task: selected, helpful: !i });
                  setFeedback(i ? "可以换个关键词，或按栏目搜索" : "谢谢反馈");
                }}>{v}</button>)}</>}
          </div>
        </div>
      </section>}
    </div>
  );
}
