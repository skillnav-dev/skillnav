import Link from "next/link";
import { matchingTasks, tasks } from "@/lib/task-search";

// Never forward a visitor's raw text into a new URL.
export function TaskRecovery({ query }: { query?: string }) {
  const id = query && matchingTasks(query)[0];
  return (
    <div className="mt-4 flex flex-col items-center gap-1 text-sm">
      {id && id !== "organize" && id !== "quota" && (
        <Link className="py-2 font-medium text-primary underline underline-offset-4" href={tasks[id].href}>
          相关任务 · {tasks[id].title}
        </Link>
      )}
      <Link className="py-2 underline underline-offset-4" href="/search">换到全站任务搜索</Link>
    </div>
  );
}
