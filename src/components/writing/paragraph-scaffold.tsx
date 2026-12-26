"use client";

import { useMemo, useState } from "react";
import { Check, ChevronDown, Eye, Lightbulb, RotateCcw } from "lucide-react";
import { RoleChip } from "@/components/writing/role-chip";
import { buildScaffold, canCarry, essayParagraphOf, type PointPlan } from "@/lib/writing/scaffold";
import type { ModelEssay, PracticePrompt, WritingTemplate } from "@/lib/writing/types";
import { cn } from "@/lib/utils";

/**
 * 逐段套写 —— the paragraph-by-paragraph companion to the whole-essay 点选填空.
 *
 * Why it exists: the paper's outline has 2-3 content points, and the marking
 * checklist scores 「要点全部写到了」+「分点叙述（First / Second / Last）」.
 * The whole-essay drill only reaches the body when the template's fixed wording
 * happens to align with the model essay — which is not always the case, so the
 * middle paragraph silently got skipped in 6 genres.
 *
 * This view works from the outline instead: every requirement gets a frame, and
 * the learner writes the body content for that frame, then compares with the
 * model essay's own paragraph.
 */
export function ParagraphScaffold({
  prompt,
  essay,
  template,
}: {
  prompt: PracticePrompt;
  essay: ModelEssay;
  template: WritingTemplate;
}) {
  const scaffold = useMemo(() => buildScaffold(prompt, template), [prompt, template]);
  const carry = useMemo(() => canCarry(template, scaffold), [template, scaffold]);

  // Group the points by paragraph so the view reads like the essay itself.
  const paragraphs = useMemo(() => {
    const groups = new Map<number, PointPlan[]>();
    for (const p of scaffold.points) {
      const list = groups.get(p.paraIndex) ?? [];
      list.push(p);
      groups.set(p.paraIndex, list);
    }
    return [...groups.entries()]
      .map(([paraIndex, points]) => {
        const essayPara = essayParagraphOf(template, essay, paraIndex);
        return {
          paraIndex,
          points,
          role: template.paragraphs[paraIndex]?.role ?? "body",
          label: template.paragraphs[paraIndex]?.label ?? "",
          essayText: essayPara?.en ?? "",
          essayZh: essayPara?.zh ?? "",
        };
      })
      .sort((a, b) => a.paraIndex - b.paraIndex);
  }, [scaffold, template, essay]);

  const [answers, setAnswers] = useState<Record<number, string>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [showZh, setShowZh] = useState(false);
  const [open, setOpen] = useState<Record<number, boolean>>({});

  const totalPoints = scaffold.points.length;
  const filled = scaffold.points.filter((p) => (answers[p.index] ?? "").trim()).length;

  const reset = () => {
    setAnswers({});
    setRevealed({});
  };

  return (
    <section className="surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0">
          <h2 className="text-base font-black">逐段套写</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            提纲的每一条要点都要落进对应的段落。中间段按要点逐条写，每条用一个分点句套进去。
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <span className="chip chip-role">
            已写 {filled} / {totalPoints} 条要点
          </span>
          <button
            type="button"
            onClick={() => setShowZh((v) => !v)}
            aria-pressed={showZh}
            className={cn(
              "inline-flex h-8 items-center gap-1 rounded-[var(--radius-md)] px-3 text-xs font-bold transition-colors",
              showZh ? "bg-secondary text-secondary-foreground" : "bg-muted text-muted-foreground",
            )}
          >
            <Eye className="size-3.5" /> 中文
          </button>
          <button
            type="button"
            onClick={reset}
            className="inline-flex h-8 items-center gap-1 rounded-[var(--radius-md)] bg-muted px-3 text-xs font-bold text-muted-foreground hover:text-foreground"
          >
            <RotateCcw className="size-3.5" /> 重来
          </button>
        </div>
      </div>

      {!carry.ok ? (
        <div className="mt-3 rounded-2xl bg-[#fff1d6] px-4 py-3 text-sm leading-relaxed text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]">
          {carry.reason}
        </div>
      ) : null}

      <div className="mt-4 space-y-3">
        {paragraphs.map((para) => {
          const isOpen = open[para.paraIndex] !== false;
          return (
            <article key={para.paraIndex} className="rounded-2xl border border-border bg-background/60">
              <button
                type="button"
                onClick={() => setOpen((s) => ({ ...s, [para.paraIndex]: !isOpen }))}
                aria-expanded={isOpen}
                className="flex w-full flex-wrap items-center gap-2 px-4 py-3 text-left"
              >
                <span className="font-mono text-xs font-bold text-muted-foreground">
                  第 {para.paraIndex + 1} 段
                </span>
                <RoleChip role={para.role} />
                <span className="text-sm font-bold">{para.label}</span>
                <span className="chip chip-role">{para.points.length} 条要点</span>
                <ChevronDown
                  className={cn(
                    "ml-auto size-4 text-muted-foreground transition-transform duration-200",
                    isOpen ? "rotate-180" : "",
                  )}
                />
              </button>

              {isOpen ? (
                <div className="space-y-3 px-4 pb-4">
                  {para.points.map((p) => {
                    const value = answers[p.index] ?? "";
                    const done = value.trim().length > 0;
                    const show = revealed[p.index];
                    return (
                      <div key={p.index} className="rounded-2xl bg-muted/60 p-3">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-primary font-mono text-xs font-black text-white">
                            {p.index}
                          </span>
                          <span className="text-sm font-bold">{p.text}</span>
                          {done ? <Check className="size-4 text-[#15755a] dark:text-[#8fe0c2]" /> : null}
                        </div>

                        <div className="mt-2 rounded-xl bg-background px-3 py-2 font-mono text-[13px] text-foreground/90">
                          {p.frame}
                        </div>

                        <textarea
                          value={value}
                          onChange={(e) => setAnswers((s) => ({ ...s, [p.index]: e.target.value }))}
                          spellCheck={false}
                          rows={2}
                          placeholder="把这一条要点写成英文，套进上面的句型里……"
                          className="thin-scroll mt-2 w-full resize-none rounded-xl border border-input bg-background p-2.5 font-mono text-[13px] leading-relaxed outline-none transition-colors focus:border-primary"
                        />

                        <div className="mt-2 flex flex-wrap items-center gap-2">
                          <button
                            type="button"
                            onClick={() => setRevealed((s) => ({ ...s, [p.index]: !show }))}
                            className="inline-flex h-7 items-center gap-1 rounded-[var(--radius-md)] bg-muted px-3 text-xs font-bold text-muted-foreground hover:text-foreground"
                          >
                            <Lightbulb className="size-3.5" />
                            {show ? "收起范文" : "看这篇怎么写"}
                          </button>
                        </div>

                        {show && para.essayText ? (
                          <div className="pop-in mt-2 rounded-xl border border-border bg-background px-3 py-2">
                            <div className="text-[11px] font-extrabold uppercase tracking-wider text-muted-foreground">
                              范文这一段
                            </div>
                            <p className="en-text mt-1 text-[13px] leading-relaxed">{para.essayText}</p>
                            {showZh && para.essayZh ? (
                              <p className="mt-1 text-xs leading-relaxed text-muted-foreground">
                                {para.essayZh}
                              </p>
                            ) : null}
                          </div>
                        ) : null}
                      </div>
                    );
                  })}

                  {!para.points.length ? (
                    <p className="rounded-xl bg-muted px-3 py-2 text-xs text-muted-foreground">
                      这一段不承担提纲要点（称呼 / 落款 / 客套），按模板固定句写即可。
                    </p>
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>

      <p className="mt-4 text-xs text-muted-foreground">
        提示：中段每条要点前面加 First / Second / Last，就是合格线里的「分点叙述」。
      </p>
    </section>
  );
}
