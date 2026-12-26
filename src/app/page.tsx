"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BarChart3,
  BookOpenCheck,
  ClipboardList,
  PenLine,
  Sparkles,
  Target,
  Timer,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { GenreRail } from "@/components/writing/genre-rail";
import { GenreIcon } from "@/components/writing/genre-icon";
import { DawnArt } from "@/components/writing/dawn-art";
import { Reveal } from "@/components/writing/reveal";
import { fetchMany, PRACTICAL_IDS } from "@/lib/writing";
import { readStorage, STORAGE_KEYS } from "@/lib/storage";
import type { GenreData } from "@/lib/writing";

const SICHUAN_HISTORY = [
  { year: "2026", type: "建议信", topic: "给大一新生的一封信" },
  { year: "2025", type: "演讲稿", topic: "没手机度过一天" },
  { year: "2024", type: "邀请信", topic: "国际交流会活动" },
  { year: "2023", type: "邀请信", topic: "登山活动" },
  { year: "2022", type: "推荐信", topic: "介绍四川景点" },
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
  {
    href: "/ai",
    n: "04",
    title: "AI 实战",
    sub: "改",
    desc: "按考情出一道新题，写完自动按 25 分制逐条打分，再帮你把句子改地道。",
    icon: Sparkles,
    color: "bg-[#efe6ff] text-[#6a3fb5]",
  },
];

/** White sticker tiles floating over the dawn field (decorative — the same genres appear in the rail). */
const HERO_TILES = [
  {
    id: "invitation",
    pos: "left-[2%] top-[8%] w-[82px] sm:w-[96px] lg:top-[9%] lg:w-[120px]",
    icon: "size-[60%]",
    rotate: -8,
    delay: "-0.6s",
  },
  {
    id: "complaint",
    pos: "right-[4%] top-0 w-[62px] sm:w-[74px] lg:right-[2%] lg:top-[2%] lg:w-[86px]",
    icon: "size-[58%]",
    rotate: 8,
    delay: "-3.2s",
  },
  {
    id: "suggestion",
    pos: "right-[22%] bottom-[4%] w-[50px] sm:w-[58px] lg:bottom-auto lg:left-[36%] lg:right-auto lg:top-[18%] lg:w-[68px]",
    icon: "size-[56%]",
    rotate: -6,
    delay: "-1.8s",
  },
  {
    id: "thanks",
    pos: "left-[36%] top-[46%] w-[56px] sm:w-[64px] lg:left-[24%] lg:top-[52%] lg:w-[70px]",
    icon: "size-[56%]",
    rotate: 7,
    delay: "-4.4s",
  },
];

export default function HomePage() {
  const router = useRouter();
  const [genres, setGenres] = useState<GenreData[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState({ memorize: 0, draft: 0, mock: 0, ai: 0 });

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
    const graded = readStorage<{ id: string }[]>(STORAGE_KEYS.aiGraded, []);
    setProgress({
      memorize: Object.values(known).filter(Boolean).length,
      draft: Object.keys(done).length,
      mock: mocks.length,
      ai: graded.length,
    });
  }, []);

  const totalTemplates = genres.reduce((n, g) => n + g.templates.length, 0);

  return (
    <main className="relative z-10 mx-auto w-full max-w-[1180px] px-3 pb-24 pt-6 sm:px-6 sm:pt-10">
      {/* hero: dawn-light field + floating candy icons + exam facts card */}
      <Reveal>
        <section className="dawn-hero px-5 pb-6 pt-6 sm:px-8 sm:pb-8 sm:pt-9 lg:px-10">
          <DawnArt />
          <div className="relative z-10 grid gap-6 lg:grid-cols-[1.04fr_0.96fr] lg:gap-4">
            <div className="flex flex-col justify-center">
              <span className="chip w-fit bg-white/75 text-[#b3414f] backdrop-blur-sm dark:bg-white/10 dark:text-[#ffb3ba]">
                <Sparkles className="size-3.5" /> 四川专升本 · 大学英语
              </span>
              <h1 className="mt-4 text-[30px] font-black leading-[1.22] text-foreground sm:text-[40px] lg:text-[44px] lg:leading-[1.16]">
                作文不知道怎么准备？
                <br />
                <span className="dawn-gradient-text">背 → 套 → 考</span>，循环练。
              </h1>
              <p className="mt-4 max-w-[440px] text-[15px] leading-relaxed text-foreground/75">
                四川近 5 年作文全考应用文。按老师的方法：先记模板和好词好句，再对着真题套写套逻辑，每周 1–2
                次限时模拟。这个站把每一步都做成了可以动手的练习，还接了 23 省 191 道真题和 AI 出题评分。
              </p>
              <div className="mt-6 flex flex-wrap gap-3">
                <Button size="lg" className="rounded-[var(--radius-md)] px-6" onClick={() => router.push("/memorize")}>
                  从背模板开始 <ArrowRight className="size-4" />
                </Button>
                <Button
                  size="lg"
                  variant="outline"
                  className="rounded-[var(--radius-md)] bg-card px-6"
                  onClick={() => router.push("/mock")}
                >
                  直接去实战
                </Button>
              </div>
            </div>

            <div className="relative flex flex-col gap-4 lg:min-h-[404px]">
              <div className="relative h-[186px] sm:h-[220px] lg:h-auto lg:flex-1" aria-hidden="true">
                {HERO_TILES.map((t) => (
                  <span
                    key={t.id}
                    className={`dawn-tile ${t.pos}`}
                    style={{ transform: `rotate(${t.rotate}deg)`, animationDelay: t.delay }}
                  >
                    <GenreIcon id={t.id} className={t.icon} />
                  </span>
                ))}
              </div>

              {/* exam facts card */}
              <div className="dawn-stat p-4 sm:p-5 lg:absolute lg:bottom-0 lg:right-0 lg:w-[272px]">
                <div className="flex items-center justify-between">
                  <h2 className="text-[13px] font-extrabold text-muted-foreground">试卷里作文长什么样</h2>
                  <Target className="size-4 text-primary" />
                </div>
                <div className="mt-3 grid grid-cols-3 gap-1.5 text-center">
                  <div className="rounded-2xl bg-secondary px-2 py-2.5">
                    <div className="text-xl font-black text-secondary-foreground">25</div>
                    <div className="text-[10px] font-semibold text-secondary-foreground/80">分值 / 150</div>
                  </div>
                  <div className="rounded-2xl bg-[#fff1d6] px-2 py-2.5 dark:bg-[#3b3220]">
                    <div className="text-xl font-black text-[#7a5a12] dark:text-[#ffd67a]">30</div>
                    <div className="text-[10px] font-semibold text-[#7a5a12]/80 dark:text-[#ffd67a]/80">建议分钟</div>
                  </div>
                  <div className="rounded-2xl bg-[#e0f5ec] px-2 py-2.5 dark:bg-[#1f3d33]">
                    <div className="text-xl font-black text-[#15755a] dark:text-[#8fe0c2]">100+</div>
                    <div className="text-[10px] font-semibold text-[#15755a]/80 dark:text-[#8fe0c2]/80">词（不少于）</div>
                  </div>
                </div>
                <div className="mt-3 flex items-start gap-2 rounded-2xl bg-muted/80 px-3 py-2 text-[11px] leading-relaxed text-muted-foreground">
                  <Timer className="mt-0.5 size-3.5 shrink-0 text-primary" />
                  <span>
                    考纲要求：用英语写出常见体裁的应用文，语句通顺、<b className="text-foreground">文体规范</b>。
                  </span>
                </div>
              </div>
            </div>
          </div>
        </section>
      </Reveal>

      {error ? (
        <div className="surface mt-8 flex items-center justify-between px-4 py-3 text-sm">
          <span>数据加载失败：{error}</span>
          <Button size="sm" variant="outline" className="rounded-[var(--radius-md)]" onClick={load}>重试</Button>
        </div>
      ) : null}

      {/* 3 steps */}
      <Reveal className="mt-10 sm:mt-12">
      <section>
          <SectionTitle kicker="怎么练" title="四步循环，每一步都能动手" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s) => {
            const Icon = s.icon;
            const count =
              s.href === "/memorize"
                ? progress.memorize
                : s.href === "/draft"
                  ? progress.draft
                  : s.href === "/mock"
                    ? progress.mock
                    : progress.ai;
            return (
              <button
                key={s.href}
                type="button"
                onClick={() => router.push(s.href)}
                className="surface group p-5 text-left transition-all duration-150 ease-out hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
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
      </Reveal>

      {/* genres */}
      <Reveal className="mt-10 sm:mt-12">
        <GenreRail genres={genres} />
        <p className="mt-3 text-xs text-muted-foreground">
          另有 6 种议论文（利弊 / 原因 / 问题解决 / 观点选择 / 图表 / 谚语）可在「背模板」里切换查看。共 {totalTemplates} 个应用文模板。
        </p>
      </Reveal>

      {/* exam patterns */}
      <Reveal className="mt-10 sm:mt-12">
        <button
          type="button"
          onClick={() => router.push("/patterns")}
          className="surface group flex w-full items-center gap-4 p-5 text-left transition-all duration-150 ease-out hover:-translate-y-0.5 hover:shadow-lg active:translate-y-0"
        >
          <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-[#fff1d6] text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]">
            <BarChart3 className="size-5" />
          </span>
          <span className="min-w-0 flex-1">
            <span className="block text-lg font-black">真题考情 · 23 省 191 道</span>
            <span className="mt-0.5 block text-sm leading-relaxed text-muted-foreground">
              各省怎么考、哪些体裁最常考、提纲几条、字数多少——从真题统计出来的共性，AI 出题也按这个来。
            </span>
          </span>
          <ArrowRight className="size-5 shrink-0 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1" />
        </button>
      </Reveal>

      {/* sichuan history */}
      <Reveal className="mt-10 sm:mt-12">
      <section className="grid gap-4 lg:grid-cols-[1fr_1fr]">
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
      </Reveal>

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
