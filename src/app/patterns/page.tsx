"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BarChart3, ChevronDown, Info, MapPin, PenLine, ScrollText, TrendingUp } from "lucide-react";
import { PageHead } from "@/components/writing/page-head";
import {
  EXAM_GENRE_LABEL,
  HIGH_FREQ_GENRES,
  PRACTICAL_GENRES,
  fetchExamInsights,
  fetchExamStats,
  isPracticalGenre,
  type ExamInsight,
  type ExamGenreStat,
  type ExamStats,
  type ExamTaskEvidence,
} from "@/lib/writing/exam-bank";
import { BASE_PATH } from "@/lib/writing";
import { cn } from "@/lib/utils";

type Tab = "genre" | "province" | "common";

export default function PatternsPage() {
  const [stats, setStats] = useState<ExamStats | null>(null);
  const [insights, setInsights] = useState<ExamInsight[]>([]);
  const [failed, setFailed] = useState(false);
  const [tab, setTab] = useState<Tab>("genre");

  useEffect(() => {
    fetchExamStats().then(setStats).catch(() => setFailed(true));
    fetchExamInsights().then((d) => setInsights(d.insights)).catch(() => setInsights([]));
  }, []);

  const insightOf = (id: string) => insights.find((x) => x.genre === id);

  const practical = useMemo(() => {
    if (!stats) return [];
    // Always follow the site-wide canonical order, independent of JSON key order.
    return PRACTICAL_GENRES.filter((id) => stats.byGenre[id]?.kind === "practical").map(
      (id) => [id, stats.byGenre[id]] as [string, ExamGenreStat],
    );
  }, [stats]);
  const argument = useMemo(() => {
    if (!stats) return [];
    return Object.entries(stats.byGenre).filter(([, s]) => s.kind === "argument");
  }, [stats]);
  const other = useMemo(() => {
    if (!stats) return [];
    return Object.entries(stats.byGenre).filter(([, s]) => s.kind === "other");
  }, [stats]);

  if (failed) {
    return (
      <main className="relative z-10 mx-auto w-full max-w-[1180px] px-3 pb-24 pt-6 sm:px-6 sm:pt-8">
        <PageHead kicker="考情" title="真题考情" desc="真题统计加载失败，请刷新页面重试。" />
      </main>
    );
  }
  if (!stats) {
    return (
      <main className="relative z-10 mx-auto w-full max-w-[1180px] px-3 pb-24 pt-6 sm:px-6 sm:pt-8">
        <PageHead kicker="考情" title="真题考情" desc="正在加载真题统计……" />
      </main>
    );
  }

  const c = stats.conventions;
  const nPractical = practical.reduce((n, [, s]) => n + s.count, 0);
  const nArgument = argument.reduce((n, [, s]) => n + s.count, 0);
  const maxCount = Math.max(1, ...Object.values(stats.byGenre).map((g) => g.count));

  return (
    <main className="relative z-10 mx-auto w-full max-w-[1180px] px-3 pb-24 pt-6 sm:px-6 sm:pt-8">
      <PageHead
        kicker="考情"
        title="真题考情与共性"
        desc={`${stats.provinces} 个省、${stats.essayTasks} 道历年真题写作题（${stats.source}）。每道应用文都按题意归入具体类型，数字下面的题目就是证据。`}
      />

      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="考情视角">
        {([
          { id: "genre" as const, label: "按体裁" },
          { id: "province" as const, label: "按省份" },
          { id: "common" as const, label: "高频共性" },
        ]).map((t) => (
          <button
            key={t.id}
            type="button"
            role="tab"
            aria-selected={tab === t.id}
            onClick={() => setTab(t.id)}
            className={cn(
              "inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] px-4 text-sm font-bold transition-colors duration-150",
              tab === t.id ? "bg-primary text-white" : "bg-card text-muted-foreground shadow-soft hover:text-foreground",
            )}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "genre" ? (
        <div className="mt-4 space-y-4">
          <section className="surface p-5" data-testid="genre-chart">
            <h2 className="flex items-center gap-2 text-base font-black">
              <BarChart3 className="size-4 text-primary" /> 各类型出现频次
            </h2>
            <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
              应用文 {nPractical} 题、议论文 {nArgument} 题。点每一行展开，可以看到这个数字是由哪些真题组成的，以及每道题为什么归到这一类。
            </p>

            <h3 className="mb-2 mt-5 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              应用文 · {nPractical} 题
            </h3>
            <ul className="space-y-1">
              {practical.map(([id, g]) => (
                <GenreRow key={id} id={id} g={g} max={maxCount} tone="practical" insight={insightOf(id)} />
              ))}
            </ul>

            <h3 className="mb-2 mt-6 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
              议论文 · {nArgument} 题
            </h3>
            <ul className="space-y-1">
              {argument.map(([id, g]) => (
                <GenreRow key={id} id={id} g={g} max={maxCount} tone="argument" />
              ))}
            </ul>

            {other.length ? (
              <p className="mt-5 rounded-2xl bg-muted px-3.5 py-2.5 text-xs leading-relaxed text-muted-foreground">
                另有 {other.reduce((n, [, s]) => n + s.count, 0)} 道题不是作文（
                {other.map(([, s]) => s.label).join("、")}
                ），不计入上面的统计：
                {other.flatMap(([, s]) => s.tasks).map((t) => `${t.province} ${t.year}`).join("、")}。
              </p>
            ) : null}
          </section>
        </div>
      ) : null}

      {tab === "province" ? (
        <section className="surface mt-4 p-5">
          <h2 className="flex items-center gap-2 text-base font-black">
            <MapPin className="size-4 text-primary" /> 各省考法
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            应用文占比越高的省，越该背应用文模板；占比越低的省，议论文也要准备。
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-extrabold text-muted-foreground">
                  <th className="pb-2 pr-3">省份</th>
                  <th className="pb-2 pr-3">年份</th>
                  <th className="pb-2 pr-3">应用文</th>
                  <th className="pb-2">高频类型</th>
                </tr>
              </thead>
              <tbody>
                {Object.entries(stats.byProvince).map(([p, s]) => (
                  <tr key={p} className="border-b border-border/60">
                    <td className="py-2.5 pr-3 font-bold">{p}</td>
                    <td className="py-2.5 pr-3 text-xs text-muted-foreground">
                      {s.years[0]}–{s.years[s.years.length - 1]}
                    </td>
                    <td className="py-2.5 pr-3">
                      <span
                        className={cn(
                          "chip",
                          s.practicalRatio >= 0.7
                            ? "bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]"
                            : s.practicalRatio >= 0.4
                              ? "bg-[#fff1d6] text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]"
                              : "bg-muted text-muted-foreground",
                        )}
                      >
                        {s.practical}/{s.practical + s.argument}
                      </span>
                    </td>
                    <td className="py-2.5 text-xs text-muted-foreground">
                      {s.genres
                        .slice(0, 3)
                        .map(([g, n]) => `${EXAM_GENRE_LABEL[g] ?? g} ${n}`)
                        .join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      ) : null}

      {tab === "common" ? (
        <div className="mt-4 space-y-4">
          <section className="surface p-5">
            <h2 className="flex items-center gap-2 text-base font-black">
              <TrendingUp className="size-4 text-primary" /> 一眼看清的共性
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              <Stat label="真题写作题总数" value={String(stats.essayTasks)} sub={`${stats.provinces} 个省`} />
              <Stat label="应用文占比" value={`${Math.round(c.应用文占比 * 100)}%`} sub="四川卷几乎全是应用文" />
              <Stat label="带编号提纲" value={`${Math.round(c.带编号提纲比例 * 100)}%`} sub="绝大多数给 2-3 条要点" />
              <Stat label="平均提纲条数" value={String(c.平均提纲条数)} sub="写作前先列点" />
              <Stat label="明确字数要求" value={`${Math.round(c.明确字数要求比例 * 100)}%`} sub="100 词最常见" />
              <Stat label="给出开头结尾" value={`${Math.round(c.给出开头结尾比例 * 100)}%`} sub="四川卷给称呼" />
              <Stat label="提供参考词汇" value={`${Math.round(c.提供参考词汇比例 * 100)}%`} sub="少数卷给" />
              <Stat label="平均题面长度" value={`${c["平均题面长度(字)"]} 字`} sub="题面都很短" />
            </div>
          </section>

          <section className="surface p-5">
            <h2 className="flex items-center gap-2 text-base font-black">
              <Info className="size-4 text-primary" /> 这些共性意味着什么
            </h2>
            <ol className="mt-3 space-y-2.5 text-sm leading-relaxed">
              <Finding n={1}>
                <b>应用文是主战场。</b>
                全国 {stats.essayTasks} 道真题里应用文 {nPractical} 道、议论文 {nArgument} 道，但分省差异极大：广东、四川几乎全是应用文，
                而河南、陕西、山东等省议论文占比更高。四川卷 22-26 年连续 5 年全是应用文，
                所以模板必须按<b>应用文类型</b>准备，不是按议论文。
              </Finding>
              <Finding n={2}>
                <b>题面永远给编号提纲。</b>
                {Math.round(c.带编号提纲比例 * 100)}% 的题面带编号要点，平均 {c.平均提纲条数} 条。
                阅卷第一件事就是「提纲给几条、是否都写到」——漏一条按比例扣分。
                所以写作动笔前先把提纲列成 3 行，每行一段，中间段用 First / Second / Last 交代清楚。
              </Finding>
              <Finding n={3}>
                <b>字数集中在 100 词。</b>
                最常见的是 100 词（{c.最常见词数要求.find(([w]) => w === "100")?.[1] ?? 0} 次）和 120 词
                （{c.最常见词数要求.find(([w]) => w === "120")?.[1] ?? 0} 次）。
                100 词 = 3 段 × 3 句左右，写不满说明没展开，写过头说明在凑字数。
              </Finding>
              <Finding n={4}>
                <b>四川卷给称呼和开头。</b>
                四川卷连续给 "Dear Prof. Smith, / How are you?" 或 "Dear Freshmen," 这类顶格称呼加一句开头，
                并且明确「开头已给出，不计入总词数」。所以<b>称呼和第一句要背</b>，省下来的都是正文内容。
              </Finding>
              <Finding n={5}>
                <b>提纲的顺序就是段落的顺序。</b>
                提纲第 1 条 → 第 1 段，第 2 条 → 第 2 段，最后一条 → 结尾段。
                真题里的内容要点几乎都是「目的 / 时间地点 / 内容 / 注意事项 / 期待」这类可直接写成一段的顺序型要点。
                套写时中间段也要按提纲逐条对应，不能只套开头和结尾。
              </Finding>
              <Finding n={6}>
                <b>体裁固定，话题不固定。</b>
                话题集中在校园生活、班级活动、外教互动、环保、求职申请。
                所以模板（骨架 + 句型）要按体裁背死，话题词每次换新的——这正是「背模板 → 套写」能成立的原因。
              </Finding>
            </ol>
          </section>
        </div>
      ) : null}
    </main>
  );
}

/** One bar in the genre chart, expandable to the real papers behind the number. */
function GenreRow({
  id,
  g,
  max,
  tone,
  insight,
}: {
  id: string;
  g: ExamGenreStat;
  max: number;
  tone: "practical" | "argument";
  insight?: ExamInsight;
}) {
  const [open, setOpen] = useState(false);
  const pct = Math.max(2, Math.round((g.count / max) * 100));
  const label = EXAM_GENRE_LABEL[id] ?? g.label ?? id;
  const isPrac = isPracticalGenre(id);
  const practiceHref = isPrac
    ? `${BASE_PATH}/mock/?source=exam&genre=${encodeURIComponent(id)}`
    : null;

  return (
    <li className="rounded-2xl" data-genre={id} data-count={g.count}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((v) => !v)}
        className="flex w-full items-center gap-3 rounded-2xl px-2 py-1.5 text-left transition-colors hover:bg-secondary/40"
      >
        <ChevronDown
          className={cn("size-4 shrink-0 text-muted-foreground transition-transform duration-150", open && "rotate-180")}
        />
        <span className="flex w-[172px] shrink-0 items-center gap-1.5">
          <span className="text-sm font-bold">{label}</span>
          {isPrac && HIGH_FREQ_GENRES.includes(id) ? (
            <span className="rounded-[var(--radius-md)] bg-primary/15 px-1.5 py-0.5 text-[10px] font-extrabold text-primary">
              高频
            </span>
          ) : null}
        </span>
        <span className="h-5 min-w-0 flex-1 overflow-hidden rounded-[var(--radius-md)] bg-muted">
          <span
            className={cn("block h-full rounded-full", tone === "practical" ? "bg-primary" : "bg-[#6cb6ff]")}
            style={{ width: `${pct}%` }}
          />
        </span>
        <span className="w-8 shrink-0 text-right font-mono text-sm font-black">{g.count}</span>
        <span className="hidden w-[150px] shrink-0 text-right text-xs text-muted-foreground sm:block">
          {g.provinces} 省 · {g.years[g.years.length - 1]}–{g.years[0]}
        </span>
      </button>

      {open ? (
        <div className="pop-in px-2 pb-3 pt-1">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs text-muted-foreground">
              这 {g.count} 题分别来自 {g.topProvinces.map(([p, n]) => `${p} ${n}`).join("、")}
              {g.provinces > g.topProvinces.length ? " 等" : ""}。
            </p>
            {practiceHref ? (
              <Link
                href={practiceHref}
                className="inline-flex h-8 shrink-0 items-center gap-1 rounded-[var(--radius-md)] bg-primary px-3 text-xs font-bold text-white transition-colors hover:bg-primary/90"
              >
                <PenLine className="size-3.5" /> 去练习{label}
              </Link>
            ) : null}
          </div>
          {insight ? <GenreInsightCard insight={insight} /> : null}
          <ul className="space-y-1.5">
            {g.tasks.map((t) => (
              <TaskItem key={t.id} t={t} tone={tone} />
            ))}
          </ul>
        </div>
      ) : null}
    </li>
  );
}

/** Hand-reviewed 考情 summary shown above the papers of a genre. */
function GenreInsightCard({ insight }: { insight: ExamInsight }) {
  const max = Math.max(1, ...insight.groups.map((x) => x.count));
  return (
    <div className="mb-3 rounded-2xl border border-border bg-muted/60 p-4" data-testid="genre-insight">
      <div className="text-sm font-black">{insight.title}</div>
      <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{insight.summary}</p>
      <div className="mt-3 space-y-2">
        {insight.groups.map((grp) => (
          <div key={grp.label} data-insight-group={grp.label}>
            <div className="flex items-center gap-2">
              <span className={cn("w-28 shrink-0 truncate text-xs font-bold sm:w-36", grp.top ? "text-primary" : "")}>{grp.label}</span>
              <span className="h-3 min-w-0 flex-1 overflow-hidden rounded-[var(--radius-md)] bg-background">
                <span
                  className={cn("block h-full rounded-[var(--radius-md)]", grp.top ? "bg-primary" : "bg-muted-foreground/35")}
                  style={{ width: `${Math.round((grp.count / max) * 100)}%` }}
                />
              </span>
              <span className="w-10 shrink-0 text-right font-mono text-xs font-bold">{grp.count} 道</span>
            </div>
            <p className="mt-0.5 pl-0 text-[11px] leading-snug text-muted-foreground sm:pl-[152px]">{grp.note}</p>
          </div>
        ))}
      </div>
      <div className="mt-3 border-t border-border pt-2.5">
        <div className="text-xs font-black">怎么准备</div>
        <ol className="mt-1.5 space-y-1 text-xs leading-relaxed text-muted-foreground">
          {insight.priorities.map((p, i) => (
            <li key={p} className="flex gap-2">
              <span className="font-mono font-bold text-primary">{i + 1}.</span>
              <span>{p}</span>
            </li>
          ))}
        </ol>
      </div>
    </div>
  );
}

/** One real paper under a bar: where it is from, what it asks, and why it is in this genre. */
function TaskItem({ t, tone }: { t: ExamTaskEvidence; tone: "practical" | "argument" }) {
  const text = t.scenario.replace(/\s+/g, " ").trim();
  const practice = tone === "practical" ? `${BASE_PATH}/mock/?source=exam&task=${encodeURIComponent(t.id)}` : null;
  return (
    <li className="rounded-xl border border-border/70 bg-background p-3" data-task={t.id}>
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="chip chip-role">{t.source}</span>
        <span className="text-[11px] text-muted-foreground">{t.wordLimit}</span>
        {t.genreReason ? (
          <span className="ml-auto inline-flex max-w-full items-center gap-1 text-[11px] text-muted-foreground">
            <ScrollText className="size-3 shrink-0" />
            <span className="truncate">归类依据：{t.genreReason}</span>
          </span>
        ) : null}
      </div>
      <p className="mt-1.5 text-sm leading-relaxed">{text || t.title}</p>
      {t.requirements.length ? (
        <p className="mt-1 text-xs leading-relaxed text-muted-foreground">要点：{t.requirements.join(" / ")}</p>
      ) : null}
      {practice ? (
        <Link
          href={practice}
          className="mt-2 inline-flex h-7 items-center gap-1 rounded-[var(--radius-md)] bg-secondary px-2.5 text-xs font-bold text-secondary-foreground transition-colors hover:bg-secondary/70"
        >
          <PenLine className="size-3" /> 用这道题练习
        </Link>
      ) : null}
    </li>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub: string }) {
  return (
    <div className="rounded-2xl bg-muted px-3 py-3">
      <div className="text-xl font-black">{value}</div>
      <div className="mt-0.5 text-xs font-bold text-foreground/80">{label}</div>
      <div className="mt-0.5 text-[11px] leading-snug text-muted-foreground">{sub}</div>
    </div>
  );
}

function Finding({ n, children }: { n: number; children: React.ReactNode }) {
  return (
    <li className="flex gap-3">
      <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-xs font-black text-white">
        {n}
      </span>
      <span className="min-w-0">{children}</span>
    </li>
  );
}
