"use client";

import { useEffect, useState } from "react";
import { Check, Cpu, Loader2, Save, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { STORAGE_KEYS, readStorage, writeStorage } from "@/lib/storage";
import { getJson, postJson } from "@/lib/ai/api";
import { cn } from "@/lib/utils";
import { toast } from "sonner";

export interface AiProvider {
  baseUrl: string;
  model: string;
  apiKey: string;
}

interface Health {
  configured: boolean;
  hasServerKey: boolean;
  overridden: boolean;
}

/**
 * AI service settings.
 *
 * The provider config lives only in this browser's localStorage — it is sent with
 * each request so the server can forward it, but it is never stored server-side
 * and never written into the repo. Leave it blank to use the deployment's own
 * configuration.
 */
export function AiSettings() {
  const [provider, setProvider] = useState<AiProvider>({ baseUrl: "", model: "", apiKey: "" });
  const [health, setHealth] = useState<Health | null>(null);
  const [checking, setChecking] = useState(false);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const saved = readStorage<Partial<AiProvider>>(STORAGE_KEYS.aiProvider, {});
    setProvider({
      baseUrl: saved.baseUrl ?? "",
      model: saved.model ?? "",
      apiKey: saved.apiKey ?? "",
    });
    setLoaded(true);
    getJson<Health>("/api/ai/health").then(setHealth).catch(() => setHealth(null));
  }, []);

  const save = () => {
    const clean: AiProvider = {
      baseUrl: provider.baseUrl.trim(),
      model: provider.model.trim(),
      apiKey: provider.apiKey.trim(),
    };
    writeStorage(STORAGE_KEYS.aiProvider, clean);
    setProvider(clean);
    toast.success("已保存到本机浏览器");
    refresh();
  };

  const clear = () => {
    writeStorage(STORAGE_KEYS.aiProvider, { baseUrl: "", model: "", apiKey: "" });
    setProvider({ baseUrl: "", model: "", apiKey: "" });
    toast.message("已清除本机配置，改用部署方的默认配置");
    refresh();
  };

  const refresh = async () => {
    setChecking(true);
    try {
      const h = await getJson<Health>("/api/ai/health");
      setHealth(h);
    } catch {
      setHealth(null);
    } finally {
      setChecking(false);
    }
  };

  /** Probe the real model with a tiny request so "可用" means actually usable. */
  const test = async () => {
    setChecking(true);
    try {
      const r = await postJson<{ score: number }>("/api/ai/grade", {
        title: "连通性测试",
        keyPoints: ["写出任意一句英文"],
        userAnswer: "This is a connection test.",
        provider: provider.baseUrl || provider.model || provider.apiKey ? provider : undefined,
      });
      setHealth({ configured: true, hasServerKey: true, overridden: Boolean(provider.baseUrl) });
      toast.success(`模型可用，测试返回 ${r.score} 分`);
    } catch (e) {
      toast.error(e instanceof Error ? e.message : "测试失败");
    } finally {
      setChecking(false);
    }
  };

  const useCustom = Boolean(provider.baseUrl || provider.model || provider.apiKey);

  return (
    <section className="surface p-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <Cpu className="size-4 text-primary" />
          <h2 className="text-base font-black">AI 服务</h2>
          {health ? (
            <span
              className={cn(
                "chip",
                health.configured
                  ? "bg-[#e0f5ec] text-[#15755a] dark:bg-[#1f3d33] dark:text-[#8fe0c2]"
                  : "bg-[#fff1d6] text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]",
              )}
            >
              {health.configured ? "可用" : "未配置"}
            </span>
          ) : null}
          {health?.overridden ? <span className="chip chip-role">本机自填</span> : null}
        </div>
        <Button size="sm" variant="outline" className="rounded-[var(--radius-md)]" onClick={test} disabled={checking}>
          {checking ? <Loader2 className="size-3.5 animate-spin" /> : <Check className="size-3.5" />}
          测试连接
        </Button>
      </div>

      <p className="mt-2 text-xs leading-relaxed text-muted-foreground">
        任何 OpenAI 兼容的 Chat Completions 服务都行（DeepSeek、通义、Kimi、智谱等）。填了就用你填的；
        留空就用站点部署方的默认配置。配置只存在本机浏览器，不写进仓库、不上传服务器。
      </p>

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <label className="block">
          <span className="text-xs font-extrabold text-muted-foreground">Base URL</span>
          <Input
            value={provider.baseUrl}
            onChange={(e) => setProvider((p) => ({ ...p, baseUrl: e.target.value }))}
            placeholder="https://api.deepseek.com/v1"
            className="mt-1 h-10 rounded-xl"
            spellCheck={false}
          />
        </label>
        <label className="block">
          <span className="text-xs font-extrabold text-muted-foreground">模型</span>
          <Input
            value={provider.model}
            onChange={(e) => setProvider((p) => ({ ...p, model: e.target.value }))}
            placeholder="deepseek-chat"
            className="mt-1 h-10 rounded-xl"
            spellCheck={false}
          />
        </label>
        <label className="block sm:col-span-2">
          <span className="text-xs font-extrabold text-muted-foreground">API Key</span>
          <Input
            type="password"
            value={provider.apiKey}
            onChange={(e) => setProvider((p) => ({ ...p, apiKey: e.target.value }))}
            placeholder="sk-…"
            className="mt-1 h-10 rounded-xl"
            spellCheck={false}
          />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button onClick={save} className="h-10 rounded-[var(--radius-md)] px-5">
          <Save className="size-4" /> 保存
        </Button>
        {useCustom ? (
          <Button onClick={clear} variant="outline" className="h-10 rounded-[var(--radius-md)] bg-card px-5">
            <X className="size-4" /> 清除本机配置
          </Button>
        ) : null}
      </div>

      {loaded && !useCustom && health && !health.configured ? (
        <div className="mt-4 rounded-2xl bg-[#fff1d6] px-4 py-3 text-sm text-[#7a5a12] dark:bg-[#3b3220] dark:text-[#ffd67a]">
          还没有可用的模型服务。填上面的三项，或者让部署方在环境变量里配置
          LLM_BASE_URL / LLM_API_KEY / LLM_MODEL。
        </div>
      ) : null}
    </section>
  );
}
