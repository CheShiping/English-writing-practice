"use client";

import { useMemo, useState } from "react";
import { Check, RotateCcw, X } from "lucide-react";
import { STORAGE_KEYS, usePersistentState } from "@/lib/storage";
import type { GenreData } from "@/lib/writing";
import { cn } from "@/lib/utils";

type Card = { key: string; group: string; en: string; zh: string };

/** Flashcards over the genre's topic vocabulary. Flip to see the Chinese; mark known / unknown. */
export function FlashView({ genre }: { genre: GenreData }) {
  const [known, setKnown] = usePersistentState<Record<string, boolean>>(STORAGE_KEYS.flashKnown, {});
  const [group, setGroup] = useState<string>("all");
  const [flipped, setFlipped] = useState(false);
  const [onlyUnknown, setOnlyUnknown] = useState(false);
  const [done, setDone] = useState<Record<string, boolean>>({});

  const cards: Card[] = useMemo(() => {
    const out: Card[] = [];
    genre.phraseGroups.forEach((g, gi) => {
      g.items.forEach((it, ii) => {
        if (!it.en) return;
        out.push({ key: `${genre.meta.id}:${gi}:${ii}`, group: g.title, en: it.en, zh: it.zh });
      });
    });
    return out;
  }, [genre]);

  const pool = cards.filter(
    (c) => (group === "all" || c.group === group) && (!onlyUnknown || !known[c.key]) && !done[c.key]
  );
  const current = pool[0];

  const mark = (ok: boolean) => {
    if (!current) return;
    setKnown((s) => ({ ...s, [current.key]: ok }));
    setDone((s) => ({ ...s, [current.key]: true }));
    setFlipped(false);
  };

  const restart = () => {
    setDone({});
    setFlipped(false);
  };

  const total = cards.filter((c) => group === "all" || c.group === group).length;
  const knownCount = cards.filter((c) => known[c.key] && (group === "all" || c.group === group)).length;
  const groups = genre.phraseGroups.map((g) => g.title);

  if (!cards.length) {
    return (
      <div className="surface p-5 text-sm text-muted-foreground">
        这个文体的讲义里没有单独的好词好句清单。去「结构拆解」里把模板句子当成好句来记，或换一个文体。
      </div>
    );
  }

  return (
    <div className="surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2">
          <FilterPill active={group === "all"} onClick={() => { setGroup("all"); restart(); }}>全部</FilterPill>
          {groups.map((g) => (
            <FilterPill key={g} active={group === g} onClick={() => { setGroup(g); restart(); }}>{g}</FilterPill>
          ))}
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => { setOnlyUnknown((v) => !v); restart(); }}
            aria-pressed={onlyUnknown}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-[var(--radius-md)] px-3 text-xs font-bold transition-colors",
              onlyUnknown ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground"
            )}
          >
            只练没记住的
          </button>
          <button type="button" onClick={restart} className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-md)] bg-muted px-3 text-xs font-bold text-muted-foreground hover:text-foreground">
            <RotateCcw className="size-3.5" /> 重新开始
          </button>
        </div>
      </div>

      {/* progress */}
      <div className="mt-4">
        <div className="flex items-center justify-between text-xs font-bold text-muted-foreground">
          <span>已掌握 {knownCount} / {total}</span>
          <span>{group === "all" ? "全部分组" : group}</span>
        </div>
        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-muted">
          <div className="h-full rounded-[var(--radius-md)] bg-[#4fc3a1] transition-[width] duration-300" style={{ width: `${total ? (knownCount / total) * 100 : 0}%` }} />
        </div>
      </div>

      {/* card */}
      <div className="mt-5 flex flex-col items-center">
        {current ? (
          <button
            type="button"
            onClick={() => setFlipped((v) => !v)}
            aria-label="翻转卡片"
            className="group relative h-[220px] w-full max-w-[560px] cursor-pointer text-left"
          >
            <div className={cn("absolute inset-0 rounded-[28px] border-2 border-border bg-card p-6 shadow-soft transition-all duration-200", flipped ? "border-primary/40 bg-secondary/60" : "group-hover:-translate-y-0.5")}>
              <div className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground">{flipped ? "中文" : "English"}</div>
              <div className={cn("mt-4 text-balance", flipped ? "text-2xl font-black leading-snug text-secondary-foreground" : "en-text text-[22px] font-extrabold leading-snug text-foreground")}>
                {flipped ? current.zh || "（讲义未给中文）" : current.en}
              </div>
              {!flipped && !current.zh ? <div className="mt-2 text-xs text-muted-foreground">这张卡没有中文释义</div> : null}
              <div className="absolute bottom-4 right-5 text-xs font-semibold text-muted-foreground">点击翻面</div>
            </div>
          </button>
        ) : (
          <div className="pop-in w-full max-w-[560px] rounded-[28px] border-2 border-dashed border-border bg-muted/60 px-6 py-10 text-center">
            <div className="text-3xl">🎉</div>
            <div className="mt-2 text-base font-black">这一轮过完了</div>
            <div className="mt-1 text-sm text-muted-foreground">
              {onlyUnknown ? "没记住的卡片都过了一遍。" : `本轮 ${total} 张，已掌握 ${knownCount} 张。`}
            </div>
            <button type="button" onClick={restart} className="mt-4 inline-flex h-9 items-center gap-1 rounded-[var(--radius-md)] bg-primary px-4 text-sm font-bold text-white">
              <RotateCcw className="size-4" /> 再来一轮
            </button>
          </div>
        )}

        {current ? (
          <div className="pop-in mt-4 flex items-center gap-3">
            <button
              type="button"
              onClick={() => mark(false)}
              className="inline-flex h-11 items-center gap-1.5 rounded-[var(--radius-md)] bg-[#ffe9e3] px-5 text-sm font-bold text-[#b3414f] transition-transform hover:-translate-y-0.5 active:translate-y-0 dark:bg-[#4a2a30] dark:text-[#ffb3ba]"
            >
              <X className="size-4" /> 还没记住
            </button>
            <button
              type="button"
              onClick={() => mark(true)}
              className="inline-flex h-11 items-center gap-1.5 rounded-[var(--radius-md)] bg-[#e0f5ec] px-5 text-sm font-bold text-[#15755a] transition-transform hover:-translate-y-0.5 active:translate-y-0 dark:bg-[#1f3d33] dark:text-[#8fe0c2]"
            >
              <Check className="size-4" /> 记住了
            </button>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function FilterPill({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "rounded-[var(--radius-md)] px-3.5 py-1.5 text-xs font-bold transition-colors",
        active ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:bg-secondary"
      )}
    >
      {children}
    </button>
  );
}
