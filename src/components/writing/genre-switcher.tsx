"use client";

import { useEffect, useRef, useState } from "react";
import { GenreIconBadge } from "@/components/writing/genre-icon";
import { fetchMany, GENRE_ORDER } from "@/lib/writing";
import type { GenreData, GenreId } from "@/lib/writing";
import { cn } from "@/lib/utils";

interface GenreSwitcherProps {
  value: GenreId;
  onChange: (id: GenreId) => void;
}

/**
 * Pill switcher across all 16 genres: 10 practical-writing types first, then 6 argumentative types.
 *
 * On phones the pills sit in a single horizontally scrollable row (no page-wide wrapping) and the
 * active pill is automatically scrolled to the centre of the row, so switching genres never leaves
 * the selected one clipped at the edge.
 */
export function GenreSwitcher({ value, onChange }: GenreSwitcherProps) {
  const [metas, setMetas] = useState<GenreData["meta"][]>([]);
  const [showAll, setShowAll] = useState(false);
  const scroller = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchMany(GENRE_ORDER).then((gs) => setMetas(gs.map((g) => g.meta)));
  }, []);

  // Keep the active pill centred whenever the selection changes (tap, or arriving via ?genre=).
  useEffect(() => {
    if (!metas.length) return;
    const el = scroller.current;
    const active = el?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (!el || !active) return;
    el.scrollTo({
      left: active.offsetLeft - (el.clientWidth - active.offsetWidth) / 2,
      behavior: "smooth",
    });
  }, [value, metas, showAll]);

  const practical = metas.filter((m) => m.group !== "argument");
  const argument = metas.filter((m) => m.group === "argument");
  const visible = showAll ? [...practical, ...argument] : practical;

  return (
    <div>
      <div
        ref={scroller}
        className="-mx-3 flex gap-2 overflow-x-auto px-3 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden"
      >
        {visible.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => onChange(m.id as GenreId)}
            aria-pressed={value === m.id}
            className={cn(
              "inline-flex h-10 shrink-0 items-center gap-1.5 rounded-[var(--radius-md)] border px-3.5 text-sm font-bold whitespace-nowrap transition-colors duration-150",
              value === m.id
                ? "border-primary bg-primary text-white"
                : "border-border bg-card text-muted-foreground hover:border-primary/40 hover:text-foreground"
            )}
          >
            <GenreIconBadge id={m.id} size="sm" className="-ml-1" />
            {m.name}
            {m.priority >= 9 ? (
              <span className={cn("rounded-[var(--radius-md)] px-1.5 text-[10px]", value === m.id ? "bg-white/25" : "bg-primary/15 text-primary")}>
                高频
              </span>
            ) : null}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setShowAll((v) => !v)}
        className="mt-2 text-xs font-bold text-muted-foreground underline-offset-2 hover:text-primary hover:underline"
      >
        {showAll ? "收起议论文" : `展开议论文（${argument.length} 种）`}
      </button>
    </div>
  );
}
