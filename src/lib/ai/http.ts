/**
 * Shared helpers for the AI route handlers: response envelope, error mapping,
 * rate limiting and provider overrides.
 */

import { AiError, providerConfigured, resolveProvider, type ProviderOverride } from "./client";

export interface ApiEnvelope<T> {
  ok: boolean;
  data?: T;
  error?: string;
  hint?: string;
}

export function ok<T>(data: T): ApiEnvelope<T> {
  return { ok: true, data };
}

export function fail(message: string, hint?: string): ApiEnvelope<never> {
  return { ok: false, error: message, hint };
}

export class HttpError extends Error {
  constructor(
    message: string,
    readonly status = 500,
    readonly hint?: string,
  ) {
    super(message);
    this.name = "HttpError";
  }
}

/** Read the optional browser-supplied provider override out of the request body. */
export function overrideOf(body: unknown): ProviderOverride | undefined {
  const p = (body as { provider?: ProviderOverride } | null)?.provider;
  if (!p) return undefined;
  const out: ProviderOverride = {};
  if (typeof p.baseUrl === "string" && p.baseUrl.trim()) out.baseUrl = p.baseUrl.trim();
  if (typeof p.model === "string" && p.model.trim()) out.model = p.model.trim();
  if (typeof p.apiKey === "string" && p.apiKey.trim()) out.apiKey = p.apiKey.trim();
  return Object.keys(out).length ? out : undefined;
}

/** Single-IP sliding-window rate limit. */
const hits = new Map<string, number[]>();

export function allow(ip: string, limit: number): boolean {
  if (!limit || limit <= 0) return true;
  const now = Date.now();
  const windowStart = now - 60_000;
  const list = (hits.get(ip) ?? []).filter((t) => t > windowStart);
  if (list.length >= limit) {
    hits.set(ip, list);
    return false;
  }
  list.push(now);
  hits.set(ip, list);
  return true;
}

export const RATE_LIMIT_PER_MIN = Number(process.env.RATE_LIMIT_PER_MIN ?? 20);

export function clientIp(req: Request): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0]!.trim();
  return req.headers.get("x-real-ip") ?? "unknown";
}

/** Map an error to an HTTP status + envelope. Never leaks the server's key. */
export function toResponse(err: unknown): Response {
  if (err instanceof HttpError) {
    return Response.json(fail(err.message, err.hint), { status: err.status });
  }
  if (err instanceof AiError) {
    return Response.json(fail(err.message, err.hint), { status: 502 });
  }
  const message = err instanceof Error ? err.message : String(err);
  console.error("[ai] 未处理异常:", err);
  return Response.json(fail(message || "服务器内部错误"), { status: 500 });
}

/** Only report whether AI is usable — never the server's provider details. */
export function healthInfo(override?: ProviderOverride) {
  const provider = resolveProvider(override);
  return {
    configured: providerConfigured(provider),
    hasServerKey: Boolean((process.env.LLM_API_KEY ?? "").trim()),
    overridden: provider.overridden,
  };
}
