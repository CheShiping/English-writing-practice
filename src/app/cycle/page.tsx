"use client";

import { useEffect, useMemo, useState } from "react";
import { ArrowRight, BookOpenCheck, ClipboardList, PenLine, Repeat } from "lucide-react";
import { Loading, PageHead } from "@/components/writing/page-head";
import { GenreIconBadge } from "@/components/writing/genre-icon";
import { fetchMany, GENRE_ORDER } from "@/lib/writing";
import { readStorage, STORAGE_KEYS, usePersistentState } from "@/lib/storage";
import type { GenreData } from "@/lib/writing";
import { cn } from "@/lib/utils";

interface CycleState {
    /** genre id -> last timestamp (ms) of each stage */
    [genreId: string]: { memorize?: number; draft?: number; mock?: number };
}

const STAGES = [
    { key: "memorize", label: "背", title: "背模板", href: "/memorize", icon: BookOpenCheck, color: "bg-[#ffe9e3] text-[#b3414f] dark:bg-[#4a2a30] dark:text-[#ffb3ba]" },
    { key: "draft", label: "套", title: "套写", href: "/draft", icon: PenLine, color: "bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]" },
    { key: "mock", label: "考", title: "模拟实战", href: "/mock", icon: ClipboardList, color: "bg-[#e3f0ff] text-[#1f5ea8] dark:bg-[#1f3350] dark:text-[#a8d0ff]" },
] as const;

export default function CyclePage() {
    const [genres, setGenres] = useState<GenreData[] | null>(null);
    const [cycle, setCycle] = usePersistentState<CycleState>(STORAGE_KEYS.cycle, {});
    const [flashKnown, setFlashKnown] = useState<Record<string, boolean>>({});
    const [draftDone, setDraftDone] = useState<Record<string, number>>({});
    const [records, setRecords] = useState<{ ts: number; genreId: string }[]>([]);
    const [showArgument, setShowArgument] = useState(false);

    const practicalGenres = (genres ?? []).filter((g) => g.meta.group !== "argument");
    const argumentGenres = (genres ?? []).filter((g) => g.meta.group === "argument");
    const visibleGenres = showArgument ? [...practicalGenres, ...argumentGenres] : practicalGenres;

    useEffect(() => {
        fetchMany(GENRE_ORDER).then(setGenres).catch(() => setGenres([]));
        setFlashKnown(readStorage<Record<string, boolean>>(STORAGE_KEYS.flashKnown, {}));
        setDraftDone(readStorage<Record<string, number>>(STORAGE_KEYS.draftDone, {}));
        setRecords(readStorage<{ ts: number; genreId: string }[]>(STORAGE_KEYS.mockRecords, []));
    }, []);

    const stats = useMemo(() => {
        const map: Record<string, { known: number; vocab: number; drafted: number; mocked: number }> = {};
        for (const g of genres ?? []) {
            const vocab = g.phraseGroups.reduce((n, grp) => n + grp.items.filter((i) => i.en).length, 0);
            const known = Object.entries(flashKnown).filter(([k, v]) => v && k.startsWith(`${g.meta.id}:`)).length;
            const drafted = g.prompts.reduce((n, p) => n + (draftDone[p.id] ?? 0), 0);
            const mocked = records.filter((r) => r.genreId === g.meta.id).length;
            map[g.meta.id] = { known, vocab, drafted, mocked };
        }
        return map;
    }, [genres, flashKnown, draftDone, records]);

    const weekMocks = records.filter((r) => r.ts >= Date.now() - 7 * 86400000).length;
    const weeklyOk = weekMocks >= 1;

    const mark = (genreId: string, stage: "memorize" | "draft" | "mock") => {
        setCycle((s) => ({ ...s, [genreId]: { ...(s[genreId] ?? {}), [stage]: s[genreId]?.[stage] ? undefined : Date.now() } }));
    };

    const clear = (genreId: string) => setCycle((s) => ({ ...s, [genreId]: {} }));

    // A stage lights up automatically once there is real practice behind it; the manual tick is a
    // fallback for genres without a vocabulary list (e.g. speeches).
    const litFor = (g: GenreData) => {
        const s = stats[g.meta.id] ?? { known: 0, vocab: 0, drafted: 0, mocked: 0 };
        const c = cycle[g.meta.id] ?? {};
        return {
            memorize: !!c.memorize || (s.vocab > 0 && s.known >= Math.ceil(s.vocab / 2)),
            draft: !!c.draft || s.drafted > 0,
            mock: !!c.mock || s.mocked > 0,
        };
    };

    const fullyDone = practicalGenres.filter((g) => {
        const lit = litFor(g);
        return lit.memorize && lit.draft && lit.mock;
    }).length;

    return (
        <main className="relative z-10 mx-auto w-full max-w-[1180px] px-3 pb-24 pt-6 sm:px-6 sm:pt-8">
            <PageHead kicker="循环" title="循环进度" desc="每种文体走完一轮「背 → 套 → 考」算一个循环。有练习记录的格子会自动点亮；也可以点击格子手动打卡。" />

            {!genres ? (
                <Loading />
            ) : (
                <>
                    <section className="surface mt-4 grid grid-cols-2 gap-x-4 gap-y-4 p-4 sm:flex-wrap sm:items-center sm:gap-6 sm:p-5">
                        <Stat n={fullyDone} label="走完循环的应用文" total={practicalGenres.length} />
                        <Stat n={weekMocks} label="本周模拟实战" total={2} suffix="次" ok={weeklyOk} />
                        <Stat n={Object.values(flashKnown).filter(Boolean).length} label="已掌握的好词好句" />
                        <Stat n={Object.values(draftDone).reduce((a, b) => a + b, 0)} label="累计套写" />
                        <div className="col-span-2 flex items-center justify-center gap-2 rounded-[var(--radius-md)] bg-secondary px-4 py-2 text-sm font-bold text-secondary-foreground sm:col-span-1 sm:ml-auto sm:justify-self-end">
                            <Repeat className="size-4" /> 每周 1–2 次实战
                        </div>
                    </section>

                    <section className="surface mt-4 overflow-hidden">
                        {/* desktop: 5-column table */}
                        <div className="hidden grid-cols-[1.4fr_repeat(3,1fr)_0.6fr] gap-2 border-b border-border bg-muted/50 px-4 py-3 text-xs font-extrabold uppercase tracking-wider text-muted-foreground md:grid">
                            <span>文体</span>
                            {STAGES.map((s) => <span key={s.key} className="text-center">{s.title}</span>)}
                            <span className="text-right">循环</span>
                        </div>
                        {visibleGenres.map((g) => {
                            const s = stats[g.meta.id] ?? { known: 0, vocab: 0, drafted: 0, mocked: 0 };
                            const lit = litFor(g);
                            const done = lit.memorize && lit.draft && lit.mock;
                            return (
                                <div key={g.meta.id}>
                                    {/* desktop row */}
                                    <div className="hidden grid-cols-[1.4fr_repeat(3,1fr)_0.6fr] items-center gap-2 border-b border-border px-4 py-3 last:border-b-0 md:grid">
                                    <div className="min-w-0">
                                        <div className="flex items-center gap-2 text-sm font-bold"><GenreIconBadge id={g.meta.id} size="sm" /><span className="truncate">{g.meta.name}</span>{g.meta.priority >= 9 ? <span className="chip bg-primary/15 text-primary">高频</span> : null}</div>
                                        <div className="text-xs text-muted-foreground">闪卡 {s.known}/{s.vocab || "—"} · 套写 {s.drafted} 次 · 实战 {s.mocked} 次</div>
                                    </div>
                                    {STAGES.map((st) => {
                                        const on = lit[st.key];
                                        const Icon = st.icon;
                                        return (
                                            <div key={st.key} className="flex justify-center">
                                                <button
                                                    type="button"
                                                    onClick={() => mark(g.meta.id, st.key)}
                                                    aria-pressed={on}
                                                    title={on ? "已打卡，点击取消" : `去${st.title}`}
                                                    className={cn("flex size-10 items-center justify-center rounded-2xl border transition-all duration-150 active:scale-95", on ? cn(st.color, "border-transparent") : "border-dashed border-border text-muted-foreground/50 hover:border-primary/50 hover:text-foreground")}
                                                >
                                                    <Icon className="size-4" />
                                                </button>
                                            </div>
                                        );
                                    })}
                                    <div className="flex items-center justify-end gap-1">
                                        <span className={cn("chip", done ? "bg-[#4fc3a1] text-white" : "bg-muted text-muted-foreground")}>{done ? "完成" : `${[lit.memorize, lit.draft, lit.mock].filter(Boolean).length}/3`}</span>
                                        <button type="button" onClick={() => clear(g.meta.id)} className="text-xs text-muted-foreground hover:text-foreground" title="重置手动打卡">↺</button>
                                    </div>
                                    </div>

                                    {/* phone: stacked card */}
                                    <div className="border-b border-border px-4 py-3 last:border-b-0 md:hidden">
                                        <div className="flex items-center justify-between gap-2">
                                            <div className="flex min-w-0 items-center gap-2 text-sm font-bold">
                                                <GenreIconBadge id={g.meta.id} size="sm" />
                                                <span className="truncate">{g.meta.name}</span>
                                                {g.meta.priority >= 9 ? <span className="chip bg-primary/15 text-primary">高频</span> : null}
                                            </div>
                                            <span className={cn("chip shrink-0", done ? "bg-[#4fc3a1] text-white" : "bg-muted text-muted-foreground")}>{done ? "完成" : `${[lit.memorize, lit.draft, lit.mock].filter(Boolean).length}/3`}</span>
                                        </div>
                                        <div className="mt-1 text-xs text-muted-foreground">闪卡 {s.known}/{s.vocab || "—"} · 套写 {s.drafted} 次 · 实战 {s.mocked} 次</div>
                                        <div className="mt-3 grid grid-cols-3 gap-2">
                                            {STAGES.map((st) => {
                                                const on = lit[st.key];
                                                const Icon = st.icon;
                                                return (
                                                    <button
                                                        key={st.key}
                                                        type="button"
                                                        onClick={() => mark(g.meta.id, st.key)}
                                                        aria-pressed={on}
                                                        title={on ? "已打卡，点击取消" : `去${st.title}`}
                                                        className={cn("flex h-11 items-center justify-center gap-1.5 rounded-2xl border text-xs font-bold transition-all duration-150 active:scale-95", on ? cn(st.color, "border-transparent") : "border-dashed border-border text-muted-foreground/50")}
                                                    >
                                                        <Icon className="size-4 shrink-0" /> {st.title}
                                                    </button>
                                                );
                                            })}
                                        </div>
                                        <button type="button" onClick={() => clear(g.meta.id)} className="mt-2 text-[11px] font-semibold text-muted-foreground hover:text-foreground">↺ 重置手动打卡</button>
                                    </div>
                                </div>
                            );
                        })}
                        <div className="px-4 py-2">
                            <button type="button" onClick={() => setShowArgument((v) => !v)} className="text-xs font-bold text-muted-foreground underline-offset-2 hover:text-primary hover:underline">
                                {showArgument ? "收起议论文" : `展开议论文（${argumentGenres.length} 种，精简练习）`}
                            </button>
                        </div>
                    </section>

                    <section className="mt-4 grid gap-4 md:grid-cols-3">
                        {STAGES.map((s, i) => {
                            const Icon = s.icon;
                            return (
                                <a key={s.key} href={s.href} className="surface-flat group flex items-center gap-3 p-4 transition-colors hover:border-primary/40">
                                    <span className={cn("flex size-11 shrink-0 items-center justify-center rounded-2xl", s.color)}><Icon className="size-5" /></span>
                                    <div className="min-w-0 flex-1">
                                        <div className="text-xs font-bold text-muted-foreground">第 {i + 1} 步</div>
                                        <div className="text-[15px] font-black">{s.title}</div>
                                    </div>
                                    <ArrowRight className="size-4 text-muted-foreground transition-transform duration-200 group-hover:translate-x-1" />
                                </a>
                            );
                        })}
                    </section>
                </>
            )}
        </main>
    );
}

function Stat({ n, label, total, suffix, ok }: { n: number; label: string; total?: number; suffix?: string; ok?: boolean }) {
    return (
        <div>
            <div className="text-2xl font-black">
                {n}
                {total !== undefined ? <span className="text-sm font-bold text-muted-foreground"> / {total}</span> : null}
                {suffix ? <span className="text-sm font-bold text-muted-foreground"> {suffix}</span> : null}
            </div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-muted-foreground">
                {label}
                {ok !== undefined ? <span className={cn("chip", ok ? "bg-[#4fc3a1] text-white" : "bg-[#fff1d6] text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]")}>{ok ? "达标" : "未达标"}</span> : null}
            </div>
        </div>
    );
}
