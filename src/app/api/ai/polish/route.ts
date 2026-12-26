import { allow, clientIp, HttpError, ok, overrideOf, RATE_LIMIT_PER_MIN, toResponse } from "@/lib/ai/http";
import { polishEssay } from "@/lib/ai/service";

export const runtime = "nodejs";
export const maxDuration = 60;

interface Body {
  text?: string;
  genreLabel?: string;
  wordLimit?: string;
  provider?: Record<string, string>;
}

export async function POST(req: Request) {
  try {
    if (!allow(clientIp(req), RATE_LIMIT_PER_MIN)) {
      throw new HttpError("请求太频繁", 429, `每分钟最多 ${RATE_LIMIT_PER_MIN} 次`);
    }

    const body = (await req.json().catch(() => ({}))) as Body;
    if (!body.text?.trim()) throw new HttpError("没有可批改的内容", 400);

    const result = await polishEssay({
      text: body.text,
      genreLabel: body.genreLabel,
      wordLimit: body.wordLimit,
      override: overrideOf(body),
    });

    return Response.json(ok(result));
  } catch (err) {
    return toResponse(err);
  }
}
