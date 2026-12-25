"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { Pause, Play } from "lucide-react";
import type { GenreData } from "@/lib/writing";

/** Continuous scroll speed in CSS px per 16.67ms frame (~54 px/s). */
const SPEED = 0.9;
const CARD_W = 240;
const GAP = 12;
const COPIES = 4;

/**
 * Two rows of five full-size genre cards, gliding continuously in opposite directions.
 * Each row repeats its five cards 4x and wraps scrollLeft by one 5-card cycle, so the
 * motion never stops and never hits an edge. No snap, no timed pauses.
 */
export function GenreRail({ genres }: { genres: GenreData[] }) {
  const router = useRouter();
  const interactive = useRef(false);
  const [auto, setAuto] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) setAuto(false);
  }, []);

  const firstRow = genres.slice(0, 5);
  const secondRow = genres.slice(5, 10);

  return (
    <>
      <div className="mb-3">
        <div className="text-xs font-extrabold uppercase tracking-wider text-primary">练什么</div>
        <h2 className="mt-0.5 text-2xl font-black sm:text-[28px]">10 种应用文，按四川考频排序</h2>
      </div>

      <div
        onMouseEnter={() => { interactive.current = true; }}
        onMouseLeave={() => { interactive.current = false; }}
        onPointerDown={() => { interactive.current = true; }}
        onPointerUp={() => { interactive.current = false; }}
        onPointerCancel={() => { interactive.current = false; }}
        onFocusCapture={() => { interactive.current = true; }}
        onBlurCapture={() => { interactive.current = false; }}
      >
        <GlideRow items={firstRow} direction={-1} active={auto} interactive={interactive} onPick={(id) => router.push(`/memorize?genre=${id}`)} />
        <GlideRow items={secondRow} direction={1} active={auto} interactive={interactive} onPick={(id) => router.push(`/memorize?genre=${id}`)} />
      </div>

      <div className="mt-2 flex items-center justify-between gap-3 text-xs text-muted-foreground">
        <span>↔ 两排自动左右平滑滑动，点卡片开始练</span>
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

function GlideRow({
  items,
  direction,
  active,
  interactive,
  onPick,
}: {
  items: GenreData[];
  direction: -1 | 1;
  active: boolean;
  interactive: React.RefObject<boolean>;
  onPick: (id: string) => void;
}) {
  const rail = useRef<HTMLDivElement>(null);
  const cycle = items.length * (CARD_W + GAP);

  useEffect(() => {
    const el = rail.current;
    if (!el || !items.length || cycle <= 0) return;
    // Start in the middle copy so both directions have room before wrapping.
    el.scrollLeft = cycle;
  }, [cycle, items.length]);

  useEffect(() => {
    // Never run the loop before data arrives: cycle would be 0 and modulo/wrapping would spin forever.
    if (!active || !items.length || cycle <= 0 || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    let last = performance.now();

    const tick = (now: number) => {
      const el = rail.current;
      const dt = Math.min(now - last, 64);
      last = now;
      if (el && !interactive.current && !document.hidden) {
        // Bring a user-dragged position back into [cycle, 2*cycle) with plain modulo — no while loops.
        const pos = cycle + (((el.scrollLeft % cycle) + cycle) % cycle);
        let next = pos + direction * SPEED * (dt / 16.67);
        if (next >= 2 * cycle) next -= cycle;
        else if (next < cycle) next += cycle;
        el.scrollLeft = next;
      }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [active, cycle, items.length]);

  const repeated = Array.from({ length: COPIES }, () => items).flat();

  return (
    <div
      ref={rail}
      role="region"
      aria-label={direction === -1 ? "应用文类型（上排，自动向左滑动）" : "应用文类型（下排，自动向右滑动）"}
      className="genre-rail -mx-3 mb-3 flex gap-3 overflow-x-auto px-3 pb-1 last:mb-0"
    >
      {repeated.map((g, idx) => {
        const duplicate = idx >= items.length;
        return (
          <button
            key={`${g.meta.id}-${idx}`}
            type="button"
            aria-hidden={duplicate || undefined}
            tabIndex={duplicate ? -1 : 0}
            onClick={() => onPick(g.meta.id)}
            className="surface-flat w-[240px] shrink-0 p-4 text-left transition-colors duration-150 ease-out hover:border-primary/50 hover:bg-secondary/40"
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
        );
      })}
    </div>
  );
}
