"use client";

import { useState } from "react";
import { ArrowRight, Loader2, Sparkles, Wand2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { postJson } from "@/lib/ai/api";
import { STORAGE_KEYS, readStorage } from "@/lib/storage";
import { countWords } from "@/lib/writing";
import type { PolishResult } from "@/lib/ai/service";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

const TYPE_LABEL: Record<PolishResult["changes"][number]["type"], string> = {
  expand: "扩展成好词好句",
  simplify: "化简复杂句",
  naturalize: "改地道表达",
  grammar: "改语法错误",
};

const TYPE_STYLE: Record<PolishResult["changes"][number]["type"], string> = {
  expand: "bg-[#e3f0ff] text-[#1f5ea8] dark:bg-[#1f3350] dark:text-[#a8d0ff]",
  simplify: "bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]",
  naturalize: "bg-[#fff1d6] text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]",
  grammar: "bg-[#ffe9e3] text-[#b3414f] dark:bg-[#4a2a30] dark:text-[#ffb3ba]",
};

/**
 * AI 批改：把学生作文里的平淡句子扩展成好词好句、把读不懂的复杂句化简、
 * 把不地道的表达改成地道说法，并给出可以直接套用的升级句型。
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
  const [result, setResult] = useState<PolishResult | null>(null);
  const [busy, setBusy] = useState(false);

  const run = async () => {
    if (!text.trim()) {
      toast.error("先写点东西再批改");
      return;
    }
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
        provider: provider.baseUrl || provider.model || provider.apiKey ? provider : undefined,
      });
      setResult(r);
      toast.success("批改完成");
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "批改失败");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-black">
          <Wand2 className="size-4 text-primary" /> AI 批改 · 好词好句
        </h2>
        <Button onClick={run} disabled={busy} className="h-10 rounded-full px-5">
          {busy ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          批改这段
        </Button>
      </div>
      <p className="mt-1.5 text-xs text-muted-foreground">
        扩展平淡句 · 化简复杂句 · 把不地道的说法改成地道表达 · 顺手改语法
      </p>

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        spellCheck={false}
        placeholder="把你写的一段作文粘进来，AI 会逐句给你改……"
        className="thin-scroll mt-3 h-[220px] w-full resize-none rounded-2xl border border-input bg-background p-3.5 font-mono text-[15px] leading-[1.9] outline-none transition-colors focus:border-primary"
      />

      {result ? (
        <div className="fade-in mt-4 space-y-4">
          <div>
            <div className="mb-2 flex items-center justify-between">
              <span className="text-sm font-black">润色后（{result.wordCount || countWords(result.polished)} 词）</span>
            </div>
            <pre className="thin-scroll max-h-[280px] overflow-auto whitespace-pre-wrap rounded-2xl bg-[#e0f5ec] p-4 font-mono text-[13px] leading-relaxed text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]">
              {result.polished}
            </pre>
          </div>

          {result.changes.length ? (
            <div>
              <div className="mb-2 text-sm font-black">逐句改动（{result.changes.length}）</div>
              <ul className="space-y-2">
                {result.changes.map((c, i) => (
                  <li key={i} className="rounded-2xl border border-border p-3">
                    <span className={cn("chip", TYPE_STYLE[c.type])}>{TYPE_LABEL[c.type]}</span>
                    <div className="mt-2 space-y-1 text-sm leading-relaxed">
                      <div className="text-muted-foreground line-through">{c.original}</div>
                      <div className="flex items-start gap-1.5 font-bold">
                        <ArrowRight className="mt-1 size-3.5 shrink-0 text-primary" />
                        <span>{c.revised}</span>
                      </div>
                    </div>
                    {c.reason ? <div className="mt-1.5 text-xs text-muted-foreground">{c.reason}</div> : null}
                  </li>
                ))}
              </ul>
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
