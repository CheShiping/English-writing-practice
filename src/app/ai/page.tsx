"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  BookMarked,
  ChevronRight,
  FileText,
  Loader2,
  RotateCcw,
  Sparkles,
  Wand2,
} from "lucide-react";
import { PageHead } from "@/components/writing/page-head";
import { AiSettings } from "@/components/writing/ai-settings";
import { AiPolishPanel } from "@/components/writing/ai-polish-panel";
import { Button } from "@/components/ui/button";
import { fetchExamBank, fetchExamStats, type ExamBank, type ExamStats } from "@/lib/writing/exam-bank";
import { getJson, postJson } from "@/lib/ai/api";
import { STORAGE_KEYS, readStorage, writeStorage } from "@/lib/storage";
import { countWords } from "@/lib/writing";
import type { GeneratedTask, GradeResult } from "@/lib/ai/service";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Stage = "pick" | "write" | "graded";

interface Health {
  configured: boolean;
  hasServerKey: boolean;
  overridden: boolean;
}

interface GradedRecord {
  id: string;
  ts: number;
  taskId: string;
  title: string;
  genreLabel: string;
  source: string;
  words: number;
  text: string;
  result: GradeResult;
}

export default function AiPage() {
  const [bank, setBank] = useState<ExamBank | null>(null);
  const [stats, setStats] = useState<ExamStats | null>(null);
  const [health, setHealth] = useState<Health | null>(null);
  const [genre, setGenre] = useState<string>("invitation");
  const [task, setTask] = useState<GeneratedTask | null>(null);
  const [stage, setStage] = useState<Stage>("pick");
  const [text, setText] = useState("");
  const [busy, setBusy] = useState<"gen" | "grade" | null>(null);
  const [records, setRecords] = useState<GradedRecord[]>([]);
  const [lastResult, setLastResult] = useState<GradeResult | null>(null);

  useEffect(() => {
    Promise.all([fetchExamBank(), fetchExamStats()])
      .then(([b, s]) => {
        setBank(b);
        setStats(s);
      })
      .catch(() => toast.error("真题数据加载失败"));
    getJson<Health>("/api/ai/health").then(setHealth).catch(() => setHealth(null));
    const saved = readStorage<GradedRecord[]>(STORAGE_KEYS.aiGraded, []);
    setRecords(saved);
  }, []);

  const provider = useMemo(() => {
    const p = readStorage<{ baseUrl?: string; model?: string; apiKey?: string }>(
      STORAGE_KEYS.aiProvider,
      {},
    );
    return p.baseUrl || p.model || p.apiKey ? p : undefined;
  }, []);

  const genres = useMemo(() => {
    if (!stats) return [];
    return Object.entries(stats.byGenre)
      .filter(([, s]) => s.kind === "practical" || s.count >= 4)
      .map(([id, s]) => ({ id, label: id, ...s }))
      .sort((a, b) => b.count - a.count);
  }, [stats]);

  const labelOf = useCallback(
    (id: string) => {
      const map: Record<string, string> = {
        invitation: "邀请信",
        letter: "书信",
        notice: "通知",
        speech: "演讲稿",
        application: "申请信",
        suggestion: "建议信",
        recommendation: "推荐信",
        thanks: "感谢信",
        apology: "道歉信",
        complaint: "投诉信",
        help: "求助信",
        introduction: "介绍信",
        argument: "议论文",
        opinion: "观点选择",
        cause: "原因分析",
        "pros-cons": "利弊型",
        "problem-solution": "问题解决",
        proverb: "谚语类",
        "picture-chart": "图表类",
        narrative: "记叙类",
      };
      return map[id] ?? id;
    },
    [],
  );

  const generate = async () => {
    setBusy("gen");
    try {
      const t = await postJson<GeneratedTask>("/api/ai/generate", {
        genre,
        genreLabel: labelOf(genre),
        province: "四川",
        difficulty: 2,
        provider,
      });
      setTask(t);
      setText(t.givenOpening ? `${t.givenOpening}\n\n` : "");
      setStage("write");
      toast.success("出了一道新题");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "出题失败");
    } finally {
      setBusy(null);
    }
  };

  const grade = async () => {
    if (!task) return;
    setBusy("grade");
    try {
      const result = await postJson<GradeResult>("/api/ai/grade", {
        title: task.title,
        scenario: task.scenario,
        keyPoints: task.keyPoints,
        givenOpening: task.givenOpening,
        wordLimit: task.wordLimit,
        referenceAnswer: task.referenceAnswer,
        userAnswer: text,
        provider,
      });
      const rec: GradedRecord = {
        id: `${Date.now()}`,
        ts: Date.now(),
        taskId: task.id,
        title: task.title,
        genreLabel: task.genreLabel,
        source: "AI 生成题",
        words: countWords(text),
        text,
        result,
      };
      const next = [rec, ...records].slice(0, 30);
      setRecords(next);
      writeStorage(STORAGE_KEYS.aiGraded, next);
      setLastResult(result);
      setStage("graded");
      toast.success(`评分完成：${result.score} / 25`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "评分失败");
    } finally {
      setBusy(null);
    }
  };

  const stat = stats?.byGenre[genre];

  return (
    <main className="relative z-10 mx-auto w-full max-w-[1180px] px-3 pb-24 pt-6 sm:px-6 sm:pt-8">
      <PageHead
        kicker="AI 实战"
        title="AI 出题 · 自动评分"
        desc="按各省真题考情出一道新题，你写完交卷，AI 按四川阅卷口径逐条打分（满分 25 分）。"
      />

      <div className="mt-4 space-y-4">
        <AiSettings />

        {stage === "pick" ? (
          <>
            <section className="surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-black">选体裁，出一道新题</h2>
                {stat ? (
                  <span className="chip chip-role">
                    {stat.provinces} 省考过 · {stat.count} 次 · 最近 {stat.latestYear}
                  </span>
                ) : null}
              </div>

              <div className="-mx-1 mt-3 flex max-w-full gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
                {genres.map((g) => (
                  <button
                    key={g.id}
                    type="button"
                    onClick={() => setGenre(g.id)}
                    aria-pressed={genre === g.id}
                    className={cn(
                      "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] border px-3.5 text-sm font-bold whitespace-nowrap transition-colors duration-150",
                      genre === g.id
                        ? "border-primary bg-primary text-white"
                        : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground",
                    )}
                  >
                    {labelOf(g.id)}
                    <span
                      className={cn(
                        "rounded-[var(--radius-md)] px-1.5 text-[10px]",
                        genre === g.id ? "bg-white/25" : "bg-primary/15 text-primary",
                      )}
                    >
                      {g.count}
                    </span>
                  </button>
                ))}
              </div>

              <div className="mt-4 flex flex-wrap items-center gap-3">
                <Button onClick={generate} disabled={busy === "gen"} className="h-11 rounded-[var(--radius-md)] px-6">
                  {busy === "gen" ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Sparkles className="size-4" />
                  )}
                  出题
                </Button>
                {health && !health.configured ? (
                  <span className="text-xs text-muted-foreground">
                    先在上方配置模型服务，或让部署方配置好再试。
                  </span>
                ) : null}
                <span className="text-xs text-muted-foreground">
                  题目锚定同体裁真题：提纲条数、字数、是否给开头都按考情来。
                </span>
              </div>
            </section>

            {records.length ? (
              <section className="surface p-5">
                <h2 className="text-base font-black">最近的 AI 实战</h2>
                <ul className="mt-3 divide-y divide-border">
                  {records.slice(0, 8).map((r) => (
                    <li key={r.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                      <span className="font-mono text-xs text-muted-foreground">
                        {new Date(r.ts).toLocaleDateString("zh-CN")}
                      </span>
                      <span className="font-bold">{r.title}</span>
                      <span className="text-muted-foreground">{r.words} 词</span>
                      <span
                        className={cn(
                          "chip",
                          r.result.score >= 18
                            ? "bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]"
                            : r.result.score >= 13
                              ? "bg-[#fff1d6] text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]"
                              : "bg-[#ffe9e3] text-[#b3414f] dark:bg-[#4a2a30] dark:text-[#ffb3ba]",
                        )}
                      >
                        {r.result.score} / 25
                      </span>
                    </li>
                  ))}
                </ul>
              </section>
            ) : null}
          </>
        ) : null}

        {stage === "write" && task ? (
          <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
            <aside className="surface h-fit p-5 lg:sticky lg:top-20">
              <div className="flex flex-wrap items-center gap-2">
                <span className="chip bg-primary text-white">{task.genreLabel}</span>
                <span className="chip chip-role">AI 生成</span>
              </div>
              <h2 className="mt-3 text-lg font-black leading-snug">{task.title}</h2>
              <p className="mt-2 text-sm leading-relaxed">{task.scenario}</p>

              <div className="mt-3 rounded-2xl bg-muted p-3">
                <div className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">
                  必须写到
                </div>
                <ul className="mt-1.5 space-y-1 text-sm">
                  {task.requirements.map((r, i) => (
                    <li key={r} className="flex gap-2">
                      <span className="font-bold text-primary">{i + 1}.</span>
                      {r}
                    </li>
                  ))}
                </ul>
                {task.hints.length ? (
                  <div className="mt-2 text-xs text-muted-foreground">
                    参考词汇：{task.hints.join(" · ")}
                  </div>
                ) : null}
                <div className="mt-2 text-xs text-muted-foreground">词数：{task.wordLimit}</div>
              </div>

              {task.whyThisTopic ? (
                <div className="mt-3 rounded-2xl bg-secondary/60 px-3 py-2.5 text-xs leading-relaxed text-secondary-foreground">
                  <b>为什么考这个：</b>
                  {task.whyThisTopic}
                </div>
              ) : null}

              <button
                type="button"
                onClick={() => {
                  setStage("pick");
                  setTask(null);
                  setText("");
                }}
                className="mt-3 inline-flex items-center gap-1 text-xs font-bold text-muted-foreground hover:text-foreground"
              >
                <RotateCcw className="size-3.5" /> 换一题
              </button>
            </aside>

            <div className="surface p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3 text-sm">
                  <span>
                    <b className={cn(countWords(text) >= 100 ? "text-[#15755a] dark:text-[#8fe0c2]" : "text-foreground")}>
                      {countWords(text)}
                    </b>{" "}
                    词
                  </span>
                  <span className="text-muted-foreground">{task.wordLimit}</span>
                </div>
                {task.givenOpening ? (
                  <span className="text-xs text-muted-foreground">
                    题目已给开头：{task.givenOpening.slice(0, 40)}
                  </span>
                ) : null}
              </div>

              <textarea
                value={text}
                onChange={(e) => setText(e.target.value)}
                spellCheck={false}
                placeholder={task.givenOpening ? `${task.givenOpening}\n\n在这里接着写……` : "在这里开始写……"}
                className="thin-scroll mt-3 h-[56vh] w-full resize-none rounded-2xl border border-input bg-background p-3.5 font-mono text-[16px] leading-[1.9] text-foreground outline-none transition-colors focus:border-primary sm:h-[500px] sm:p-4 sm:text-[15px]"
              />

              <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                <Button
                  variant="outline"
                  onClick={() => {
                    setStage("pick");
                    setTask(null);
                    setText("");
                  }}
                  className="h-11 rounded-[var(--radius-md)] bg-card px-5 sm:h-10"
                >
                  放弃
                </Button>
                <Button onClick={grade} disabled={busy === "grade"} className="h-11 w-full rounded-[var(--radius-md)] px-6 sm:h-10 sm:w-auto">
                  {busy === "grade" ? <Loader2 className="size-4 animate-spin" /> : <FileText className="size-4" />}
                  交卷评分
                </Button>
              </div>
            </div>
          </div>
        ) : null}

        {stage === "graded" && task && lastResult ? (
          <GradePanel
            task={task}
            text={text}
            result={lastResult}
            onAgain={generate}
            onBack={() => setStage("pick")}
            busy={busy === "gen"}
          />
        ) : null}
      </div>
    </main>
  );
}

function GradePanel({
  task,
  text,
  result,
  onAgain,
  onBack,
  busy,
}: {
  task: GeneratedTask;
  text: string;
  result: GradeResult;
  onAgain: () => void;
  onBack: () => void;
  busy: boolean;
}) {
  const pass = result.score >= 15;

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.1fr]">
      <div className="surface p-5">
        <div className="flex items-baseline gap-3">
          <span
            className={cn(
              "text-5xl font-black",
              pass ? "text-[#15755a] dark:text-[#8fe0c2]" : "text-[#b3414f] dark:text-[#ffb3ba]",
            )}
          >
            {result.score}
          </span>
          <span className="text-sm text-muted-foreground">/ 25 分</span>
        </div>
        <p className="mt-2 text-sm leading-relaxed">{result.verdict}</p>

        <div className="mt-4 space-y-2">
          {result.points.map((p, i) => (
            <div
              key={i}
              className={cn(
                "rounded-2xl border px-3 py-2.5 text-sm",
                p.status === "hit"
                  ? "border-[#4fc3a1] bg-[#e0f5ec] text-[#15755a] dark:border-[#2f6b58] dark:bg-[#1f3d33] dark:text-[#8fe0c2]"
                  : p.status === "partial"
                    ? "border-[#ffc94d] bg-[#fff1d6] text-[#7a5a12] dark:border-[#6b5a25] dark:bg-[#3b3220] dark:text-[#ffd67a]"
                    : "border-[#e5484d] bg-[#ffe9e3] text-[#b3414f] dark:border-[#7a3a40] dark:bg-[#4a2a30] dark:text-[#ffb3ba]",
              )}
            >
              <div className="flex items-start gap-2">
                <span className="font-mono text-xs font-bold">{i + 1}.</span>
                <span className="font-bold">{p.point}</span>
                <span className="ml-auto shrink-0 text-xs font-bold">
                  {p.status === "hit" ? "命中" : p.status === "partial" ? "部分" : "漏写"}
                </span>
              </div>
              {p.comment ? <div className="mt-1 pl-6 text-xs opacity-90">{p.comment}</div> : null}
            </div>
          ))}
        </div>

        {result.suggest ? (
          <div className="mt-4 rounded-2xl bg-secondary/60 px-4 py-3 text-sm text-secondary-foreground">
            <b>下次怎么写更稳：</b>
            {result.suggest}
          </div>
        ) : null}

        <div className="mt-4 flex flex-wrap gap-2">
          <Button onClick={onAgain} disabled={busy} className="rounded-[var(--radius-md)] px-5">
            {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
            再来一题
          </Button>
          <Button variant="outline" onClick={onBack} className="rounded-[var(--radius-md)] bg-card px-5">
            返回
          </Button>
        </div>
      </div>

      <div className="space-y-4">
        <div className="surface p-5">
          <h3 className="flex items-center gap-2 text-sm font-black">
            <BookMarked className="size-4 text-primary" /> 你的作文
          </h3>
          <pre className="thin-scroll mt-3 max-h-[300px] overflow-auto whitespace-pre-wrap rounded-2xl bg-muted p-4 font-mono text-[13px] leading-relaxed">
            {text || "（本次没有写下内容）"}
          </pre>
        </div>

        {task.referenceAnswer ? (
          <details className="surface p-5">
            <summary className="cursor-pointer text-sm font-black">对照参考范文</summary>
            <div className="mt-3 space-y-2">
              {task.referenceAnswer.split(/\n\s*\n/).map((p, i) => (
                <p key={i} className="en-text text-sm">
                  {p}
                </p>
              ))}
            </div>
          </details>
        ) : null}
      </div>
    </div>
  );
}
