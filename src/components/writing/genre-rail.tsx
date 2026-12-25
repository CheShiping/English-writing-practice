"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import type { GenreData } from "@/lib/writing";

const AUTO_INTERVAL = 2600;

/**
 * Full-size genre cards on a horizontally auto-advancing rail (ping-pong left/right).
 * Cards never shrink to fit a grid; the rail keeps moving smoothly and hands control
 * back to the user on hover, touch, keyboard focus, or via the pause button.
 */
export function GenreRail({ genres }: { genres: GenreData[] }) {
  const router = useRouter();
  const rail = useRef<HTMLDivElement>(null);
  const dir = useRef<1 | -1>(1);
  const interactive = useRef(false);
  const [auto, setAuto] = useState(true);
  const [edges, setEdges] = useState({ left: false, right: false });

  const updateEdges = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  const cardStep = useCallback(() => {
    const card = rail.current?.querySelector<HTMLElement>("[data-card]");
    return card ? card.offsetWidth + 12 : 252;
  }, []);

  const slide = useCallback(
    (direction: -1 | 1) => {
      const el = rail.current;
      if (!el) return;
      const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      el.scrollBy({ left: direction * cardStep(), behavior: reduce ? "auto" : "smooth" });
    },
    [cardStep]
  );

  // Auto ping-pong: slide one card at a time, reverse at each end.
  useEffect(() => {
    if (!auto || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const id = window.setInterval(() => {
      const el = rail.current;
      if (!el || interactive.current || document.hidden) return;
      const max = el.scrollWidth - el.clientWidth;
      if (max <= 4) return;
      if (dir.current === 1 && el.scrollLeft >= max - 4) dir.current = -1;
      else if (dir.current === -1 && el.scrollLeft <= 4) dir.current = 1;
      slide(dir.current);
    }, AUTO_INTERVAL);
    return () => window.clearInterval(id);
  }, [auto, slide]);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setAuto(false);
    updateEdges();
    const el = rail.current;
    el?.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges);
    return () => {
      el?.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
    };
  }, [genres.length, updateEdges]);

  const nudge = (direction: -1 | 1) => {
    dir.current = direction;
    slide(direction);
  };

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-primary">练什么</div>
          <h2 className="mt-0.5 text-2xl font-black sm:text-[28px]">10 种应用文，按四川考频排序</h2>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            onClick={() => nudge(-1)}
            disabled={!edges.left}
            aria-label="向左滑动查看应用文类型"
            className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors duration-150 hover:bg-secondary disabled:opacity-35"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => nudge(1)}
            disabled={!edges.right}
            aria-label="向右滑动查看应用文类型"
            className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors duration-150 hover:bg-secondary disabled:opacity-35"
          >
            <ChevronRight className="size-4" />
          </button>
        </div>
      </div>

      <div
        ref={rail}
        role="region"
        aria-label="应用文类型，自动左右滑动，也可手动滑动"
        onMouseEnter={() => { interactive.current = true; }}
        onMouseLeave={() => { interactive.current = false; }}
        onPointerDown={() => { interactive.current = true; }}
        onPointerUp={() => { interactive.current = false; }}
        onPointerCancel={() => { interactive.current = false; }}
        onFocusCapture={() => { interactive.current = true; }}
        onBlurCapture={() => { interactive.current = false; }}
        className="genre-rail -mx-3 flex gap-3 overflow-x-auto px-3 pb-1"
      >
        {genres.map((g) => (
          <button
            key={g.meta.id}
            data-card
            type="button"
            onClick={() => router.push(`/memorize?genre=${g.meta.id}`)}
            className="surface-flat w-[240px] shrink-0 snap-start p-4 text-left transition-colors duration-150 ease-out hover:border-primary/50 hover:bg-secondary/40"
          >
            <div className="flex items-center justify-between">
              <span className="text-2xl">{g.meta.emoji}</span>
              {g.meta.priority >= 9 ? (
                <span className="chip bg-primary/15 text-primary">高频</span>
              ) : null}
            </div>
            <div className="mt-2 text-[15px] font-extrabold">{g.meta.name}</div>
            <div className="mt-0.5 text-xs text-muted-foreground">
              {g.templates.length} 个模板 · {g.prompts.length} 道题
            </div>
          </button>
        ))}
      </div>

      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>↔ {auto ? "自动左右滑动，也可手动滑动或点卡片" : "已暂停自动滑动，可手动滑动或点卡片"}</span>
        <button
          type="button"
          onClick={() => setAuto((v) => !v)}
          aria-pressed={auto}
          aria-label={auto ? "暂停自动滑动" : "继续自动滑动"}
          className="inline-flex h-8 shrink-0 items-center gap-1 rounded-full bg-muted px-3 font-bold text-muted-foreground transition-colors hover:text-foreground"
        >
          {auto ? <Pause className="size-3" /> : <Play className="size-3" />}
          {auto ? "暂停" : "继续"}
        </button>
      </div>
    </>
  );
}
