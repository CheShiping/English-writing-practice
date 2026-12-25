"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * Reveal a section with a short fade + 10px rise when it enters the viewport.
 *
 * Why: the site uses fast, restrained, state-driven motion (no bounce, no stagger).
 * The SSR HTML stays visible by default so the page never flashes blank without JS;
 * only off-screen sections are hidden until they scroll into view.
 */
export function Reveal({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !("IntersectionObserver" in window)) {
      return;
    }

    const inView = el.getBoundingClientRect().top < window.innerHeight - 24;
    if (inView) {
      el.classList.add("reveal-in");
      return;
    }

    el.classList.add("reveal-pending");
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.classList.remove("reveal-pending");
          el.classList.add("reveal-in");
          io.disconnect();
        }
      },
      { rootMargin: "0px 0px -32px 0px", threshold: 0.05 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <div ref={ref} className={className}>
      {children}
    </div>
  );
}
