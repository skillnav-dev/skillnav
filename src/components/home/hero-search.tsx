"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, ChevronDown, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { FILE_GUIDE, isFileTask } from "@/lib/filesystem-guide";
import { matchingTasks, sensitive, type TaskId } from "@/lib/task-search";
import { trackEvent } from "@/lib/track";
import { TaskAnswer } from "./task-answer";

const scopes = [["all", "全站"], ["skills", "Skills"], ["mcp", "MCP"], ["articles", "文章"]];
const samples = ["免费 API", "编程用哪个模型", "做周报 PPT", "整理文件", "Claude 额度"];
type Group = { label: string; items: { title: string; href: string }[] };
type Answer = { ids?: TaskId[]; groups?: Group[]; message?: string; retry?: boolean; busy?: boolean };

// A native form submission before hydration reloads the page and loses the query.
const subscribe = () => () => {};
export function HeroSearch() {
  const ready = useSyncExternalStore(subscribe, () => true, () => false);
  const [query, setQuery] = useState("");
  const [scope, setScope] = useState("all");
  const [attempt, setAttempt] = useState(0);
  const [answer, setAnswer] = useState<Answer>({});
  const request = useRef<AbortController | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const start = useRef(0);
  const router = useRouter();

  useEffect(() => {
    start.current = performance.now();
    return () => request.current?.abort();
  }, []);

  function choose(destination: string) {
    const seconds = Math.ceil((performance.now() - start.current) / 1000);
    trackEvent("task_next", { destination, seconds, scope });
  }

  function reset() {
    request.current?.abort();
    request.current = null;
    setAnswer({});
  }

  async function run(value: string, area: string, catalogOnly = false) {
    reset();
    const q = value.trim();
    if (!q) {
      input.current?.focus();
      return setAnswer({ message: "先输入要做的事，或点上方示例。" });
    }
    if (sensitive(q)) return setAnswer({ message: "请移除密码、密钥、联系方式或本地路径，只描述想做的事。" });
    input.current?.blur();
    if (!catalogOnly && area !== "articles" && isFileTask(q)) {
      setAnswer({ message: "正在打开演示文件夹配置指南…" });
      choose("files");
      return router.push(FILE_GUIDE);
    }
    if (area !== "all") {
      choose(area);
      return router.push("/" + area + "?q=" + encodeURIComponent(q));
    }
    const ids = catalogOnly ? [] : matchingTasks(q);
    setAttempt(n => n + 1);
    trackEvent("task_search", { task: ids[0] ?? "catalog", multiple: ids.length > 1 });
    if (ids.length) return setAnswer({ ids });
    if (q.length > 100 || !/[\p{L}\d]/u.test(q)) {
      return setAnswer({ message: "请用 100 字以内的工具名或任务关键词搜索。" });
    }
    const controller = new AbortController();
    request.current = controller;
    const timeout = setTimeout(() => controller.abort(), 8000);
    setAnswer({ busy: true });
    try {
      const params = new URLSearchParams({ type: "search", view: "site", limit: "3", q });
      const res = await fetch("/api/skill/query?" + params, { signal: controller.signal });
      if (!res.ok) throw Error();
      const { groups, partial }: { groups: Group[]; partial: boolean } = await res.json();
      if (!Array.isArray(groups)) throw Error();
      if (request.current !== controller) return;
      const message = partial ? "部分目录暂时无法读取，可以重试。" :
        !groups.length ? "没找到对应任务。试试工具名、简短关键词，或选择上方示例。" : undefined;
      setAnswer({ groups, message, retry: partial });
      trackEvent("task_results", { state: partial ? "partial" : groups.length ? "found" : "empty" });
    } catch {
      if (request.current === controller) {
        setAnswer({ message: "查询暂时不可用。请重试，或选择上方示例。", retry: true });
        trackEvent("task_results", { state: "error" });
      }
    } finally {
      clearTimeout(timeout);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <form role="search" aria-busy={!ready} onSubmit={e => { e.preventDefault(); void run(query, scope); }}
        className="flex min-h-14 items-center rounded-xl border border-emerald-900/30 bg-background p-1.5 text-foreground shadow-[0_6px_24px_-10px_#10443f36] focus-within:ring-2 focus-within:ring-emerald-600 dark:border-emerald-200/40 sm:min-h-16">
        <div className="relative border-r">
          <label htmlFor="hero-search-scope" className="sr-only">搜索范围</label>
          <select disabled={!ready} id="hero-search-scope" value={scope} onChange={e => { reset(); setScope(e.target.value); }}
            className="h-11 cursor-pointer appearance-none bg-background pr-6 pl-2 text-sm font-medium sm:pr-8 sm:pl-4">
            {scopes.map(([id, title]) => <option key={id} value={id}>{title}</option>)}
          </select>
          <ChevronDown className="pointer-events-none absolute top-1/2 right-1.5 size-4 -translate-y-1/2 sm:right-3" />
        </div>
        <Input disabled={!ready} type="search" ref={input} value={query} autoComplete="off" enterKeyHint="search"
          aria-label={scope === "all" ? "全站任务搜索" : "搜索" + scopes.find(s => s[0] === scope)?.[1]}
          placeholder={!ready ? "正在准备搜索…" : scope === "all" ? "输入任务或工具名" : "输入关键词"}
          onChange={e => { reset(); setQuery(e.target.value); }}
          className="h-11 min-w-0 flex-1 border-0 px-3 text-base shadow-none focus-visible:ring-0 md:text-base dark:bg-transparent" />
        <button disabled={!ready} type="submit" aria-label="搜索" className="flex size-11 shrink-0 items-center justify-center gap-2 rounded-lg bg-[#10443f] text-white hover:bg-[#1a5b53] sm:w-24 dark:bg-[#d4fa99] dark:text-[#103e3a]">
          <Search className="size-5" /><span className="hidden text-sm font-semibold sm:inline">搜索</span>
        </button>
      </form>
      <div className="mt-2 flex flex-wrap justify-center gap-x-4 text-sm text-muted-foreground">
        {samples.map(term => <button disabled={!ready} key={term} type="button" className="min-h-10 hover:text-foreground hover:underline"
          onClick={() => { setScope("all"); setQuery(term); void run(term, "all"); }}>{term}</button>)}
      </div>
      <div aria-live="polite" aria-busy={answer.busy}>
        {answer.busy && <p className="py-4">正在查找工具、模型与文章…</p>}
        {answer.message && <p className="mt-3 rounded-lg bg-background px-3 py-4 text-sm">
          {answer.message} {answer.retry && <button type="button" className="underline" onClick={() => run(query, scope, true)}>重试</button>}
        </p>}
        {answer.ids && <TaskAnswer key={attempt} ids={answer.ids} choose={choose} />}
        {answer.ids && <button type="button" className="mt-2 min-h-10 text-sm text-muted-foreground underline underline-offset-4" onClick={() => run(query, "all", true)}>
          继续查找相关工具和文章
        </button>}
        {answer.groups?.map(g => <section key={g.label} className="mt-3 rounded-xl border bg-background p-4 text-left">
          <h2 className="text-sm font-medium text-muted-foreground">{g.label}</h2>
          {g.items.map(item => <Link key={item.href} href={item.href} onClick={() => choose(g.label)}
            className="flex min-h-11 items-center justify-between gap-4 py-2 text-sm font-medium wrap-anywhere hover:underline">
            {item.title}<ArrowRight className="size-4 shrink-0" />
          </Link>)}
        </section>)}
      </div>
    </div>
  );
}
