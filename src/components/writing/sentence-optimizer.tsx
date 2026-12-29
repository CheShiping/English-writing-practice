"use client";

import { useState } from "react";
import { ArrowRight, Loader2, Sparkles, Wand2 } from "lucide-react";
import { postJson } from "@/lib/ai/api";
import { STORAGE_KEYS, readStorage } from "@/lib/storage";
import { POLISH_KINDS, type PolishKind, type PolishResult } from "@/lib/ai/types";
import { splitParagraphs } from "@/lib/writing";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

/** Render the learner's essay and let them select any sentence for one-click AI polish. */
export function SentenceOptimizer({
  text,
  onReplace,
  genreLabel,
  wordLimit,
}: {
  text: string;
  onReplace?: (newText: string) => void;
  genreLabel?: string;
  wordLimit?: string;
}) {
  const [selected, setSelected] = useState("");
  const [kind, setKind] = useState<PolishKind>("expand");
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<PolishResult | null>(null);

  const capture = () => {
    const raw = window.getSelection()?.toString() ?? "";
    const picked = raw.replace(/\s+/g, " ").trim();
    if (picked.length >= 3 && /[A-Za-z]{2,}/.test(picked)) {
      setSelected(picked);
      setResult(null);
    }
  };

  const run = async (k: PolishKind = kind) => {
    if (!selected) return;
    setKind(k);
    setBusy(true);
    try {
      const provider = readStorage<{ baseUrl?: string; model?: string; apiKey?: string }>(
        STORAGE_KEYS.aiProvider,
        {},
      );
      const r = await postJson<PolishResult>("/api/ai/polish", {
        text: selected,
        genreLabel,
        wordLimit,
        kind: k,
        provider: provider.baseUrl || provider.model || provider.apiKey ? provider : undefined,
      });
      setResult(r);
      toast.success(`${POLISH_KINDS.find((x) => x.id === k)?.label} 完成`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "优化失败");
    } finally {
      setBusy(false);
    }
  };

  const revised = result?.variants[0]?.revised ?? result?.polished ?? "";
  const paragraphs = splitParagraphs(text);

  return (
    <div>
      <div
        onMouseUp={capture}
        onKeyUp={capture}
        className="thin-scroll max-h-[560px] select-text overflow-auto rounded-2xl bg-muted p-4 font-mono text-[13px] leading-relaxed"
        data-testid="essay-selectable"
      >
        {paragraphs.length ? (
          paragraphs.map((p, i) => <p key={i} className="mb-2 last:mb-0">{p}</p>)
        ) : (
          <p className="text-muted-foreground">（本次没有写下内容）</p>
        )}
      </div>

      {selected ? (
        <div className="pop-in mt-3 rounded-2xl border border-primary/30 bg-primary/5 p-3" data-testid="sentence-optimize-bar">
          <div className="text-xs font-bold">
            已选中：<span className="en-text text-primary">“{selected.slice(0, 120)}{selected.length > 120 ? "…" : ""}”</span>
          </div>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            {POLISH_KINDS.map((k) => (
              <button
                key={k.id}
                type="button"
                onClick={() => setKind(k.id)}
                className={cn(
                  "rounded-[var(--radius-md)] px-2.5 py-1 text-[11px] font-bold transition-colors",
                  kind === k.id ? "bg-primary text-white" : "bg-muted text-muted-foreground hover:text-foreground",
                )}
              >
                {k.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => run(kind)}
              disabled={busy}
              className="inline-flex h-8 items-center gap-1.5 rounded-[var(--radius-md)] bg-primary px-3 text-xs font-bold text-white hover:bg-primary/90 disabled:opacity-60"
              data-testid="sentence-optimize-btn"
            >
              {busy ? <Loader2 className="size-3.5 animate-spin" /> : <Wand2 className="size-3.5" />}
              AI 优化选中句
            </button>
            <button
              type="button"
              onClick={() => { setSelected(""); setResult(null); }}
              className="text-xs font-bold text-muted-foreground hover:text-foreground"
            >
              取消
            </button>
          </div>
          {result && revised ? (
            <div className="mt-3 rounded-xl bg-background p-3 text-xs" data-testid="sentence-optimize-result">
              <div className="flex items-center gap-1.5 font-black text-primary">
                <Sparkles className="size-3.5" /> 优化后
              </div>
              <p className="en-text mt-1.5 font-bold">{revised}</p>
              {result.variants[0]?.reason ? (
                <p className="mt-1 text-muted-foreground">{result.variants[0].reason}</p>
              ) : null}
              {onReplace && selected !== revised ? (
                <button
                  type="button"
                  onClick={() => {
                    onReplace(text.replace(selected, revised));
                    setSelected("");
                    setResult(null);
                    toast.success("已替换到作文");
                  }}
                  className="mt-2 inline-flex h-7 items-center gap-1 rounded-[var(--radius-md)] bg-secondary px-2.5 text-[11px] font-bold text-secondary-foreground hover:bg-secondary/70"
                >
                  <ArrowRight className="size-3" /> 替换到作文
                </button>
              ) : null}
            </div>
          ) : null}
        </div>
      ) : (
        <p className="mt-2 text-[11px] text-muted-foreground">选中作文中的任意一句，即可点「AI 优化选中句」逐句提分。</p>
      )}
    </div>
  );
}
