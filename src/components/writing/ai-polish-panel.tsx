"use client";

import { useState } from "react";
import { ArrowRight, Check, Loader2, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/ai/api";
import { STORAGE_KEYS, readStorage } from "@/lib/storage";
import { countWords } from "@/lib/writing";
import { POLISH_KINDS, type PolishKind, type PolishResult } from "@/lib/ai/types";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

/**
 * AI 批改 —— 三件事分开做：
 *   扩展：平淡句 → 有内容的好句
 *   化简：绕口复杂句 → 读得懂的句子
 *   地道：中式表达 → 地道的英语
 *
 * 每次只做 learner 选的那一类，这样改完能立刻对照「我做的是哪一类」。
 */
export function AiPolishPanel({
  defaultText = "",
  genreLabel,
  wordLimit,
}: {
  defaultText?: string;
  genreLabel?: string;
  wordLimit?: string;
}) {
  const [text, setText] = useState(defaultText);
  const [kind, setKind] = useState<PolishKind>("expand");
  const [result, setResult] = useState<PolishResult | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async (k: PolishKind = kind) => {
    if (!text.trim()) {
      toast.error("先写点东西再批改");
      return;
    }
    setKind(k);
    setBusy(true);
    try {
      const provider = readStorage<{ baseUrl?: string; model?: string; apiKey?: string }>(
        STORAGE_KEYS.aiProvider,
        {},
      );
      const r = await postJson<PolishResult>("/api/ai/polish", {
        text,
        genreLabel,
        wordLimit,
        kind: k,
        provider: provider.baseUrl || provider.model || provider.apiKey ? provider : undefined,
      });
      setResult(r);
      toast.success(`${POLISH_KINDS.find((x) => x.id === k)?.label} 完成`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "批改失败");
    } finally {
      setBusy(false);
    }
  };

  const active = POLISH_KINDS.find((x) => x.id === kind);

  return (
    <section className="surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-black">
          <Wand2 className="size-4 text-primary" /> AI 批改
        </h2>
        <span className="text-xs text-muted-foreground">{active?.criterion}</span>
      </div>

      <p className="mt-1.5 text-xs text-muted-foreground">
        把一段作文粘进来，选一类让我改。三件事分开做，每一条都能看到原句、改后句和为什么改。
      </p>

      <div className="mt-3 flex flex-wrap gap-2" role="tablist" aria-label="批改类型">
        {POLISH_KINDS.map((k) => (
          <button
            key={k.id}
            type="button"
            role="tab"
            aria-selected={kind === k.id}
            onClick={() => (result ? run(k.id) : setKind(k.id))}
            disabled={busy}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] px-4 text-sm font-bold transition-colors duration-150 disabled:opacity-60",
              kind === k.id
                ? "bg-primary text-white"
                : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            {k.label}
            <span className="text-[10px] font-semibold opacity-80">{k.hint}</span>
          </button>
        ))}
      </div>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        spellCheck={false}
        placeholder="把要改的句子或整段粘进来……"
        className="thin-scroll mt-3 h-[200px] w-full resize-none rounded-2xl border border-input bg-background p-3.5 font-mono text-[15px] leading-[1.9] outline-none transition-colors focus:border-primary"
      />

      <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
        <span className="text-xs text-muted-foreground">{countWords(text)} 词</span>
        <Button onClick={() => run()} disabled={busy} className="h-10 rounded-[var(--radius-md)] px-5">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          {active?.label}这段
        </Button>
      </div>

      {result ? (
        <div className="fade-in mt-4 space-y-4">
          {result.variants.length ? (
            <div>
              <div className="mb-2 text-sm font-black">
                改好的句子（{result.variants.length}）
              </div>
              <ul className="space-y-2">
                {result.variants.map((v, i) => (
                  <li key={i} className="rounded-2xl border border-border p-3">
                    <div className="space-y-1 text-sm leading-relaxed">
                      <div className="text-muted-foreground line-through">{v.original}</div>
                      <div className="flex items-start gap-1.5 font-bold">
                        <ArrowRight className="mt-1 size-3.5 shrink-0 text-primary" />
                        <span>{v.revised}</span>
                      </div>
                    </div>
                    {v.reason ? (
                      <div className="mt-1.5 text-xs text-muted-foreground">{v.reason}</div>
                    ) : null}
                    {v.frame ? (
                      <div className="mt-2 rounded-xl bg-accent/60 px-3 py-1.5 text-xs font-bold text-accent-foreground">
                        可套用：{v.frame}
                      </div>
                    ) : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {result.polished ? (
            <div>
              <div className="mb-2 text-sm font-black">改完的整段</div>
              <pre className="thin-scroll max-h-[240px] overflow-auto whitespace-pre-wrap rounded-2xl bg-[#e0f5ec] p-4 font-mono text-[13px] leading-relaxed text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]">
                {result.polished}
              </pre>
            </div>
          ) : null}

          {result.upgrades.length ? (
            <div>
              <div className="mb-2 text-sm font-black">可以套用的好词好句</div>
              <ul className="grid gap-2 sm:grid-cols-2">
                {result.upgrades.map((u, i) => (
                  <li key={i} className="rounded-2xl bg-accent/60 px-3 py-2.5">
                    <div className="text-sm font-bold text-accent-foreground">{u.en}</div>
                    {u.zh ? <div className="mt-0.5 text-xs text-muted-foreground">{u.zh}</div> : null}
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {result.notes ? (
            <div className="rounded-2xl bg-secondary/60 px-4 py-3 text-sm text-secondary-foreground">
              {result.notes}
            </div>
          ) : null}
        </div>
      ) : null}
    </section>
  );
}
