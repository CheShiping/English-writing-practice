import { allow, clientIp, HttpError, ok, overrideOf, RATE_LIMIT_PER_MIN, toResponse } from "@/lib/ai/http";
import { polishEssay } from "@/lib/ai/service";
import type { PolishKind } from "@/lib/ai/types";

export const runtime = "nodejs";
export const maxDuration = 60;

const KINDS: PolishKind[] = ["expand", "simplify", "naturalize"];

interface Body {
  text?: string;
  genreLabel?: string;
  wordLimit?: string;
  /** which of the three jobs to do: expand / simplify / naturalize */
  kind?: string;
  provider?: Record<string, string>;
}

export async function POST(req: Request) {
  try {
    if (!allow(clientIp(req), RATE_LIMIT_PER_MIN)) {
      throw new HttpError("请求太频繁", 429, `每分钟最多 ${RATE_LIMIT_PER_MIN} 次`);
    }

    const body = (await req.json().catch(() => ({}))) as Body;
    if (!body.text?.trim()) throw new HttpError("没有可批改的内容", 400);

    const kind = KINDS.includes(body.kind as PolishKind) ? (body.kind as PolishKind) : "expand";

    const result = await polishEssay({
      text: body.text,
      genreLabel: body.genreLabel,
      wordLimit: body.wordLimit,
      kind,
      override: overrideOf(body),
    });

    return Response.json(ok(result));
  } catch (err) {
    return toResponse(err);
  }
}
