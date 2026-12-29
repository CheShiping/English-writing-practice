"use client";

import { AlertCircle, CheckCircle2, Loader2, RefreshCw, Sparkles } from "lucide-react";
import { RUBRIC_TO_25, type GradeResult } from "@/lib/ai/types";
import { cn } from "@/lib/utils";

const LEVEL_LABEL: Record<number, string> = {
  1: "14 分档",
  2: "11 分档",
  3: "8 分档",
  4: "5 分档",
  5: "2 分档",
};

const STATUS_STYLE = {
  hit: "border-[#4fc3a1] bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]",
  partial: "border-[#f5c06a] bg-[#fff1d6] text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]",
  miss: "border-[#f2a6a6] bg-[#ffe9e3] text-[#b3414f] dark:bg-[#4a2a30] dark:text-[#ffb3ba]",
};

const STATUS_TEXT = { hit: "写到", partial: "部分", miss: "漏写" };

/** AI 评分结果：25 分制细则得分、亮点标绿、问题标红并给建议。 */
export function AiGradePanel({
  result,
  busy = false,
  onRetry,
}: {
  result: GradeResult;
  busy?: boolean;
  onRetry?: () => void;
}) {
  const goods = (result.highlights ?? []).filter((h) => h.tone === "good");
  const bads = (result.highlights ?? []).filter((h) => h.tone === "bad");
  const level = result.rubricLevel ?? 3;
  const scale = RUBRIC_TO_25[level] ?? 14;

  return (
    <div className="surface p-5" data-testid="ai-grade-panel">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 text-lg font-black">
          <Sparkles className="size-4 text-primary" /> AI 评分 · 四川专升本 25 分制
        </h2>
        {onRetry ? (
          <button
            type="button"
            onClick={onRetry}
            disabled={busy}
            className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] bg-muted px-3 text-xs font-bold text-muted-foreground hover:text-foreground disabled:opacity-60"
          >
            {busy ? <Loader2 className="size-3.5 animate-spin" /> : <RefreshCw className="size-3.5" />}
            重新评分
          </button>
        ) : null}
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-4 rounded-2xl bg-muted p-4">
        <div>
          <div className="text-xs font-bold text-muted-foreground">得分</div>
          <div className="flex items-baseline gap-1" data-testid="ai-grade-score">
            <span className="font-mono text-4xl font-black text-primary">{result.score}</span>
            <span className="text-sm font-bold text-muted-foreground">/ 25</span>
          </div>
        </div>
        <div className="border-l border-border pl-4 text-xs leading-relaxed text-muted-foreground">
          <div className="font-bold text-foreground">
            {LEVEL_LABEL[level]}
            {result.rubricScore !== undefined ? ` · 细则原始分 ${result.rubricScore}/14` : ""}
          </div>
          <div>按细则换算：{LEVEL_LABEL[level]} → {scale} 分，加减分与字数扣分已计入</div>
        </div>
      </div>

      {result.verdict ? <p className="mt-3 text-sm leading-relaxed">{result.verdict}</p> : null}

      {result.breakdown ? (
        <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
          {([
            ["格式", result.breakdown.format],
            ["内容", result.breakdown.content],
            ["表达", result.breakdown.expression],
            ["语言", result.breakdown.language],
          ] as const).map(([label, val]) => (
            <div key={label} className="rounded-xl bg-muted/70 px-3 py-2">
              <span className="font-black">{label}</span>
              <span className="ml-1.5 text-muted-foreground">{val || "—"}</span>
            </div>
          ))}
        </div>
      ) : null}

      {goods.length ? (
        <div className="mt-4" data-testid="grade-good">
          <h3 className="flex items-center gap-1.5 text-sm font-black text-[#15755a] dark:text-[#8fe0c2]">
            <CheckCircle2 className="size-4" /> 写得好的点（{goods.length}）
          </h3>
          <ul className="mt-2 space-y-2">
            {goods.map((h, i) => (
              <li key={i} className="rounded-xl border border-[#4fc3a1] bg-[#e0f5ec] px-3 py-2 text-xs dark:bg-[#1f3d33]">
                <p className="en-text font-bold text-[#15755a] dark:text-[#8fe0c2]">“{h.quote}”</p>
                <p className="mt-1 text-[#15755a]/90 dark:text-[#8fe0c2]/90">{h.comment}</p>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {bads.length ? (
        <div className="mt-4" data-testid="grade-bad">
          <h3 className="flex items-center gap-1.5 text-sm font-black text-[#b3414f] dark:text-[#ffb3ba]">
            <AlertCircle className="size-4" /> 需要改进的点（{bads.length}）
          </h3>
          <ul className="mt-2 space-y-2">
            {bads.map((h, i) => (
              <li key={i} className="rounded-xl border border-[#f2a6a6] bg-[#ffe9e3] px-3 py-2 text-xs text-[#b3414f] dark:bg-[#4a2a30] dark:text-[#ffb3ba]">
                <p className="en-text font-bold">“{h.quote}”</p>
                <p className="mt-1">{h.comment}</p>
                {h.suggestion ? <p className="mt-1 font-bold">建议：{h.suggestion}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {result.points.length ? (
        <div className="mt-4">
          <h3 className="text-sm font-black">要点逐条核对</h3>
          <ul className="mt-2 space-y-1.5">
            {result.points.map((p, i) => (
              <li key={i} className={cn("flex items-start gap-2 rounded-xl border px-3 py-2 text-xs", STATUS_STYLE[p.status])}>
                <span className="shrink-0 font-black">{STATUS_TEXT[p.status]}</span>
                <span className="min-w-0">
                  <span className="font-bold">{p.point}</span>
                  {p.comment ? <span className="ml-1.5 opacity-90">{p.comment}</span> : null}
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}

      {result.suggest ? (
        <div className="mt-4 rounded-2xl bg-primary/10 px-4 py-3 text-xs leading-relaxed">
          <span className="font-black text-primary">提分建议：</span>
          {result.suggest}
        </div>
      ) : null}
    </div>
  );
}
