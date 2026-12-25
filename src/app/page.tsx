"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, BookOpenCheck, ClipboardList, PenLine, Sparkles, Target, Timer } from "lucide-react";
import { Button } from "@/components/ui/button";
import { fetchMany, PRACTICAL_IDS } from "@/lib/writing";
import { readStorage, STORAGE_KEYS } from "@/lib/storage";
import type { GenreData } from "@/lib/writing";

const SICHUAN_HISTORY = [
  { year: "2026", type: "书信", topic: "给大一新生的一封信" },
  { year: "2025", type: "演讲稿", topic: "没手机度过一天" },
  { year: "2024", type: "邀请信", topic: "国际交流会活动" },
  { year: "2023", type: "邀请信", topic: "登山活动" },
  { year: "2022", type: "介绍信", topic: "介绍四川景点" },
];

const STEPS = [
  {
    href: "/memorize",
    n: "01",
    title: "背模板",
    sub: "记",
    desc: "段落拆解看结构，挖空填词记句型，闪卡过话题词。每种文体 10 分钟过一遍。",
    icon: BookOpenCheck,
    color: "bg-[#ffe9e3] text-[#b3414f]",
  },
  {
    href: "/draft",
    n: "02",
    title: "套写",
    sub: "练",
    desc: "拿到真题，对着模板骨架点选填空，实时拼出全文，再逐句对照范文。",
    icon: PenLine,
    color: "bg-[#e0f5ec] text-[#15755a]",
  },
  {
    href: "/mock",
    n: "03",
    title: "模拟实战",
    sub: "考",
    desc: "30 分钟倒计时，空白页写整篇。交卷后按合格线/高分线自评，记录每周 1–2 次。",
    icon: ClipboardList,
    color: "bg-[#e3f0ff] text-[#1f5ea8]",
  },
];

export default function HomePage() {
  const router = useRouter();
  const [genres, setGenres] = useState<GenreData[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState({ memorize: 0, draft: 0, mock: 0 });

  const load = () => {
    fetchMany(PRACTICAL_IDS)
      .then(setGenres)
      .catch((e: unknown) => setError(e instanceof Error ? e.message : "加载失败"));
  };

  useEffect(load, []);

  useEffect(() => {
    const known = readStorage<Record<string, boolean>>(STORAGE_KEYS.flashKnown, {});
    const done = readStorage<Record<string, number>>(STORAGE_KEYS.draftDone, {});
    const mocks = readStorage<{ id: string }[]>(STORAGE_KEYS.mockRecords, []);
    setProgress({
      memorize: Object.values(known).filter(Boolean).length,
      draft: Object.keys(done).length,
      mock: mocks.length,
    });
  }, []);

  const totalTemplates = genres.reduce((n, g) => n + g.templates.length, 0);

  return (
    <main className="relative z-10 mx-auto w-full max-w-[1180px] px-3 pb-24 pt-8 sm:px-6 sm:pt-14">
      {/* hero */}
      <section className="grid items-center gap-8 lg:grid-cols-[1.2fr_1fr]">
        <div>
          <span className="chip bg-secondary text-secondary-foreground">
            <Sparkles className="size-3.5" /> 四川专升本 · 大学英语
          </span>
          <h1 className="mt-4 text-[30px] font-black leading-[1.25] text-foreground sm:text-[44px] sm:leading-[1.2]">
            作文不知道怎么准备？
            <br />
            <span className="text-primary">背 → 套 → 考</span>，循环练。
          </h1>
          <p className="mt-4 max-w-[520px] text-[15px] leading-relaxed text-muted-foreground">
            四川近 5 年作文全考应用文。按老师的方法：先记模板和好词好句，再对着真题套写套逻辑，每周 1–2
            次限时模拟。这个站把三步都做成了可以动手的练习。
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <Button size="lg" className="rounded-full px-6" onClick={() => router.push("/memorize")}>
              从背模板开始 <ArrowRight className="size-4" />
            </Button>
            <Button
              size="lg"
              variant="outline"
              className="rounded-full bg-card px-6"
              onClick={() => router.push("/draft")}
            >
              直接去套写
            </Button>
          </div>
        </div>

        {/* exam facts card */}
        <div className="surface p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-extrabold text-muted-foreground">试卷里作文长什么样</h2>
            <Target className="size-4 text-primary" />
          </div>
          <div className="mt-4 grid grid-cols-3 gap-1.5 text-center sm:gap-2">
            <div className="rounded-2xl bg-secondary px-2 py-3">
              <div className="text-2xl font-black text-secondary-foreground">25</div>
              <div className="text-xs font-semibold text-secondary-foreground/80">分值 / 150</div>
            </div>
            <div className="rounded-2xl bg-[#fff1d6] px-2 py-3 dark:bg-[#3b3220]">
              <div className="text-2xl font-black text-[#7a5a12] dark:text-[#ffd67a]">30</div>
              <div className="text-xs font-semibold text-[#7a5a12]/80 dark:text-[#ffd67a]/80">建议分钟</div>
            </div>
            <div className="rounded-2xl bg-[#e0f5ec] px-2 py-3 dark:bg-[#1f3d33]">
              <div className="text-2xl font-black text-[#15755a] dark:text-[#8fe0c2]">100+</div>
              <div className="text-xs font-semibold text-[#15755a]/80 dark:text-[#8fe0c2]/80">词（不少于）</div>
            </div>
          </div>
          <div className="mt-4 flex items-start gap-2 rounded-2xl bg-muted px-3 py-2.5 text-xs leading-relaxed text-muted-foreground">
            <Timer className="mt-0.5 size-4 shrink-0 text-primary" />
            <span>考纲要求：用英语写出常见体裁的应用文，做到语句通顺、<b className="text-foreground">文体规范</b>。</span>
          </div>
        </div>
      </section>

      {error ? (
        <div className="surface mt-8 flex items-center justify-between px-4 py-3 text-sm">
          <span>数据加载失败：{error}</span>
          <Button size="sm" variant="outline" className="rounded-full" onClick={load}>重试</Button>
        </div>
      ) : null}

      {/* 3 steps */}
      <section className="mt-10 sm:mt-12">
        <SectionTitle kicker="怎么练" title="三步循环，每一步都能动手" />
        <div className="grid gap-4 md:grid-cols-3">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const count =
              s.href === "/memorize" ? progress.memorize : s.href === "/draft" ? progress.draft : progress.mock;
            return (
              <button
                key={s.href}
                type="button"
                onClick={() => router.push(s.href)}
                className="surface group p-5 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
              >
                <div className="flex items-center justify-between">
                  <span className={cnBox(s.color)}>
                    <Icon className="size-5" />
                  </span>
                  <span className="text-xs font-bold text-muted-foreground">第 {s.n} 步 · {s.sub}</span>
                </div>
                <h3 className="mt-4 text-xl font-black">{s.title}</h3>
                <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{s.desc}</p>
                <div className="mt-4 flex items-center justify-between text-xs font-bold text-muted-foreground">
                  <span>已练 {count} 次</span>
                  <ArrowRight className="size-4 transition-transform duration-200 group-hover:translate-x-1" />
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* genres */}
      <section className="mt-10 sm:mt-12">
        <SectionTitle kicker="练什么" title="10 种应用文，按四川考频排序" />
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {genres.map((g) => (
            <button
              key={g.meta.id}
              type="button"
              onClick={() => router.push(`/memorize?genre=${g.meta.id}`)}
              className="surface-flat p-4 text-left transition-all duration-200 hover:border-primary/50 hover:bg-secondary/40"
            >
              <div className="flex items-center justify-between">
                <span className="text-2xl">{g.meta.emoji}</span>
                {g.meta.priority >= 9 ? (
                  <span className="chip bg-primary/15 text-primary">高频</span>
                ) : null}
              </div>
              <div className="mt-2 text-[15px] font-extrabold">{g.meta.name}</div>
              <div className="mt-0.5 text-xs text-muted-foreground">{g.templates.length} 个模板 · {g.prompts.length} 道题</div>
            </button>
          ))}
        </div>
        <p className="mt-3 text-xs text-muted-foreground">
          另有 6 种议论文（利弊 / 原因 / 问题解决 / 观点选择 / 图表 / 谚语）可在「背模板」里切换查看。共 {totalTemplates} 个应用文模板。
        </p>
      </section>

      {/* sichuan history */}
      <section className="mt-10 grid gap-4 lg:grid-cols-[1fr_1fr] sm:mt-12">
        <div className="surface p-5">
          <h3 className="text-base font-black">四川历年作文真题</h3>
          <ol className="mt-3 space-y-2">
            {SICHUAN_HISTORY.map((h) => (
              <li key={h.year} className="flex items-center gap-3 text-sm">
                <span className="w-11 shrink-0 font-mono text-xs font-bold text-muted-foreground">{h.year}</span>
                <span className="chip chip-role">{h.type}</span>
                <span className="truncate text-foreground">{h.topic}</span>
              </li>
            ))}
          </ol>
        </div>
        <div className="surface p-5">
          <h3 className="text-base font-black">合格线 → 高分线</h3>
          <p className="mt-2 text-xs text-muted-foreground">来自老师讲义。写完一篇对照检查：</p>
          <div className="mt-3 grid grid-cols-2 gap-3">
            <ul className="space-y-1.5 rounded-2xl bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
              {["分段（三段）", "要点写全", "分点叙述", "语法小错但不影响理解", "书写 / 词汇没大问题", "字数要够"].map((t) => (
                <li key={t} className="flex gap-1.5"><span className="text-[#15755a]">✓</span>{t}</li>
              ))}
            </ul>
            <ul className="space-y-1.5 rounded-2xl bg-secondary/60 p-3 text-xs leading-relaxed text-secondary-foreground">
              {["用词准确漂亮", "语法基本无错", "有长难句 / 好词好句", "结构有层次且合逻辑"].map((t) => (
                <li key={t} className="flex gap-1.5"><span>★</span>{t}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <footer className="mt-14 border-t border-border pt-5 text-xs text-muted-foreground">
        模板、范文与话题词均整理自课程讲义（docx）；考情与分值来自四川专升本英语试卷结构及 2024 年考纲。练习记录仅保存在本机浏览器。
      </footer>
    </main>
  );
}

function SectionTitle({ kicker, title }: { kicker: string; title: string }) {
  return (
    <div className="mb-4">
      <div className="text-xs font-extrabold uppercase tracking-wider text-primary">{kicker}</div>
      <h2 className="mt-0.5 text-2xl font-black sm:text-[28px]">{title}</h2>
    </div>
  );
}

function cnBox(color: string) {
  return `inline-flex size-11 items-center justify-center rounded-2xl ${color}`;
}
