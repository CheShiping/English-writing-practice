"use client";

import { useEffect, useMemo, useState } from "react";
import { Check, ChevronRight, Eye, Lightbulb, RotateCcw, X } from "lucide-react";
import { RoleChip } from "@/components/writing/role-chip";
import { GenreSwitcher } from "@/components/writing/genre-switcher";
import { Loading, PageHead } from "@/components/writing/page-head";
import { ParagraphScaffold } from "@/components/writing/paragraph-scaffold";
import { fetchMany, GENRE_ORDER } from "@/lib/writing";
import { buildDraft } from "@/lib/writing/draft";
import { STORAGE_KEYS, usePersistentState } from "@/lib/storage";
import type { GenreData, GenreId, PracticePrompt } from "@/lib/writing";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Stage = "pick" | "draft" | "compare";
type Mode = "whole" | "paragraph";

export default function DraftPage() {
  const [genres, setGenres] = useState<GenreData[] | null>(null);
  const [genreId, setGenreId] = useState<GenreId>("invitation");
  const [promptId, setPromptId] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>("pick");
  const [mode, setMode] = useState<Mode>("paragraph");
  const [done, setDone] = usePersistentState<Record<string, number>>(STORAGE_KEYS.draftDone, {});

  useEffect(() => {
    fetchMany(GENRE_ORDER).then(setGenres).catch(() => toast.error("加载失败"));
  }, []);

  const genre = genres?.find((g) => g.meta.id === genreId);
  const prompt = genre?.prompts.find((p) => p.id === promptId) ?? null;
  const essay = genre && prompt ? genre.essays.find((e) => e.promptId === prompt.id) : undefined;

  const start = (p: PracticePrompt) => {
    setPromptId(p.id);
    setStage("draft");
  };

  const finish = () => {
    if (prompt) {
      setDone((s) => ({ ...s, [prompt.id]: (s[prompt.id] ?? 0) + 1 }));
      toast.success("已记录本次套写");
    }
    setStage("compare");
  };

  return (
    <main className="relative z-10 mx-auto w-full max-w-[1180px] px-3 pb-24 pt-6 sm:px-6 sm:pt-8">
      <PageHead
        kicker="第 2 步 · 练"
        title="套写"
        desc="拿到一道题，对着模板骨架把每个空位点选填上，整篇文章就拼出来了。先看题目要求，再想这句话该填什么。"
      />

      {!genres ? (
        <Loading />
      ) : stage === "pick" ? (
        <>
          <GenreSwitcher value={genreId} onChange={setGenreId} />
          {!genre ? null : (
            <section className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[1fr_1.4fr]">
              <div className="surface p-5">
                <h2 className="text-base font-black">这个文体有哪些题</h2>
                <div className="mt-3 space-y-2">
                  {genre.prompts.map((p) => {
                    const hasEssay = !!genre.essays.find((e) => e.promptId === p.id);
                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => (hasEssay ? start(p) : toast.message("这道题没有范文，去「模拟实战」自己写一篇吧"))}
                        className={cn(
                          "w-full rounded-2xl border p-3.5 text-left transition-colors",
                          hasEssay ? "border-border bg-background hover:border-primary/50 hover:bg-secondary/30" : "cursor-not-allowed border-dashed border-border bg-muted/50 opacity-70"
                        )}
                      >
                        <div className="flex flex-wrap items-center gap-2">
                          {p.isSichuanReal ? <span className="chip bg-primary text-white">四川真题</span> : null}
                          <span className="text-xs font-bold text-muted-foreground">{p.source}</span>
                          {done[p.id] ? <span className="chip bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]">已套写 {done[p.id]} 次</span> : null}
                          {!hasEssay ? <span className="chip chip-role">无范文</span> : null}
                        </div>
                        <div className="mt-1.5 text-[15px] font-extrabold">{p.title}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="surface p-5">
                <h2 className="text-base font-black">怎么套</h2>
                <ol className="mt-3 space-y-3 text-sm">
                  {[
                    ["读题目", "圈出题目给的要点（目的 / 时间地点 / 内容 / 注意事项），每个要点都要在文章里出现。"],
                    ["认文体", "看识别特征选对模板：是邀请还是建议？是回复求助还是针对问题？"],
                    ["填空位", "每个空从选项里挑。挑的时候想：这句话在文章里起什么作用？"],
                    ["对照", "拼完后和范文逐句对照，看范文怎么把同一个句型用到这道题上。"],
                  ].map(([t, d], i) => (
                    <li key={t} className="flex gap-3">
                      <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-secondary text-xs font-black text-secondary-foreground">{i + 1}</span>
                      <div>
                        <div className="font-bold">{t}</div>
                        <div className="text-muted-foreground">{d}</div>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            </section>
          )}
        </>
      ) : genre && prompt ? (
        <DraftSession
          key={prompt.id}
          genre={genre}
          allGenres={genres}
          prompt={prompt}
          onExit={() => setStage("pick")}
          onFinish={finish}
          stage={stage}
          setStage={setStage}
          mode={mode}
          setMode={setMode}
        />
      ) : null}
    </main>
  );
}

function DraftSession({
  genre,
  allGenres,
  prompt,
  onExit,
  onFinish,
  stage,
  setStage,
  mode,
  setMode,
}: {
  genre: GenreData;
  allGenres: GenreData[];
  prompt: PracticePrompt;
  onExit: () => void;
  onFinish: () => void;
  stage: Stage;
  setStage: (s: Stage) => void;
  mode: Mode;
  setMode: (m: Mode) => void;
}) {
  const essay = genre.essays.find((e) => e.promptId === prompt.id)!;
  const draftable = useMemo(
    () => genre.templates.filter((t) => buildDraft(genre, t.id, allGenres, prompt.id)),
    [genre, allGenres, prompt.id]
  );
  const [tplId, setTplId] = useState<string>(
    draftable.some((d) => d.id === essay.templateId) ? essay.templateId : (draftable[0]?.id ?? essay.templateId)
  );
  const draft = useMemo(() => buildDraft(genre, tplId, allGenres, prompt.id), [genre, tplId, allGenres, prompt.id]);
  const template = genre.templates.find((t) => t.id === tplId) ?? genre.templates[0];

  const [choices, setChoices] = useState<Record<string, string>>({});
  const [revealed, setRevealed] = useState<Record<string, boolean>>({});
  const [showZh, setShowZh] = useState(false);
  /** the blank whose option panel is open */
  const [activeKey, setActiveKey] = useState<string | null>(null);
  const activeBlank = draft?.lines.flatMap((l) => l.blanks).find((b) => b.key === activeKey) ?? null;

  const blankCount = draft?.lines.reduce((n, l) => n + l.blanks.length, 0) ?? 0;
  const filledCount = Object.keys(choices).length;

  if (stage === "compare") {
    return <CompareView genre={genre} prompt={prompt} essay={essay.paragraphs} showZh={showZh} setShowZh={setShowZh} onExit={onExit} onAgain={() => { setChoices({}); setRevealed({}); setStage("draft"); }} />;
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-[320px_1fr]">
      {/* prompt */}
      <aside className="surface h-fit p-5 lg:sticky lg:top-20">
        <button type="button" onClick={onExit} className="text-xs font-bold text-muted-foreground hover:text-foreground">
          ← 换一道题
        </button>
        <div className="mt-2 flex flex-wrap gap-2">
          {prompt.isSichuanReal ? <span className="chip bg-primary text-white">四川真题</span> : null}
          <span className="chip chip-role">{prompt.source}</span>
        </div>
        <h2 className="mt-2 text-lg font-black leading-snug">{prompt.title}</h2>
        <p className="mt-2 text-sm leading-relaxed text-foreground/90">{prompt.scenario}</p>
        <div className="mt-3 rounded-2xl bg-muted p-3">
          <div className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">必须写到</div>
          <ul className="mt-1.5 space-y-1 text-sm">
            {prompt.requirements.map((r, i) => (
              <li key={r} className="flex gap-2">
                <span className="font-bold text-primary">{i + 1}.</span>
                {r}
              </li>
            ))}
          </ul>
          {prompt.hints?.length ? (
            <div className="mt-2 text-xs text-muted-foreground">参考词汇：{prompt.hints.join(" · ")}</div>
          ) : null}
          <div className="mt-2 text-xs text-muted-foreground">词数：{prompt.wordLimit}</div>
        </div>
      </aside>

      {/* drafting area */}
      <div>
        <div className="surface p-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="-mx-1 flex w-full min-w-0 gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:mx-0 sm:w-auto sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
              {genre.templates.map((t) => {
                const usable = draftable.some((d) => d.id === t.id);
                return (
                  <button
                    key={t.id}
                    type="button"
                    disabled={!usable}
                    data-template-btn
                    onClick={() => { setTplId(t.id); setChoices({}); setRevealed({}); }}
                    title={usable ? t.when : "这个模板和范文差异较大，请在对照模式查看"}
                    className={cn(
                      "shrink-0 rounded-[var(--radius-md)] px-3.5 py-1.5 text-sm font-bold whitespace-nowrap transition-colors",
                      t.id === tplId ? "bg-primary text-white" : usable ? "bg-muted text-muted-foreground hover:bg-secondary" : "cursor-not-allowed bg-muted/50 text-muted-foreground/60"
                    )}
                  >
                    {t.name}
                  </button>
                );
              })}
            </div>
            <div className="shrink-0 text-xs font-bold text-muted-foreground">
              已填 {filledCount} / {blankCount}
            </div>
          </div>

          <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="套写方式">
            {([
              { id: "paragraph" as const, label: "逐段套写", hint: "按提纲逐条写中段" },
              { id: "whole" as const, label: "整篇点选", hint: "对着模板点选填空" },
            ]).map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                onClick={() => setMode(m.id)}
                className={cn(
                  "inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] px-4 text-sm font-bold transition-colors duration-150",
                  mode === m.id ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                {m.label}
                <span className="text-[10px] font-semibold opacity-80">{m.hint}</span>
              </button>
            ))}
          </div>

          {mode === "whole" ? (
            <>
              {!draft ? (
                <p className="mt-4 rounded-2xl bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
                  这个模板和范文差异较大，暂时不能点选套写。直接看范文对照吧。
                </p>
          ) : (
            <div className="mt-4 space-y-3">
              {draft.lines.map((l, li) => (
                <div key={li} className="rounded-2xl border border-border bg-background/60 p-4">
                  <div className="mb-2 flex flex-wrap items-center gap-2">
                    <RoleChip role={l.role} />
                    <span className="text-xs text-muted-foreground">{l.label}</span>
                  </div>
                  <p className="en-text leading-[2.6]">
                    {l.runs.map((r, ri) => {
                      if (r.type === "text") return <span key={ri}>{r.value}</span>;
                      const b = l.blanks[r.index];
                      const picked = choices[b.key];
                      const isRevealed = revealed[b.key];
                      const correct = picked === b.answer;
                      const active = activeKey === b.key;
                      return (
                        <button
                          key={ri}
                          type="button"
                          onClick={() => setActiveKey(active ? null : b.key)}
                          aria-expanded={active}
                          title="点击选择要填的内容"
                          className={cn(
                            "mx-0.5 inline-block max-w-[100%] rounded-xl border px-2.5 py-0.5 align-middle text-[14px] font-bold transition-colors",
                            active && "border-primary ring-2 ring-primary/25",
                            isRevealed || correct
                              ? "border-[#4fc3a1] bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]"
                              : picked !== undefined
                                ? "border-[#e5484d] bg-[#ffe9e3] text-[#b3414f] dark:bg-[#4a2a30] dark:text-[#ffb3ba]"
                                : "border-dashed border-[#ffc94d] bg-[#fffaf0] text-[#7a5a12] dark:bg-[#2a2418] dark:text-[#ffd67a]"
                          )}
                        >
                          {isRevealed ? b.answer : (picked ?? b.hint ?? "点击选择")}
                        </button>
                      );
                    })}
                  </p>

                  {/* option panel for the active blank sits under the sentence so the sentence stays readable */}
                  {activeKey && activeBlank && l.blanks.some((b) => b.key === activeKey) ? (
                    <div className="pop-in mt-2 rounded-2xl bg-muted p-3">
                      <div className="mb-2 text-xs font-extrabold text-muted-foreground">
                        这里应该填：<span className="text-foreground">{activeBlank.hint || "—"}</span>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {activeBlank.options.map((o, oi) => (
                          <button
                            key={oi}
                            type="button"
                            onClick={() => {
                              setChoices((s) => ({ ...s, [activeKey]: o }));
                              setActiveKey(null);
                            }}
                            className="rounded-[var(--radius-md)] border border-border bg-card px-3 py-1 text-[13px] font-semibold transition-colors hover:border-primary hover:bg-secondary/50 active:scale-95"
                          >
                            {o}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </div>
              ))}
            </div>
          )}

          <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex gap-2">
              <button type="button" onClick={() => setRevealed({})} className="inline-flex h-9 items-center gap-1 rounded-[var(--radius-md)] bg-muted px-3.5 text-xs font-bold text-muted-foreground hover:text-foreground">
                <RotateCcw className="size-3.5" /> 重填
              </button>
              <button type="button" onClick={() => { const r: Record<string, boolean> = {}; draft?.lines.forEach((l) => l.blanks.forEach((b) => { r[b.key] = true; })); setRevealed(r); }} className="inline-flex h-9 items-center gap-1 rounded-[var(--radius-md)] bg-muted px-3.5 text-xs font-bold text-muted-foreground hover:text-foreground">
                <Lightbulb className="size-3.5" /> 看答案
              </button>
            </div>
            <button type="button" onClick={onFinish} disabled={!draft || filledCount < blankCount} className="inline-flex h-11 w-full items-center justify-center gap-1.5 rounded-[var(--radius-md)] bg-primary px-5 text-sm font-bold text-white transition-colors hover:bg-primary/90 disabled:opacity-50 sm:h-10 sm:w-auto">
              拼好了，对照范文 <ChevronRight className="size-4" />
            </button>
          </div>
            </>
          ) : null}
        </div>

        {mode === "paragraph" ? (
          <div className="mt-4">
            <ParagraphScaffold prompt={prompt} essay={essay} template={template} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function CompareView({
  genre,
  prompt,
  essay,
  showZh,
  setShowZh,
  onExit,
  onAgain,
}: {
  genre: GenreData;
  prompt: PracticePrompt;
  essay: { en: string; zh: string }[];
  showZh: boolean;
  setShowZh: (v: boolean) => void;
  onExit: () => void;
  onAgain: () => void;
}) {
  const tpl = genre.templates.find((t) => t.id === genre.essays.find((e) => e.promptId === prompt.id)?.templateId);
  return (
    <div className="surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-black">范文对照 · {prompt.title}</h2>
          <p className="text-xs text-muted-foreground">范文用的模板：{tpl?.name}</p>
        </div>
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => setShowZh(!showZh)} className={cn("inline-flex h-9 items-center gap-1 rounded-[var(--radius-md)] px-3.5 text-xs font-bold", showZh ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground")}>
            <Eye className="size-3.5" /> 中文翻译
          </button>
          <button type="button" onClick={onAgain} className="inline-flex h-9 items-center gap-1 rounded-[var(--radius-md)] bg-primary px-4 text-xs font-bold text-white">
            <RotateCcw className="size-3.5" /> 再套一次
          </button>
          <button type="button" onClick={onExit} className="inline-flex h-9 items-center rounded-[var(--radius-md)] bg-muted px-4 text-xs font-bold text-muted-foreground">
            完成
          </button>
        </div>
      </div>
      <div className="mt-4 space-y-3">
        {essay.map((p, i) => (
          <div key={i} className="rounded-2xl bg-background/60 p-4">
            <p className="en-text">{p.en}</p>
            {showZh && p.zh ? <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{p.zh}</p> : null}
          </div>
        ))}
      </div>
    </div>
  );
}
