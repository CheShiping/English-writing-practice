"use client";

import { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { BookOpen, Languages, PencilLine } from "lucide-react";
import { RoleChip } from "@/components/writing/role-chip";
import { GenreSwitcher } from "@/components/writing/genre-switcher";
import { GenreIconBadge } from "@/components/writing/genre-icon";
import { Loading, PageHead } from "@/components/writing/page-head";
import { StructureView } from "@/components/writing/structure-view";
import { FillView } from "@/components/writing/fill-view";
import { FlashView } from "@/components/writing/flash-view";
import { fetchGenre } from "@/lib/writing";
import type { GenreData, GenreId } from "@/lib/writing";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

type Mode = "structure" | "fill" | "flash";

const MODES: { id: Mode; label: string; icon: React.ReactNode }[] = [
  { id: "structure", label: "结构拆解", icon: <BookOpen className="size-4" /> },
  { id: "fill", label: "挖空填词", icon: <PencilLine className="size-4" /> },
  { id: "flash", label: "好词好句闪卡", icon: <Languages className="size-4" /> },
];

export default function MemorizePage() {
  return (
    <Suspense fallback={null}>
      <MemorizeInner />
    </Suspense>
  );
}

function MemorizeInner() {
  const params = useSearchParams();
  const initial = (params.get("genre") as GenreId | null) ?? "invitation";
  const [genreId, setGenreId] = useState<GenreId>(initial);
  const [genre, setGenre] = useState<GenreData | null>(null);
  const [mode, setMode] = useState<Mode>("structure");

  useEffect(() => {
    const g = params.get("genre");
    if (g) setGenreId(g as GenreId);
  }, [params]);

  useEffect(() => {
    setGenre(null);
    fetchGenre(genreId)
      .then(setGenre)
      .catch(() => toast.error("加载失败，请刷新重试"));
  }, [genreId]);

  return (
    <main className="relative z-10 mx-auto w-full max-w-[1180px] px-3 pb-24 pt-6 sm:px-6 sm:pt-8">
      <PageHead
        kicker="第 1 步 · 记"
        title="背模板"
        desc="先看清每段在干什么，再挖空填词把句型记牢，最后用闪卡过一遍话题词。"
      />

      <GenreSwitcher value={genreId} onChange={setGenreId} />

      {!genre ? (
        <Loading />
      ) : (
        <>
          <section className="surface mt-4 p-5">
            <div className="flex flex-wrap items-start justify-between gap-4">
              <div className="min-w-0">
                <h2 className="flex flex-wrap items-center gap-2 text-2xl font-black">
                  <GenreIconBadge id={genre.meta.id} />
                  {genre.meta.name}
                  <span className="text-sm font-bold text-muted-foreground">{genre.meta.englishName}</span>
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  <b className="text-foreground">识别特征：</b>
                  {genre.meta.cue}
                </p>
              </div>
              <div className="flex flex-wrap gap-2">
                {genre.prompts.some((p) => p.isSichuanReal) ? (
                  <span className="chip bg-primary text-white">四川真题考过</span>
                ) : null}
                <span className="chip chip-role">{genre.templates.length} 个模板</span>
              </div>
            </div>

            <div className="mt-4 grid gap-4 md:grid-cols-2">
              <div>
                <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">段落骨架</h3>
                <ol className="space-y-1.5">
                  {genre.meta.structure.map((s) => (
                    <li key={s.label} className="flex gap-2 text-sm">
                      <span className="shrink-0 font-bold text-primary">{s.label}</span>
                      <span className="text-foreground/90">{s.desc}</span>
                    </li>
                  ))}
                </ol>
              </div>
              <div>
                <h3 className="mb-2 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">老师强调</h3>
                <ul className="list-disc space-y-1 pl-4 text-sm">
                  {genre.meta.tips.map((t) => (
                    <li key={t}>{t}</li>
                  ))}
                </ul>
                {genre.meta.examHistory.length ? (
                  <>
                    <h3 className="mb-2 mt-4 text-xs font-extrabold uppercase tracking-wider text-muted-foreground">考情</h3>
                    <div className="flex flex-wrap gap-2">
                      {genre.meta.examHistory.map((h) => (
                        <span key={h} className="chip bg-muted text-muted-foreground">
                          {h}
                        </span>
                      ))}
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </section>

          <div className="mt-6 flex flex-wrap gap-2" role="tablist" aria-label="练习方式">
            {MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                role="tab"
                aria-selected={mode === m.id}
                onClick={() => setMode(m.id)}
                className={cn(
                  "inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] px-4 text-sm font-bold transition-colors duration-150",
                  mode === m.id ? "bg-primary text-white" : "bg-card text-muted-foreground shadow-soft hover:text-foreground"
                )}
              >
                {m.icon}
                {m.label}
              </button>
            ))}
          </div>

          <div key={`${genreId}-${mode}`} className="fade-in mt-4">
            {mode === "structure" ? <StructureView genre={genre} /> : null}
            {mode === "fill" ? <FillView genre={genre} /> : null}
            {mode === "flash" ? <FlashView genre={genre} /> : null}
          </div>
        </>
      )}
    </main>
  );
}
