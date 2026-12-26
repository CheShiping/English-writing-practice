"use client";

/** Browser-side wrapper for the AI route handlers. */

export interface ProviderOverride {
  baseUrl?: string;
  model?: string;
  apiKey?: string;
}

export class ApiError extends Error {
  constructor(
    message: string,
    readonly hint?: string,
  ) {
    super(message);
    this.name = "ApiError";
  }
}

async function request<T>(path: string, init: RequestInit = {}): Promise<T> {
  let res: Response;
  try {
    res = await fetch(path, {
      ...init,
      headers: { "content-type": "application/json", ...(init.headers ?? {}) },
    });
  } catch {
    throw new ApiError(
      "连不上 AI 服务",
      "确认服务已启动；线上检查 /api/ai/health 是否可达",
    );
  }

  const text = await res.text();
  let data: unknown;
  try {
    data = text ? JSON.parse(text) : null;
  } catch {
    throw new ApiError("服务端返回的不是 JSON", text.slice(0, 120));
  }

  const envelope = data as { ok?: boolean; data?: T; error?: string; hint?: string };
  if (!res.ok || envelope?.ok === false) {
    throw new ApiError(envelope?.error ?? `请求失败（${res.status}）`, envelope?.hint);
  }
  return (envelope?.data ?? data) as T;
}

export function getJson<T>(path: string): Promise<T> {
  return request<T>(path, { method: "GET" });
}

export function postJson<T>(path: string, body: Record<string, unknown>): Promise<T> {
  return request<T>(path, {
    method: "POST",
    body: JSON.stringify(body),
  });
}
