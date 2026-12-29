"use client";

import { Suspense, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertTriangle, Check, Clock, FilePen, History, Library, Loader2, RotateCcw, Send, Sparkles, X } from "lucide-react";
import { GenreSwitcher } from "@/components/writing/genre-switcher";
import { GenreIconBadge } from "@/components/writing/genre-icon";
import { Loading, PageHead } from "@/components/writing/page-head";
import { AiPolishPanel } from "@/components/writing/ai-polish-panel";
import { AiGradePanel } from "@/components/writing/ai-grade-panel";
import { SentenceOptimizer } from "@/components/writing/sentence-optimizer";
import { postJson } from "@/lib/ai/api";
import type { GradeResult } from "@/lib/ai/types";
import { Button } from "@/components/ui/button";
import { BASE_PATH, fetchMany, GENRE_ORDER, countWords, dataUrl, splitParagraphs } from "@/lib/writing";
import {
  EXAM_GENRE_LABEL,
  HIGH_FREQ_GENRES,
  PRACTICAL_GENRES,
  fetchExamBank,
  type ExamPrompt,
} from "@/lib/writing/exam-bank";
import { STORAGE_KEYS, readStorage, usePersistentState } from "@/lib/storage";
import type { GenreData, GenreId, PracticePrompt } from "@/lib/writing";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const LIMIT_SECONDS = 30 * 60;

/** Teacher's checklist: pass line first, then high-score line. */
const CHECKLIST_PASS = [
    "分段清楚（三段体）",
    "题目给的要点全部写到了",
    "分点叙述（First / Second / Last）",
    "语法有小错但不影响理解",
    "书写和词汇没有太大问题",
    "字数够（不少于 100 词）",
];

const CHECKLIST_HIGH = [
    "用词准确、漂亮",
    "语法基本没有错误",
    "用了长难句或好词好句",
    "结构有层次而且合逻辑",
];

export interface MockRecord {
    id: string;
    ts: number;
    promptId: string;
    genreId: string;
    title: string;
    source: string;
    words: number;
    seconds: number;
    paragraphs: number;
  pass: boolean[];
  high: boolean[];
  text: string;
  /** For real-exam papers: the paper's own model answer, shown after 交卷 */
  essayParagraphs?: string[];
  /** Optional handout template binding + analysis for audited model answers */
  templateLabel?: string;
  analysis?: string;
  /** 25-point AI grading under the Sichuan rubric */
  aiGrade?: GradeResult;
}

/** A real-exam task, reshaped into the same shape the writer consumes. */
function examToPrompt(p: ExamPrompt): PracticePrompt {
    return {
        id: p.id,
        source: p.source,
        isSichuanReal: p.isSichuanReal,
        title: p.title,
        scenario: p.scenario,
        requirements: p.requirements.length ? p.requirements : ["按题面要求写全内容"],
        hints: p.hints,
        wordLimit: p.wordLimit,
        givenOpening: p.givenOpening || undefined,
        genreId: p.genre,
        essayParagraphs: p.essayParagraphs,
        templateLabel: p.templateLabel,
        analysis: p.analysis,
    };
}

/** A small toggle used by the 真题 type / province filters. */
function FilterChip({ active, onClick, highFreq, children }: { active: boolean; onClick: () => void; highFreq?: boolean; children: React.ReactNode }) {
    return (
        <button
            type="button"
            onClick={onClick}
            aria-pressed={active}
            data-highfreq={highFreq ? "true" : undefined}
            className={cn(
                "inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] px-3 text-xs font-bold transition-colors",
                active ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:text-foreground",
            )}
        >
            {children}
            {highFreq ? (
                <span className={cn("rounded-[var(--radius-md)] px-1.5 py-0.5 text-[10px]", active ? "bg-white/25" : "bg-primary/15 text-primary")}>
                    高频
                </span>
            ) : null}
        </button>
    );
}

type Stage = "pick" | "write" | "review";
type Source = "handout" | "exam";

export default function MockPage() {
  // useSearchParams() opts the page into client-side rendering; a static export
  // needs the boundary so prerendering does not bail out.
  return (
    <Suspense fallback={null}>
      <MockPageBody />
    </Suspense>
  );
}

function MockPageBody() {
    const router = useRouter();
    const params = useSearchParams();
    const [genres, setGenres] = useState<GenreData[] | null>(null);
    const [genreId, setGenreId] = useState<GenreId>("invitation");
    const [stage, setStage] = useState<Stage>("pick");
    const [prompt, setPrompt] = useState<PracticePrompt | null>(null);
    const [records, setRecords] = usePersistentState<MockRecord[]>(STORAGE_KEYS.mockRecords, []);
    const [reviewing, setReviewing] = useState<string | null>(null);
    const [source, setSource] = useState<Source>("handout");
    const [examTasks, setExamTasks] = useState<ExamPrompt[] | null>(null);
    // The exam list filters by its own 10-genre order (介绍信 folded into 推荐信).
    const [examGenre, setExamGenre] = useState<string>("");
    const [examProvince, setExamProvince] = useState("全部");

    // The 真题考情 page links here as /mock/?source=exam&genre=…&task=… so a
    // bar's "去练习" lands on that genre, and a single paper's link opens it.
    const linkTaskId = params.get("task");
    const consumedLink = useRef(false);
    useEffect(() => {
        if (params.get("source") === "exam") setSource("exam");
        const raw = params.get("genre");
        const g = raw === "introduction" ? "recommendation" : raw;
        if (g && (PRACTICAL_GENRES as readonly string[]).includes(g)) setExamGenre(g);
    }, [params]);
    useEffect(() => {
        if (!linkTaskId || consumedLink.current || !examTasks) return;
        const hit = examTasks.find((p) => p.id === linkTaskId);
        if (!hit) return;
        consumedLink.current = true;
        start(examToPrompt(hit));
        // Drop the query so a refresh does not reopen the same paper.
        router.replace(`${BASE_PATH}/mock/`, { scroll: false });
    }, [linkTaskId, examTasks, router]);

    useEffect(() => {
        fetchMany(GENRE_ORDER).then(setGenres).catch(() => toast.error("加载失败"));
    }, []);

    useEffect(() => {
        if (source !== "exam" || examTasks) return;
        fetchExamBank()
            .then((b) => setExamTasks(b.prompts.filter((p) => p.kind === "practical")))
            .catch(() => toast.error("真题库加载失败"));
    }, [source, examTasks]);

    const genre = genres?.find((g) => g.meta.id === genreId);

    /** Real papers of the selected exam genre (all genres when examGenre is ""). */
    const examPrompts = useMemo(() => {
        if (!examTasks) return [];
        let list = examGenre ? examTasks.filter((p) => p.genre === examGenre) : examTasks;
        if (examProvince !== "全部") list = list.filter((p) => p.province === examProvince);
        return list.sort((a, b) => Number(b.year) - Number(a.year));
    }, [examTasks, examGenre, examProvince]);

    /** Provinces that actually have papers in the current genre, with counts. */
    const examProvinces = useMemo(() => {
        const m = new Map<string, number>();
        for (const p of examTasks ?? []) {
            if (examGenre && p.genre !== examGenre) continue;
            m.set(p.province, (m.get(p.province) ?? 0) + 1);
        }
        return [...m.entries()].sort((a, b) => b[1] - a[1]);
    }, [examTasks, examGenre]);

    const start = (p: PracticePrompt) => {
        setPrompt(p);
        setStage("write");
    };

    const submit = (r: MockRecord) => {
        // Keep the paper's own model answer with the record, so 对照范文 after
        // 交卷 shows the real paper's essay instead of looking up a handout one.
        const essay = prompt?.essayParagraphs;
        const rec = essay?.length
            ? { ...r, essayParagraphs: essay, templateLabel: prompt?.templateLabel, analysis: prompt?.analysis }
            : r;
        setRecords((s) => [rec, ...s].slice(0, 50));
        setReviewing(r.id);
        setStage("review");
        toast.success("已交卷，请逐项自评");
    };

    const weekCount = useMemo(() => {
        const weekAgo = Date.now() - 7 * 86400000;
        return records.filter((r) => r.ts >= weekAgo).length;
    }, [records]);

    const updateRecord = (id: string, patch: Partial<MockRecord>) => {
        setRecords((s) => s.map((r) => (r.id === id ? { ...r, ...patch } : r)));
    };

    return (
        <main className="relative z-10 mx-auto w-full max-w-[1180px] px-3 pb-24 pt-6 sm:px-6 sm:pt-8">
            <PageHead kicker="第 3 步 · 考" title="模拟实战" desc="关掉所有资料，30 分钟写一整篇。写完按老师的合格线 / 高分线逐项自评，每周 1–2 次。" />

            {!genres ? (
                <Loading />
            ) : stage === "pick" ? (
                <>
                    <div className="surface mb-4 flex flex-wrap items-center gap-x-4 gap-y-2 p-4">
                        <div className="flex items-center gap-2 text-sm">
                            <Clock className="size-4 shrink-0 text-primary" />
                            <b>本周已完成 {weekCount} 次</b>
                            <span className="text-muted-foreground">/ 建议 1–2 次</span>
                        </div>
                        {weekCount >= 1 ? <span className="chip bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]">达标</span> : null}
                        <button type="button" onClick={() => { setReviewing(null); setStage("review"); }} className="inline-flex h-10 shrink-0 items-center gap-1 rounded-[var(--radius-md)] bg-muted px-3.5 text-xs font-bold text-muted-foreground hover:text-foreground sm:ml-auto">
                            <History className="size-3.5" /> 历史记录（{records.length}）
                        </button>
                    </div>

                    <GenreSwitcher value={genreId} onChange={setGenreId} />

                    <div className="mt-4 flex flex-wrap gap-2" role="tablist" aria-label="题目来源">
                        {([
                            { id: "handout" as const, label: "讲义题目" },
                            { id: "exam" as const, label: "历年真题" },
                        ]).map((t) => (
                            <button
                                key={t.id}
                                type="button"
                                role="tab"
                                aria-selected={source === t.id}
                                onClick={() => setSource(t.id)}
                                className={cn(
                                    "inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] px-4 text-sm font-bold transition-colors duration-150",
                                    source === t.id ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:text-foreground",
                                )}
                            >
                                {t.id === "exam" ? <Library className="size-3.5" /> : null}
                                {t.label}
                            </button>
                        ))}
                    </div>

                    {source === "exam" ? (
                        <>
                            <section className="surface mt-4 p-4" data-testid="exam-filters">
                                <div className="flex flex-wrap items-center gap-2">
                                    <span className="text-xs font-bold text-muted-foreground">类型</span>
                                    <FilterChip active={examGenre === ""} onClick={() => setExamGenre("")}>
                                        全部 {examTasks?.length ?? ""}
                                    </FilterChip>
                                    {PRACTICAL_GENRES.map((g) => {
                                        const n = examTasks?.filter((p) => p.genre === g).length ?? 0;
                                        return (
                                            <FilterChip
                                                key={g}
                                                active={examGenre === g}
                                                highFreq={HIGH_FREQ_GENRES.includes(g)}
                                                onClick={() => setExamGenre(g)}
                                            >
                                                {EXAM_GENRE_LABEL[g]} {n}
                                            </FilterChip>
                                        );
                                    })}
                                </div>
                                <div className="mt-2.5 flex flex-wrap items-center gap-2 border-t border-border/60 pt-2.5">
                                    <span className="text-xs font-bold text-muted-foreground">省份</span>
                                    <FilterChip active={examProvince === "全部"} onClick={() => setExamProvince("全部")}>
                                        全部
                                    </FilterChip>
                                    {examProvinces.map(([p, n]) => (
                                        <FilterChip key={p} active={examProvince === p} onClick={() => setExamProvince(p)}>
                                            {p} {n}
                                        </FilterChip>
                                    ))}
                                </div>
                            </section>

                            <section className="surface mt-4 p-5" data-testid="exam-list">
                                <h2 className="text-base font-black">
                                    历年真题 · {examGenre ? EXAM_GENRE_LABEL[examGenre] : "应用文"}
                                    {examProvince !== "全部" ? ` · ${examProvince}` : ""}
                                </h2>
                                <p className="mt-1 text-xs text-muted-foreground">
                                    题目与范文都逐字来自各省历年真题，当前 {examPrompts.length} 道。每道题都标了归入这一类的依据。
                                </p>
                                {!examTasks ? (
                                    <Loading />
                                ) : examPrompts.length ? (
                                    <div className="mt-3 grid gap-3 md:grid-cols-2">
                                        {examPrompts.map((p) => (
                                            <button
                                                key={p.id}
                                                type="button"
                                                data-task={p.id}
                                                onClick={() => start(examToPrompt(p))}
                                                className="rounded-2xl border border-border bg-background p-4 text-left transition-colors hover:border-primary/50 hover:bg-secondary/30"
                                            >
                                                <div className="flex flex-wrap items-center gap-2">
                                                    {p.isSichuanReal ? (
                                                        <span className="chip bg-primary text-white">四川真题</span>
                                                    ) : null}
                                                    <span className="chip chip-role">{p.source}</span>
                                                    {!examGenre ? <span className="chip chip-role">{p.genreLabel}</span> : null}
                                                </div>
                                                <div className="mt-2 text-[15px] font-extrabold">{p.title}</div>
                                                <div className="mt-1 line-clamp-2 text-sm text-muted-foreground">
                                                    {p.scenario.replace(/\n/g, " ")}
                                                </div>
                                                {p.genreReason ? (
                                                    <div className="mt-1.5 text-[11px] text-muted-foreground">
                                                        归类依据：{p.genreReason}
                                                    </div>
                                                ) : null}
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <p className="mt-4 rounded-2xl bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
                                        这个筛选下没有真题，换个体裁或省份看看。
                                    </p>
                                )}
                            </section>
                        </>
                    ) : !genre ? null : (
                        <section className="surface mt-4 p-5">
                            <h2 className="flex items-center gap-1.5 text-base font-black"><GenreIconBadge id={genre.meta.id} size="sm" /> <span>{genre.meta.name} · 可选题目</span></h2>
                            <div className="mt-3 grid gap-3 md:grid-cols-2">
                                {genre.prompts.map((p) => (
                                    <button key={p.id} type="button" onClick={() => start(p)} className="rounded-2xl border border-border bg-background p-4 text-left transition-colors hover:border-primary/50 hover:bg-secondary/30">
                                        <div className="flex flex-wrap items-center gap-2">
                                            {p.isSichuanReal ? <span className="chip bg-primary text-white">四川真题</span> : null}
                                            <span className="chip chip-role">{p.source}</span>
                                        </div>
                                        <div className="mt-2 text-[15px] font-extrabold">{p.title}</div>
                                        <div className="mt-1 line-clamp-2 text-sm text-muted-foreground">{p.scenario}</div>
                                    </button>
                                ))}
                            </div>
                        </section>
                    )}

                    {records.length ? (
                        <section className="surface mt-4 p-5">
                            <h2 className="text-base font-black">最近的实战</h2>
                            <ul className="mt-3 divide-y divide-border">
                                {records.slice(0, 6).map((r) => (
                                    <li key={r.id} className="flex flex-wrap items-center gap-3 py-2.5 text-sm">
                                        <span className="font-mono text-xs text-muted-foreground">{new Date(r.ts).toLocaleDateString("zh-CN")}</span>
                                        <span className="font-bold">{r.title}</span>
                                        <span className="text-muted-foreground">{r.words} 词 · {Math.round(r.seconds / 60)} 分钟</span>
                                        <span className={cn("chip", r.pass.every(Boolean) ? "bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]" : "bg-[#fff1d6] text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]")}>
                                            合格线 {r.pass.filter(Boolean).length}/{CHECKLIST_PASS.length}
                                        </span>
                                    </li>
                                ))}
                            </ul>
                        </section>
                    ) : null}
                </>
            ) : stage === "write" && prompt ? (
                <Writer
                    key={prompt.id}
                    genreId={prompt.genreId ?? genreId}
                    prompt={prompt}
                    onAbort={() => setStage("pick")}
                    onSubmit={submit}
                />
            ) : reviewing ? (
                <ReviewView
                    record={records.find((r) => r.id === reviewing)!}
                    prompt={prompt}
                    onChange={(patch) => updateRecord(reviewing, patch)}
                    onClose={() => { setReviewing(null); setStage("pick"); }}
                />
            ) : (
                <HistoryView records={records} onBack={() => setStage("pick")} />
            )}
        </main>
    );
}

function Writer({ genreId, prompt, onAbort, onSubmit }: { genreId: string; prompt: PracticePrompt; onAbort: () => void; onSubmit: (r: MockRecord) => void }) {
    const [text, setText] = useState("");
    const [left, setLeft] = useState(LIMIT_SECONDS);
    const [confirmAbort, setConfirmAbort] = useState(false);
    const doneRef = useRef(false);

    // countdown
    useEffect(() => {
        const start = Date.now();
        const t = setInterval(() => {
            const used = Math.floor((Date.now() - start) / 1000);
            const l = Math.max(0, LIMIT_SECONDS - used);
            setLeft(l);
            if (l === 0 && !doneRef.current) {
                doneRef.current = true;
                finishRef.current?.(l, true);
            }
        }, 1000);
        return () => clearInterval(t);
    }, []);

    const finishRef = useRef<((l: number, auto?: boolean) => void) | null>(null);

    const finish = (l: number, auto = false) => {
        if (doneRef.current && !auto) return;
        doneRef.current = true;
        const words = countWords(text);
        const paragraphs = splitParagraphs(text).length;
        onSubmit({
            id: `${Date.now()}`,
            ts: Date.now(),
            promptId: prompt.id,
            genreId,
            title: prompt.title,
            source: prompt.source,
            words,
            seconds: LIMIT_SECONDS - l,
            paragraphs,
            pass: CHECKLIST_PASS.map(() => false),
            high: CHECKLIST_HIGH.map(() => false),
            text,
        });
    };
    finishRef.current = finish;

    const words = countWords(text);
    const mm = String(Math.floor(left / 60)).padStart(2, "0");
    const ss = String(left % 60).padStart(2, "0");

    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
            <aside className="surface h-fit p-5 lg:sticky lg:top-20">
                <div className="flex items-center justify-between">
                    <span className="chip chip-role">{prompt.source}</span>
                    <span className={cn("font-mono text-2xl font-black", left < 300 ? "text-[#e5484d]" : "text-foreground")}>
                        {mm}:{ss}
                    </span>
                </div>
                <h2 className="mt-3 text-lg font-black leading-snug">{prompt.title}</h2>
                <p className="mt-2 text-sm leading-relaxed">{prompt.scenario}</p>
                <div className="mt-3 rounded-2xl bg-muted p-3">
                    <div className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">必须写到</div>
                    <ul className="mt-1.5 space-y-1 text-sm">
                        {prompt.requirements.map((r, i) => (
                            <li key={r} className="flex gap-2"><span className="font-bold text-primary">{i + 1}.</span>{r}</li>
                        ))}
                    </ul>
                    {prompt.hints?.length ? <div className="mt-2 text-xs text-muted-foreground">参考词汇：{prompt.hints.join(" · ")}</div> : null}
                    <div className="mt-2 text-xs text-muted-foreground">词数：{prompt.wordLimit}</div>
                </div>
                <div className="mt-3 flex items-center gap-2 text-xs text-muted-foreground">
                    <FilePen className="size-3.5" /> 实战模式：不显示模板和范文
                </div>
            </aside>

            <div className="surface p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="flex items-center gap-3 text-sm">
                        <span><b className={cn(words >= 100 ? "text-[#15755a] dark:text-[#8fe0c2]" : "text-foreground")}>{words}</b> 词</span>
                        <span className="text-muted-foreground">不少于 100 词</span>
                    </div>
                    {prompt.givenOpening ? <span className="text-xs text-muted-foreground">题目已给开头：{prompt.givenOpening}</span> : null}
                </div>
                <textarea
                    value={text}
                    onChange={(e) => setText(e.target.value)}
                    spellCheck={false}
                    placeholder={prompt.givenOpening ? `${prompt.givenOpening}\n\n在这里接着写……` : "Dear ______,\n\n在这里开始写……"}
                    className="thin-scroll mt-3 h-[62vh] w-full resize-none rounded-2xl border border-input bg-background p-3.5 font-mono text-[16px] leading-[1.9] text-foreground outline-none transition-colors focus:border-primary sm:h-[520px] sm:p-4 sm:text-[15px]"
                />
                <div className="mt-4 flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-between">
                    <button type="button" onClick={() => setConfirmAbort(true)} className="inline-flex h-11 items-center justify-center gap-1.5 rounded-[var(--radius-md)] bg-muted px-4 text-sm font-bold text-muted-foreground hover:text-foreground sm:h-10 sm:justify-start">
                        <X className="size-4" /> 放弃本次
                    </button>
                    <Button onClick={() => finish(left)} className="h-11 w-full rounded-[var(--radius-md)] px-6 sm:h-10 sm:w-auto">
                        <Send className="size-4" /> 交卷
                    </Button>
                </div>
                {confirmAbort ? (
                    <div className="pop-in mt-3 flex flex-col gap-3 rounded-2xl bg-[#ffe9e3] px-4 py-3 text-sm text-[#b3414f] dark:bg-[#4a2a30] dark:text-[#ffb3ba] sm:flex-row sm:items-center sm:justify-between">
                        <span className="flex items-center gap-2"><AlertTriangle className="size-4" /> 放弃后这次不会被记录，确定吗？</span>
                        <div className="flex gap-2">
                            <button type="button" onClick={() => setConfirmAbort(false)} className="rounded-[var(--radius-md)] bg-white/60 px-3 py-1 text-xs font-bold dark:bg-black/30">继续写</button>
                            <button type="button" onClick={onAbort} className="rounded-[var(--radius-md)] bg-[#b3414f] px-3 py-1 text-xs font-bold text-white dark:bg-[#ffb3ba] dark:text-[#4a2a30]">确定放弃</button>
                        </div>
                    </div>
                ) : null}
            </div>
        </div>
    );
}

function ReviewView({
    record,
    prompt,
    onChange,
    onClose,
}: {
    record: MockRecord;
    prompt: PracticePrompt | null;
    onChange: (p: Partial<MockRecord>) => void;
    onClose: () => void;
}) {
    const [showEssay, setShowEssay] = useState(false);
    const [showChecklist, setShowChecklist] = useState(!record.aiGrade);
    const [grading, setGrading] = useState(false);
    const [gradeError, setGradeError] = useState("");
    const passCount = record.pass.filter(Boolean).length;
    const highCount = record.high.filter(Boolean).length;
    const passed = passCount === CHECKLIST_PASS.length;

    const toggle = (kind: "pass" | "high", i: number) => {
        const arr = [...record[kind]];
        arr[i] = !arr[i];
        onChange({ [kind]: arr });
    };

    const runGrade = async () => {
        if (!record.text.trim()) return;
        setGrading(true);
        setGradeError("");
        try {
            const provider = readStorage<{ baseUrl?: string; model?: string; apiKey?: string }>(
                STORAGE_KEYS.aiProvider,
                {},
            );
            if (!(provider.baseUrl && provider.apiKey)) {
                const health = await fetch(`${BASE_PATH}/api/ai/health`)
                    .then((r) => r.json())
                    .catch(() => null);
                if (!health?.data?.configured) {
                    setGradeError("尚未配置模型服务");
                    return;
                }
            }
            const result = await postJson<GradeResult>("/api/ai/grade", {
                title: prompt?.title ?? record.title,
                scenario: prompt?.scenario ?? "",
                keyPoints: prompt?.requirements?.length ? prompt.requirements : ["要点完整", "格式正确", "语言通顺"],
                givenOpening: prompt?.givenOpening,
                wordLimit: prompt?.wordLimit,
                userAnswer: record.text,
                provider: provider.baseUrl || provider.model || provider.apiKey ? provider : undefined,
            });
            onChange({ aiGrade: result });
            setShowChecklist(false);
        } catch (e) {
            setGradeError(e instanceof Error ? e.message : "AI 评分失败");
        } finally {
            setGrading(false);
        }
    };

    useEffect(() => {
        if (!record.aiGrade && record.text.trim()) runGrade();
        // Auto-grade once when opening the review; manual retry is available below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [record.id]);

    return (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.2fr]">
            <div className="space-y-4">
                <div className="surface p-5" data-testid="mock-ai-review">
                    <p className="text-xs text-muted-foreground">{record.source} · {record.words} 词 · {Math.round(record.seconds / 60)} 分钟 · {record.paragraphs} 段</p>
                    <div className="mt-3">
                        {record.aiGrade ? (
                            <AiGradePanel result={record.aiGrade} busy={grading} onRetry={runGrade} />
                        ) : grading ? (
                            <div className="flex flex-col items-center gap-2 rounded-2xl bg-muted p-8 text-center text-sm font-bold text-muted-foreground">
                                <Loader2 className="size-5 animate-spin text-primary" /> 正在按四川专升本 25 分制细则评分……
                            </div>
                        ) : (
                            <div className="rounded-2xl bg-[#fff1d6] p-4 text-xs dark:bg-[#3b3220]">
                                <p className="font-bold text-[#7a5a12] dark:text-[#ffd67a]">AI 评分暂不可用：{gradeError || "尚未配置模型服务"}</p>
                                <p className="mt-1 text-muted-foreground">在「AI 实战」页填好 base URL / 模型 / key 后即可用 25 分制细则评分。</p>
                                <div className="mt-3 flex flex-wrap gap-2">
                                    <button type="button" onClick={runGrade} className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] bg-primary px-3 text-xs font-bold text-white">
                                        <Sparkles className="size-3.5" /> 重新评分
                                    </button>
                                    <Link href={`${BASE_PATH}/ai`} className="inline-flex h-8 items-center rounded-[var(--radius-md)] bg-muted px-3 text-xs font-bold text-muted-foreground hover:text-foreground">
                                        去 AI 设置
                                    </Link>
                                </div>
                            </div>
                        )}
                    </div>
                </div>

                <div className="surface p-5">
                    <button
                        type="button"
                        onClick={() => setShowChecklist((v) => !v)}
                        aria-expanded={showChecklist}
                        className="flex w-full items-center justify-between text-sm font-black"
                    >
                        <span>自评清单（可选）</span>
                        <span className="text-xs font-bold text-muted-foreground">{showChecklist ? "收起" : "展开"}</span>
                    </button>
                    {showChecklist ? (
                        <div className="mt-4">
                            <div className="mb-2 flex items-center justify-between">
                        <span className="text-sm font-black">合格线</span>
                        <span className={cn("chip", passed ? "bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]" : "bg-[#fff1d6] text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]")}>
                            {passCount}/{CHECKLIST_PASS.length}
                        </span>
                    </div>
                    <ul className="space-y-1.5">
                        {CHECKLIST_PASS.map((t, i) => (
                            <li key={t}>
                                <button type="button" onClick={() => toggle("pass", i)} aria-pressed={record.pass[i]} className={cn("flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm transition-colors", record.pass[i] ? "border-[#4fc3a1] bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]" : "border-border bg-background hover:bg-secondary/30")}>
                                    <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-md border", record.pass[i] ? "border-[#4fc3a1] bg-[#4fc3a1] text-white" : "border-muted-foreground/40")}>
                                        {record.pass[i] ? <Check className="size-3.5" /> : null}
                                    </span>
                                    {t}
                                </button>
                            </li>
                        ))}
                    </ul>

                    <div className="mt-5">
                        <div className="mb-2 flex items-center justify-between">
                            <span className="text-sm font-black">高分线</span>
                        <span className="chip bg-[#e3f0ff] text-[#1f5ea8] dark:bg-[#1f3350] dark:text-[#a8d0ff]">{highCount}/{CHECKLIST_HIGH.length}</span>
                    </div>
                    <ul className="space-y-1.5">
                        {CHECKLIST_HIGH.map((t, i) => (
                            <li key={t}>
                                <button type="button" onClick={() => toggle("high", i)} aria-pressed={record.high[i]} className={cn("flex w-full items-center gap-2.5 rounded-xl border px-3 py-2 text-left text-sm transition-colors", record.high[i] ? "border-[#6cb6ff] bg-[#e3f0ff] text-[#1f5ea8] dark:bg-[#1f3350] dark:text-[#a8d0ff]" : "border-border bg-background hover:bg-secondary/30")}>
                                    <span className={cn("flex size-5 shrink-0 items-center justify-center rounded-md border", record.high[i] ? "border-[#6cb6ff] bg-[#6cb6ff] text-white" : "border-muted-foreground/40")}>
                                        {record.high[i] ? <Check className="size-3.5" /> : null}
                                    </span>
                                    {t}
                                </button>
                            </li>
                        ))}
                    </ul>
                </div>

                    <div className={cn("mt-5 rounded-2xl px-4 py-3 text-sm font-bold", passed ? "bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]" : "bg-[#fff1d6] text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]")}>
                        {passed ? "达到合格线。再把高分线的项目补上。" : "合格线还差 " + (CHECKLIST_PASS.length - passCount) + " 项，下次写作时重点注意。"}
                    </div>
                        </div>
                    ) : null}
                </div>
            </div>

            <div className="surface p-5">
                <div className="flex items-center justify-between">
                    <h3 className="text-sm font-black">你的作文</h3>
                    <button type="button" onClick={() => setShowEssay((v) => !v)} className="text-xs font-bold text-primary hover:underline">
                        {showEssay ? "隐藏范文" : "对照范文（如有）"}
                    </button>
                </div>
                <div className="mt-3">
                    <SentenceOptimizer
                        text={record.text}
                        genreLabel={record.title}
                        wordLimit={prompt?.wordLimit}
                        onReplace={(t) => onChange({ text: t, words: countWords(t) })}
                    />
                </div>
                {showEssay ? <EssayForPrompt record={record} /> : null}
                <div className="mt-4 flex justify-end">
                    <Button onClick={onClose} className="rounded-[var(--radius-md)] px-6">完成自评</Button>
                </div>
            </div>

            <div className="lg:col-span-2">
                <AiPolishPanel defaultText={record.text} genreLabel={record.title} />
            </div>
        </div>
    );
}

function EssayForPrompt({ record }: { record: MockRecord }) {
    const [handout, setHandout] = useState<{ en: string; zh: string }[] | null>(null);
    useEffect(() => {
        // A real-exam paper carries its own model answer; nothing to look up.
        if (record.essayParagraphs?.length) return;
        fetch(dataUrl(record.genreId)).then((r) => r.json()).then((g) => {
            setHandout(g.essays.find((e: { promptId: string }) => e.promptId === record.promptId)?.paragraphs ?? []);
        });
    }, [record.genreId, record.promptId, record.essayParagraphs]);

    if (record.essayParagraphs?.length) {
        return (
            <div className="mt-4 rounded-2xl border border-border p-4" data-testid="exam-model-essay">
                <div className="mb-2 flex flex-wrap items-center gap-2">
                    <span className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">真题范文</span>
                    {record.templateLabel ? (
                        <span className="rounded-[var(--radius-md)] bg-primary/10 px-2 py-0.5 text-[11px] font-bold text-primary">
                            套用模板：{record.templateLabel}
                        </span>
                    ) : null}
                </div>
                <div className="space-y-2">
                    {record.essayParagraphs.map((p, i) => (
                        <p key={i} className="en-text text-sm">{p}</p>
                    ))}
                </div>
                {record.templateLabel && record.analysis ? (
                    <p className="mt-3 rounded-[var(--radius-md)] bg-muted p-3 text-xs leading-relaxed text-muted-foreground">
                        {record.analysis}
                    </p>
                ) : null}
            </div>
        );
    }
    if (!handout) return null;
    if (!handout.length) return <p className="mt-3 text-xs text-muted-foreground">这道题没有范文。</p>;
    return (
        <div className="mt-4 rounded-2xl border border-border p-4">
            <div className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">范文</div>
            <div className="space-y-2">
                {handout.map((p, i) => (
                    <div key={i}><p className="en-text text-sm">{p.en}</p>{p.zh ? <p className="text-xs text-muted-foreground">{p.zh}</p> : null}</div>
                ))}
            </div>
        </div>
    );
}

function HistoryView({ records, onBack }: { records: MockRecord[]; onBack: () => void }) {
    const [open, setOpen] = useState<string | null>(null);
    return (
        <div className="surface p-5">
            <div className="flex items-center justify-between">
                <h2 className="text-lg font-black">历史记录</h2>
                <button type="button" onClick={onBack} className="text-xs font-bold text-muted-foreground hover:text-foreground">← 返回</button>
            </div>
            {!records.length ? (
                <p className="mt-4 rounded-2xl bg-muted px-4 py-8 text-center text-sm text-muted-foreground">还没有实战记录。先去写一篇吧。</p>
            ) : (
                <ul className="mt-3 space-y-2">
                    {records.map((r) => (
                        <li key={r.id} className="rounded-2xl border border-border">
                            <button type="button" onClick={() => setOpen(open === r.id ? null : r.id)} className="flex w-full flex-wrap items-center gap-3 px-4 py-3 text-left text-sm">
                                <span className="font-mono text-xs text-muted-foreground">{new Date(r.ts).toLocaleString("zh-CN", { month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit" })}</span>
                                <span className="font-bold">{r.title}</span>
                                <span className="text-muted-foreground">{r.words} 词 · {Math.round(r.seconds / 60)} 分钟</span>
                                <span className={cn("chip", r.pass.every(Boolean) ? "bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]" : "bg-[#fff1d6] text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]")}>
                                    合格 {r.pass.filter(Boolean).length}/{CHECKLIST_PASS.length}
                                </span>
                                <span className={cn("chip", r.high.every(Boolean) ? "bg-[#e3f0ff] text-[#1f5ea8] dark:bg-[#1f3350] dark:text-[#a8d0ff]" : "bg-muted text-muted-foreground")}>
                                    高分 {r.high.filter(Boolean).length}/{CHECKLIST_HIGH.length}
                                </span>
                            </button>
                            {open === r.id ? (
                                <div className="border-t border-border px-4 py-3">
                                    <pre className="thin-scroll max-h-[320px] overflow-auto whitespace-pre-wrap font-mono text-[13px] leading-relaxed">{r.text}</pre>
                                </div>
                            ) : null}
                        </li>
                    ))}
                </ul>
            )}
        </div>
    );
}
