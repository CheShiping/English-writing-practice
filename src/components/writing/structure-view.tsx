"use client";

import { useState } from "react";
import { ChevronDown, Eye, EyeOff } from "lucide-react";
import { RoleChip } from "@/components/writing/role-chip";
import { hasBlank } from "@/lib/writing";
import type { GenreData, WritingTemplate } from "@/lib/writing";
import { cn } from "@/lib/utils";

/**
 * Structure view: pick a template, read it paragraph by paragraph.
 * Each paragraph shows its role chip, the English line, and (toggleable) the Chinese translation.
 */
export function StructureView({ genre, onPractice }: { genre: GenreData; onPractice?: (templateId: string) => void }) {
  const [tplId, setTplId] = useState(genre.templates[0].id);
  const [showZh, setShowZh] = useState(true);
  const [openAll, setOpenAll] = useState(true);

  const tpl = genre.templates.find((t) => t.id === tplId) ?? genre.templates[0];

  return (
    <div className="surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="-mx-1 flex max-w-full gap-2 overflow-x-auto px-1 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
          {genre.templates.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTplId(t.id)}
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
            onClick={() => setOpenAll((v) => !v)}
            className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-md)] bg-muted px-3 text-xs font-bold text-muted-foreground hover:text-foreground"
          >
            {openAll ? "全部收起" : "全部展开"}
          </button>
          <button
            type="button"
            onClick={() => setShowZh((v) => !v)}
            aria-pressed={showZh}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-[var(--radius-md)] px-3 text-xs font-bold transition-colors",
              showZh ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground"
            )}
          >
            {showZh ? <Eye className="size-3.5" /> : <EyeOff className="size-3.5" />}
            中文翻译
          </button>
        </div>
      </div>

      <p className="mt-3 text-xs text-muted-foreground">
        <b className="text-foreground">什么时候用：</b>{tpl.when}
      </p>

      <div className="mt-4 space-y-2">
        {tpl.paragraphs.map((p, i) => (
          <ParagraphCard key={`${tpl.id}-${i}`} para={p} index={i} showZh={showZh} open={openAll} onToggle={() => setOpenAll((v) => !v)} />
        ))}
      </div>

      {onPractice ? (
        <div className="mt-4 flex justify-end">
          <button
            type="button"
            onClick={() => onPractice(tpl.id)}
            className="inline-flex h-9 items-center rounded-[var(--radius-md)] bg-primary px-4 text-sm font-bold text-white hover:bg-primary/90"
          >
            用这个模板去挖空练习 →
          </button>
        </div>
      ) : null}
    </div>
  );
}

function ParagraphCard({
  para,
  index,
  showZh,
  open,
  onToggle,
}: {
  para: WritingTemplate["paragraphs"][number];
  index: number;
  showZh: boolean;
  open: boolean;
  onToggle: () => void;
}) {
  const [localOpen, setLocalOpen] = useState(true);
  const expanded = open && localOpen;
  const hasBlanks = para.lines.some((l) => hasBlank(l.en));

  return (
    <section className="rounded-2xl border border-border bg-background/60 p-4">
      <div className="flex flex-wrap items-center gap-2">
        <span className="font-mono text-xs font-bold text-muted-foreground">P{index + 1}</span>
        <RoleChip role={para.role} />
        <span className="text-sm font-bold">{para.label}</span>
        {hasBlanks ? <span className="chip bg-[#fff1d6] text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]">有可填空位</span> : null}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={expanded}
          className="ml-auto inline-flex h-7 items-center gap-1 rounded-[var(--radius-md)] px-2 text-xs font-bold text-muted-foreground hover:text-foreground"
        >
          {expanded ? "收起" : "展开"}
          <ChevronDown className={cn("size-3.5 transition-transform duration-200", expanded ? "rotate-180" : "")} />
        </button>
      </div>

      {expanded ? (
        <div className="mt-3 space-y-3">
          {para.lines.map((l, li) => (
            <div key={li}>
              <p className="en-text text-foreground">{l.en}</p>
              {showZh && l.zh ? <p className="mt-1 text-sm leading-relaxed text-muted-foreground">{l.zh}</p> : null}
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
