import { allow, clientIp, HttpError, ok, overrideOf, RATE_LIMIT_PER_MIN, toResponse } from "@/lib/ai/http";
import { structureEssay } from "@/lib/ai/service";

export const runtime = "nodejs";
export const maxDuration = 60;

interface Body {
  text?: string;
  genreLabel?: string;
  skeleton?: { label: string; desc: string }[];
  provider?: Record<string, string>;
}

export async function POST(req: Request) {
  try {
    if (!allow(clientIp(req), RATE_LIMIT_PER_MIN)) {
      throw new HttpError("请求太频繁", 429, `每分钟最多 ${RATE_LIMIT_PER_MIN} 次`);
    }

    const body = (await req.json().catch(() => ({}))) as Body;
    if (!body.text?.trim()) throw new HttpError("没有可拆解的内容", 400);

    const result = await structureEssay({
      text: body.text,
      genreLabel: body.genreLabel?.trim() || "应用文",
      skeleton: Array.isArray(body.skeleton) ? body.skeleton : [],
      override: overrideOf(body),
    });

    return Response.json(ok(result));
  } catch (err) {
    return toResponse(err);
  }
}
