"use client";

import { Skeleton } from "@/components/ui/skeleton";

export function PageHead({ kicker, title, desc }: { kicker: string; title: string; desc: string }) {
  return (
    <div className="mb-5">
      <div className="text-xs font-extrabold uppercase tracking-wider text-primary">{kicker}</div>
      <h1 className="mt-0.5 text-[28px] font-black leading-tight sm:text-[32px]">{title}</h1>
      <p className="mt-1 max-w-[640px] text-sm leading-relaxed text-muted-foreground">{desc}</p>
    </div>
  );
}

export function Loading() {
  return (
    <div className="mt-4 space-y-3">
      <Skeleton className="h-28 w-full rounded-2xl" />
      <Skeleton className="h-64 w-full rounded-2xl" />
    </div>
  );
}
