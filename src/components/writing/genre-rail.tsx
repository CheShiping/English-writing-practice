"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { GenreData } from "@/lib/writing";

/**
 * Horizontal, snap-aligned rail of practical-writing genres on phones/tablets;
 * a 5-column grid on desktop. Arrow buttons scroll by exactly one card with smooth
 * behaviour, and the disabled state reflects the real scroll position.
 */
export function GenreRail({ genres }: { genres: GenreData[] }) {
  const router = useRouter();
  const rail = useRef<HTMLDivElement>(null);
  const [edges, setEdges] = useState({ left: false, right: false });

  const updateEdges = useCallback(() => {
    const el = rail.current;
    if (!el) return;
    const left = el.scrollLeft > 4;
    const right = el.scrollLeft + el.clientWidth < el.scrollWidth - 4;
    setEdges((prev) => (prev.left === left && prev.right === right ? prev : { left, right }));
  }, []);

  useEffect(() => {
    updateEdges();
    const el = rail.current;
    el?.addEventListener("scroll", updateEdges, { passive: true });
    window.addEventListener("resize", updateEdges);
    return () => {
      el?.removeEventListener("scroll", updateEdges);
      window.removeEventListener("resize", updateEdges);
    };
  }, [genres.length, updateEdges]);

  const slide = (dir: -1 | 1) => {
    const el = rail.current;
    if (!el) return;
    const card = el.querySelector<HTMLElement>("[data-card]");
    const step = card ? card.offsetWidth + 12 : 180;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    el.scrollBy({ left: dir * step, behavior: reduce ? "auto" : "smooth" });
  };

  return (
    <>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <div className="text-xs font-extrabold uppercase tracking-wider text-primary">练什么</div>
          <h2 className="mt-0.5 text-2xl font-black sm:text-[28px]">10 种应用文，按四川考频排序</h2>
        </div>
        <div className="flex shrink-0 items-center gap-1.5 lg:hidden">
          <button
            type="button"
            onClick={() => slide(-1)}
            disabled={!edges.left}
            aria-label="向左滑动查看应用文类型"
            className="inline-flex size-9 items-center justify-center rounded-full border border-border bg-card text-foreground transition-colors duration-150 hover:bg-secondary disabled:opacity-35"
          >
            <ChevronLeft className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => slide(1)}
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
        aria-label="应用文类型，可左右滑动"
        className="genre-rail -mx-3 flex gap-3 overflow-x-auto px-3 pb-1 lg:mx-0 lg:grid lg:grid-cols-5 lg:overflow-visible lg:px-0 lg:pb-0"
      >
        {genres.map((g) => (
          <button
            key={g.meta.id}
            data-card
            type="button"
            onClick={() => router.push(`/memorize?genre=${g.meta.id}`)}
            className="surface-flat w-[calc(50%-6px)] shrink-0 snap-start p-4 text-left transition-all duration-150 ease-out hover:border-primary/50 hover:bg-secondary/40 sm:w-[calc(33.333%-8px)] lg:w-auto"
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

      <p className="mt-2 text-xs text-muted-foreground lg:hidden">
        <span className="mr-1 inline-block">↔</span>左右滑动查看全部 10 种
      </p>
    </>
  );
}
