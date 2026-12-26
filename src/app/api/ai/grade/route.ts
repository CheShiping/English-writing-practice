import { allow, clientIp, HttpError, ok, overrideOf, RATE_LIMIT_PER_MIN, toResponse } from "@/lib/ai/http";
import { gradeEssay } from "@/lib/ai/service";

export const runtime = "nodejs";
export const maxDuration = 60;

interface Body {
  title?: string;
  scenario?: string;
  keyPoints?: string[];
  givenOpening?: string;
  wordLimit?: string;
  referenceAnswer?: string;
  userAnswer?: string;
  provider?: Record<string, string>;
}

export async function POST(req: Request) {
  try {
    if (!allow(clientIp(req), RATE_LIMIT_PER_MIN)) {
      throw new HttpError("请求太频繁", 429, `每分钟最多 ${RATE_LIMIT_PER_MIN} 次`);
    }

    const body = (await req.json().catch(() => ({}))) as Body;
    if (!body.title?.trim()) throw new HttpError("缺少题目", 400);
    if (!Array.isArray(body.keyPoints) || !body.keyPoints.length) {
      throw new HttpError("缺少评分要点", 400);
    }

    const result = await gradeEssay({
      title: body.title.trim(),
      scenario: body.scenario,
      keyPoints: body.keyPoints.map((k) => String(k)),
      givenOpening: body.givenOpening,
      wordLimit: body.wordLimit,
      referenceAnswer: body.referenceAnswer,
      userAnswer: body.userAnswer ?? "",
      override: overrideOf(body),
    });

    return Response.json(ok(result));
  } catch (err) {
    return toResponse(err);
  }
}
