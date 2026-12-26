"use client";

import { useEffect, useState } from "react";
import { BarChart3, Info, MapPin, ScrollText, TrendingUp } from "lucide-react";
import { PageHead } from "@/components/writing/page-head";
import { fetchExamBank, fetchExamStats, type ExamBank, type ExamStats } from "@/lib/writing/exam-bank";
import { cn } from "@/lib/utils";

const GENRE_LABEL: Record<string, string> = {
  letter: "书信（通用）",
  invitation: "邀请信",
  notice: "通知",
  speech: "演讲稿",
  application: "申请信 / 求职信",
  suggestion: "建议信",
  recommendation: "推荐信",
  thanks: "感谢信",
  apology: "道歉信",
  complaint: "投诉信",
  help: "求助信",
  introduction: "介绍信",
  argument: "议论文（泛论）",
  opinion: "观点选择型",
  cause: "原因分析型",
  "pros-cons": "利弊型",
  "problem-solution": "问题解决型",
  proverb: "谚语类",
  "picture-chart": "图片图表类",
  narrative: "记叙类",
};

const PRACTICAL = new Set([
  "letter", "invitation", "notice", "speech", "application",
  "suggestion", "recommendation", "thanks", "apology", "complaint",
  "help", "introduction",
]);

export default function PatternsPage() {
  const [stats, setStats] = useState<ExamStats | null>(null);
  const [bank, setBank] = useState<ExamBank | null>(null);
  const [tab, setTab] = useState<"genre" | "province" | "common">("common");

  useEffect(() => {
    fetchExamStats().then(setStats).catch(() => undefined);
    fetchExamBank().then(setBank).catch(() => undefined);
  }, []);

  if (!stats) {
    return (
      <main className="relative z-10 mx-auto w-full max-w-[1180px] px-3 pb-24 pt-6 sm:px-6 sm:pt-8">
        <PageHead kicker="考情" title="真题考情" desc="正在加载真题统计……" />
      </main>
    );
  }

  const c = stats.conventions;
  const maxCount = Math.max(...Object.values(stats.byGenre).map((g) => g.count));

  return (
    <main className="relative z-10 mx-auto w-full max-w-[1180px] px-3 pb-24 pt-6 sm:px-6 sm:pt-8">
      <PageHead
        kicker="考情"
        title="真题考情与共性"
        desc={`来自 ${stats.provinces} 个省、${stats.totalTasks} 道历年真题写作题（${stats.source}）。所有统计由脚本从原始 docx 提取，不手抄。`}
      />

      <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="考情视角">
        {[
          { id: "common" as const, label: "高频共性" },
          { id: "genre" as const, label: "按体裁" },
          { id: "province" as const, label: "按省份" },
        ].map((t) => (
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

      {tab === "common" ? (
        <div className="mt-4 space-y-4">
          <section className="surface p-5">
            <h2 className="flex items-center gap-2 text-base font-black">
              <TrendingUp className="size-4 text-primary" /> 一眼看清的共性
            </h2>
            <div className="mt-4 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4">
              <Stat label="真题写作题总数" value={String(stats.totalTasks)} sub={`${stats.provinces} 个省`} />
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
                全国 191 道真题里应用文占 {Math.round(c.应用文占比 * 100)}%，但分省差异极大：广东 100%、四川 100%、安徽 86% 全是应用文，
                而河南、陕西、山东等省议论文占比更高。四川卷 22-26 年连续 5 年全是应用文，
                所以模板必须按<b>应用文体裁</b>准备，不是按议论文。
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

      {tab === "genre" ? (
        <div className="mt-4 space-y-4">
          <section className="surface p-5">
            <h2 className="flex items-center gap-2 text-base font-black">
              <BarChart3 className="size-4 text-primary" /> 各体裁出现频次
            </h2>
            <ul className="mt-4 space-y-2">
              {Object.entries(stats.byGenre).map(([id, g]) => (
                <li key={id} className="flex items-center gap-3">
                  <span className="w-[104px] shrink-0 text-sm font-bold">{GENRE_LABEL[id] ?? id}</span>
                  <span className="h-5 flex-1 overflow-hidden rounded-[var(--radius-md)] bg-muted">
                    <span
                      className={cn(
                        "block h-full rounded-full",
                        PRACTICAL.has(id) ? "bg-primary" : "bg-[#6cb6ff]",
                      )}
                      style={{ width: `${Math.round((g.count / maxCount) * 100)}%` }}
                    />
                  </span>
                  <span className="w-10 shrink-0 text-right font-mono text-xs font-bold">{g.count}</span>
                  <span className="hidden w-24 shrink-0 text-right text-xs text-muted-foreground sm:block">
                    {g.provinces} 省 · {g.latestYear}
                  </span>
                </li>
              ))}
            </ul>
            <div className="mt-4 flex flex-wrap gap-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5">
                <span className="size-3 rounded-full bg-primary" /> 应用文
              </span>
              <span className="flex items-center gap-1.5">
                <span className="size-3 rounded-full bg-[#6cb6ff]" /> 议论文
              </span>
            </div>
          </section>

          {bank ? (
            <section className="surface p-5">
              <h2 className="text-base font-black">按体裁看真题题面</h2>
              <p className="mt-1 text-xs text-muted-foreground">
                同一体裁下各省的题面差异，就是你要练的「变式」。
              </p>
              <div className="mt-4 space-y-4">
                {Object.entries(stats.byGenre)
                  .filter(([id]) => PRACTICAL.has(id))
                  .map(([id, g]) => {
                    const items = bank.prompts.filter((p) => p.genre === id).slice(0, 6);
                    return (
                      <details key={id} className="rounded-2xl border border-border">
                        <summary className="cursor-pointer px-4 py-3 text-sm font-black">
                          {GENRE_LABEL[id] ?? id} · {g.count} 题 · {g.provinces} 省
                        </summary>
                        <ul className="space-y-2 px-4 pb-4">
                          {items.map((p) => (
                            <li key={p.id} className="rounded-xl bg-muted/60 p-3 text-sm">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="chip chip-role">{p.source}</span>
                                <span className="font-bold">{p.title}</span>
                              </div>
                              <p className="mt-1.5 leading-relaxed text-muted-foreground">
                                {p.scenario.replace(/\n/g, " ").slice(0, 150)}
                              </p>
                              {p.requirements.length ? (
                                <div className="mt-1.5 text-xs text-muted-foreground">
                                  提纲：{p.requirements.join(" / ")}
                                </div>
                              ) : null}
                            </li>
                          ))}
                        </ul>
                      </details>
                    );
                  })}
              </div>
            </section>
          ) : null}
        </div>
      ) : null}

      {tab === "province" ? (
        <div className="surface mt-4 p-5">
          <h2 className="flex items-center gap-2 text-base font-black">
            <MapPin className="size-4 text-primary" /> 各省考法
          </h2>
          <p className="mt-1 text-xs text-muted-foreground">
            应用文占比越高的省，越该背应用文模板；占比越低的省，议论文也要准备。
          </p>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[520px] text-sm">
              <thead>
                <tr className="border-b border-border text-left text-xs font-extrabold text-muted-foreground">
                  <th className="pb-2 pr-3">省份</th>
                  <th className="pb-2 pr-3">年份</th>
                  <th className="pb-2 pr-3">应用文</th>
                  <th className="pb-2">高频体裁</th>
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
                        {s.practical}/{s.total}
                      </span>
                    </td>
                    <td className="py-2.5 text-xs text-muted-foreground">
                      {s.genres
                        .slice(0, 3)
                        .map(([g, n]) => `${GENRE_LABEL[g] ?? g} ${n}`)
                        .join(" · ")}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </main>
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
