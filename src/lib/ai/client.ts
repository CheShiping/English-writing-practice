/**
 * OpenAI-compatible Chat Completions client.
 *
 * The server keeps the key; the browser may override base URL / model / key for a
 * one-off call (stored in localStorage only). Server-side defaults are never
 * echoed back to the client.
 */

export interface ChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface ChatOptions {
  baseUrl: string;
  apiKey: string;
  model: string;
  messages: ChatMessage[];
  temperature?: number;
  maxTokens?: number;
  /** Ask the provider for a JSON object; providers that reject it still work. */
  json?: boolean;
}

export class AiError extends Error {
  constructor(
    message: string,
    readonly status?: number,
    readonly hint?: string,
  ) {
    super(message);
    this.name = "AiError";
  }
}

export interface ResolvedProvider {
  baseUrl: string;
  apiKey: string;
  model: string;
  overridden: boolean;
}

export function resolveProvider(override?: ProviderOverride): ResolvedProvider {
  const envBase = (process.env.LLM_BASE_URL ?? "").trim();
  const envKey = (process.env.LLM_API_KEY ?? "").trim();
  const envModel = (process.env.LLM_MODEL ?? "").trim();

  const baseUrl = (override?.baseUrl ?? envBase).trim();
  const apiKey = (override?.apiKey ?? envKey).trim();
  const model = (override?.model ?? envModel).trim();

  const overridden = Boolean(
    (override?.baseUrl && override.baseUrl.trim() !== envBase) ||
      (override?.model && override.model.trim() !== envModel) ||
      (override?.apiKey && override.apiKey.trim() !== envKey),
  );

  return { baseUrl, apiKey, model, overridden };
}

export function providerConfigured(p: ResolvedProvider): boolean {
  return Boolean(p.baseUrl && p.apiKey && p.model);
}

export interface ProviderOverride {
  baseUrl?: string;
  model?: string;
  apiKey?: string;
}

/**
 * Outbound access: direct first. When the network layer fails and the environment
 * exposes a proxy, retry through it. Sandboxes and corporate networks make direct
 * calls flaky, so one failed attempt does not mean the provider is down.
 */
let proxyAgentPromise: Promise<unknown> | null = null;

async function getProxyAgent() {
  if (!proxyAgentPromise) {
    proxyAgentPromise = (async () => {
      const proxy = process.env.HTTPS_PROXY || process.env.HTTP_PROXY;
      if (!proxy) return null;
      try {
        const { ProxyAgent } = await import("undici");
        return new ProxyAgent(proxy);
      } catch {
        // undici is not installed — fall back to direct only.
        return null;
      }
    })();
  }
  return (await proxyAgentPromise) as { dispatch?: unknown } | null;
}

interface FetchResult {
  ok: boolean;
  status: number;
  text: string;
}

async function rawFetch(
  url: string,
  init: RequestInit,
  viaProxy: boolean,
): Promise<FetchResult> {
  let res: Response;
  if (viaProxy) {
    const agent = await getProxyAgent();
    if (!agent) throw new Error("没有可用的代理");
    const { fetch: undiciFetch } = await import("undici");
    res = (await undiciFetch(url, { ...init, dispatcher: agent } as never)) as unknown as Response;
  } else {
    res = await fetch(url, init);
  }
  const text = await res.text();
  return { ok: res.ok, status: res.status, text };
}

export async function chatCompletion(opts: ChatOptions): Promise<string> {
  const endpoint = `${opts.baseUrl.replace(/\/+$/, "")}/chat/completions`;
  const body: Record<string, unknown> = {
    model: opts.model,
    messages: opts.messages,
    temperature: opts.temperature ?? 0.7,
  };
  if (opts.maxTokens) body.max_tokens = opts.maxTokens;
  if (opts.json) body.response_format = { type: "json_object" };

  const init: RequestInit = {
    method: "POST",
    headers: {
      "content-type": "application/json",
      authorization: `Bearer ${opts.apiKey}`,
    },
    body: JSON.stringify(body),
  };

  // Direct → proxy → direct: three chances.
  let result: FetchResult | null = null;
  let lastError: unknown = null;

  for (const viaProxy of [false, true, false]) {
    try {
      result = await rawFetch(endpoint, init, viaProxy);
      lastError = null;
      if (result.ok || result.status < 500) break;
    } catch (e) {
      lastError = e;
    }
  }

  if (!result) {
    throw new AiError(
      `无法连接模型服务：${lastError instanceof Error ? lastError.message : String(lastError)}`,
      undefined,
      "检查 LLM_BASE_URL 是否可访问；直连与代理都试过了，可能是网络抖动，稍后重试",
    );
  }

  if (!result.ok) {
    throw new AiError(
      `模型服务返回 ${result.status}`,
      result.status,
      result.text.slice(0, 300) || undefined,
    );
  }

  let data: { choices?: { message?: { content?: string } }[]; error?: { message?: string } };
  try {
    data = JSON.parse(result.text) as typeof data;
  } catch {
    throw new AiError("模型服务返回的不是 JSON", result.status, result.text.slice(0, 200));
  }
  if (data.error?.message) throw new AiError(data.error.message, result.status);
  const content = data.choices?.[0]?.message?.content;
  if (!content) throw new AiError("模型没有返回内容", result.status);
  return content;
}

/** Pull the JSON payload out of a model reply. */
export function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start >= 0 && end > start) {
      return JSON.parse(trimmed.slice(start, end + 1));
    }
    throw new AiError("模型输出不是合法 JSON", undefined, trimmed.slice(0, 200));
  }
}
