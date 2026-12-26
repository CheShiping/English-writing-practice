"use client";

import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { GenreIconBadge } from "@/components/writing/genre-icon";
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
 *
 * Hovering does NOT pause the rail (2026-12 request): the row keeps gliding and the card
 * under the cursor highlights itself via `.rail-card:hover`. Only a real drag pauses it,
 * otherwise the rail would fight the user's own finger / scrollbar.
 */
export function GenreRail({ genres }: { genres: GenreData[] }) {
  const router = useRouter();
  const dragging = useRef(false);
  // No visible pause control any more; motion is only switched off for users who asked the OS
  // for reduced motion.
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
        onPointerDown={() => { dragging.current = true; }}
        onPointerUp={() => { dragging.current = false; }}
        onPointerCancel={() => { dragging.current = false; }}
        onPointerLeave={() => { dragging.current = false; }}
      >
        <GlideRow items={firstRow} direction={-1} active={auto} dragging={dragging} onPick={(id) => router.push(`/memorize?genre=${id}`)} />
        <GlideRow items={secondRow} direction={1} active={auto} dragging={dragging} onPick={(id) => router.push(`/memorize?genre=${id}`)} />
      </div>
    </>
  );
}

function GlideRow({
  items,
  direction,
  active,
  dragging,
  onPick,
}: {
  items: GenreData[];
  direction: -1 | 1;
  active: boolean;
  dragging: React.RefObject<boolean>;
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
      // Hovering no longer pauses the rail; only an actual drag (scrollbar / touch pan) does.
      if (el && !dragging.current && !document.hidden) {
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
  }, [active, cycle, items.length, dragging]);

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
            className="rail-card surface-flat w-[240px] shrink-0 p-4 text-left"
          >
            <div className="flex items-center justify-between">
              <GenreIconBadge id={g.meta.id} />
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
