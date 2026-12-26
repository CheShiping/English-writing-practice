"use client";

import { useMemo, useState } from "react";
import { Check, Eye, Lightbulb, RotateCcw, X } from "lucide-react";
import { RoleChip } from "@/components/writing/role-chip";
import { buildCloze, isCorrect, TIER_LABEL } from "@/lib/writing/cloze";
import type { ClozeBlank, ClozeLine, ClozeRun as ClozeRunType } from "@/lib/writing/cloze";
import { STORAGE_KEYS, usePersistentState } from "@/lib/storage";
import type { GenreData } from "@/lib/writing";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

/**
 * Fill-in-the-blanks drill on the template's fixed wording.
 * The learner types the missing content words; wrong answers go into a local wrong-answer book.
 */
export function FillView({ genre }: { genre: GenreData }) {
  const [tplId, setTplId] = useState(genre.templates[0].id);
  const [wrong, setWrong] = usePersistentState<Record<string, boolean>>(STORAGE_KEYS.fillWrong, {});
  const [onlyWrong, setOnlyWrong] = useState(false);

  const tpl = genre.templates.find((t) => t.id === tplId) ?? genre.templates[0];

  const lines = useMemo(() => {
    const out: ClozeLine[] = [];
    tpl.paragraphs.forEach((p, pi) => {
      p.lines.forEach((l, li) => {
        const c = buildCloze({ ...l, role: p.role }, pi, li, genre.meta.id, tpl.id);
        if (c) out.push({ ...c, role: p.role, label: p.label });
      });
    });
    return out;
  }, [tpl, genre.meta.id]);

  const [input, setInput] = useState<Record<string, string>>({});
  const [checked, setChecked] = useState<Record<string, boolean>>({});

  const visible = onlyWrong ? lines.filter((l) => l.blanks.some((b) => wrong[b.key])) : lines;

  const check = () => {
    const next: Record<string, boolean> = {};
    const newWrong: Record<string, boolean> = { ...wrong };
    let wrongCount = 0;
    let rightCount = 0;
    let emptyCount = 0;
    for (const l of visible) {
      for (const b of l.blanks) {
        const value = input[b.key] ?? "";
        if (!value.trim()) {
          // untouched blanks stay pending: only a real attempt can be right or wrong
          delete next[b.key];
          emptyCount += 1;
          continue;
        }
        const ok = isCorrect(value, b.answer);
        next[b.key] = ok;
        if (!ok) {
          wrongCount += 1;
          newWrong[b.key] = true;
        } else {
          rightCount += 1;
          delete newWrong[b.key];
        }
      }
    }
    setChecked(next);
    setWrong(newWrong);
    if (emptyCount === 0 && wrongCount === 0) toast.success(`全部正确！${rightCount} 个空全对`);
    else if (wrongCount === 0) toast.message(`已填的 ${rightCount} 个全对，还有 ${emptyCount} 个空没填`);
    else toast.message(`对了 ${rightCount} 个，错 ${wrongCount} 个（已加入错题本）${emptyCount ? `，${emptyCount} 个未填` : ""}`);
  };

  const reset = () => {
    setInput({});
    setChecked({});
  };

  const wrongTotal = Object.keys(wrong).filter((k) => k.startsWith(`${genre.meta.id}:`)).length;

  return (
    <div className="surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="-mx-1 flex max-w-full gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
          {genre.templates.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTplId(t.id);
                reset();
              }}
              className={cn(
                "shrink-0 rounded-[var(--radius-md)] px-3.5 py-1.5 text-sm font-bold whitespace-nowrap transition-colors",
                t.id === tplId ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-secondary"
              )}
            >
              {t.name}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setOnlyWrong((v) => !v)}
            aria-pressed={onlyWrong}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-[var(--radius-md)] px-3 text-xs font-bold transition-colors",
              onlyWrong ? "bg-[#ffe9e3] text-[#b3414f] dark:bg-[#4a2a30] dark:text-[#ffb3ba]" : "bg-muted text-muted-foreground"
            )}
          >
            只练错题{wrongTotal ? `（${wrongTotal}）` : ""}
          </button>
          <button type="button" onClick={reset} className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-md)] bg-muted px-3 text-xs font-bold text-muted-foreground hover:text-foreground">
            <RotateCcw className="size-3.5" /> 重做
          </button>
        </div>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        把模板里被挖掉的词补回去，先别看原文。填完点「检查」，错的会自动进错题本。
        挖空按老师的评分点来选：<b className="text-foreground">骨架句</b>（段首句）
        、<b className="text-foreground">分点词</b>（First / Second / Last）、
        <b className="text-foreground">好词</b>（高分线的漂亮用词）、
        <b className="text-foreground">要点词</b>（题目要你写的内容）。
      </p>

      <div className="mt-4 space-y-3">
        {visible.map((l) => (
          <div key={`${l.paraIndex}-${l.lineIndex}`} className="rounded-2xl border border-border bg-background/60 p-4">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="font-mono text-xs font-bold text-muted-foreground">P{l.paraIndex + 1}</span>
              <RoleChip role={l.role} />
              <span className="text-xs text-muted-foreground">{l.label}</span>
            </div>
            <p className="en-text leading-[2.6]">
              {l.runs.map((r, ri) => (
                <ClozeRun
                  key={ri}
                  run={r}
                  blanks={l.blanks}
                  input={input}
                  checked={checked}
                  onInput={(key, v) => {
                    setInput((s) => ({ ...s, [key]: v }));
                    setChecked((s) => {
                      const n = { ...s };
                      delete n[key];
                      return n;
                    });
                  }}
                  onEnter={check}
                />
              ))}
            </p>
            {l.blanks.some((b) => checked[b.key] !== undefined) ? (
              <div className="pop-in mt-3 rounded-xl bg-muted px-3 py-2 text-sm">
                <div className="text-muted-foreground">{l.zh}</div>
                <div className="mt-1 flex flex-wrap gap-2">
                  {l.blanks
                    .filter((b) => checked[b.key] !== undefined)
                    .map((b) => (
                      <span
                        key={b.key}
                        className={cn(
                          "inline-flex items-center gap-1 rounded-[var(--radius-md)] px-2.5 py-0.5 text-xs font-bold",
                          checked[b.key]
                            ? "bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]"
                            : "bg-[#ffe9e3] text-[#b3414f] dark:bg-[#4a2a30] dark:text-[#ffb3ba]"
                        )}
                      >
                        {checked[b.key] ? <Check className="mr-0.5 inline size-3" /> : <X className="mr-0.5 inline size-3" />}
                        {b.answer}
                        <span className="ml-0.5 rounded-[var(--radius-md)] bg-white/50 px-1.5 text-[10px] font-extrabold opacity-80 dark:bg-black/20">
                          {TIER_LABEL[b.tier]}
                        </span>
                      </span>
                    ))}
                </div>
              </div>
            ) : null}
          </div>
        ))}
        {!visible.length ? (
          <p className="rounded-2xl bg-muted px-4 py-6 text-center text-sm text-muted-foreground">
            {onlyWrong ? "这个文体还没有错题，先完整做一遍吧。" : "这个文体没有可挖空的句子。"}
          </p>
        ) : null}
      </div>

      <div className="mt-4 flex items-center justify-between">
        <span className="text-xs text-muted-foreground">共 {visible.reduce((n, l) => n + l.blanks.length, 0)} 个空</span>
        <button type="button" onClick={check} className="inline-flex h-11 items-center gap-1.5 rounded-[var(--radius-md)] bg-primary px-6 text-sm font-bold text-white transition-colors hover:bg-primary/90 sm:h-10 sm:px-5">
          <Check className="size-4" /> 检查
        </button>
      </div>
    </div>
  );
}

function ClozeRun({
  run,
  blanks,
  input,
  checked,
  onInput,
  onEnter,
}: {
  run: ClozeRunType;
  blanks: ClozeBlank[];
  input: Record<string, string>;
  checked: Record<string, boolean>;
  onInput: (key: string, value: string) => void;
  onEnter: () => void;
}) {
  if (run.type === "text") return <span>{run.value}</span>;
  const b = blanks[run.index];
  const value = input[b.key] ?? "";
  const state = checked[b.key];
  return (
    <input
      value={value}
      onChange={(e) => onInput(b.key, e.target.value)}
      onKeyDown={(e) => {
        if (e.key === "Enter") onEnter();
      }}
      spellCheck={false}
      autoComplete="off"
      aria-label={`第 ${run.index + 1} 个空`}
      size={Math.max(8, Math.min(28, value.length + 2))}
      style={{ width: `calc(${Math.max(8, Math.min(28, value.length + 2))}ch + 22px)` }}
      className={cn(
        "mx-0.5 inline-block h-8 rounded-xl border bg-card px-2.5 text-center text-[14px] font-bold outline-none transition-colors align-middle",
        !value && "border-dashed border-[#ffc94d] bg-[#fffaf0] dark:bg-[#2a2418]",
        value && state === undefined && "border-input",
        state === true && "border-[#4fc3a1] bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33]",
        state === false && "nudge border-[#e5484d] bg-[#ffe9e3] dark:bg-[#4a2a30]"
      )}
    />
  );
}
