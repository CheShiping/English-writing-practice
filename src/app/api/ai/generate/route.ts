import { allow, clientIp, HttpError, ok, overrideOf, RATE_LIMIT_PER_MIN, toResponse } from "@/lib/ai/http";
import { generateTask } from "@/lib/ai/service";
import { loadExamBank, loadExamStats } from "@/lib/writing/exam-bank-server";

export const runtime = "nodejs";
export const maxDuration = 60;

interface Body {
  genre?: string;
  genreLabel?: string;
  kind?: "practical" | "argument";
  province?: string;
  difficulty?: 1 | 2 | 3;
  provider?: Record<string, string>;
}

export async function POST(req: Request) {
  try {
    if (!allow(clientIp(req), RATE_LIMIT_PER_MIN)) {
      throw new HttpError("请求太频繁", 429, `每分钟最多 ${RATE_LIMIT_PER_MIN} 次`);
    }

    const body = (await req.json().catch(() => ({}))) as Body;
    const genre = body.genre?.trim();
    if (!genre) throw new HttpError("缺少体裁", 400);

    const [bank, stats] = await Promise.all([loadExamBank(), loadExamStats()]);
    const stat = stats.byGenre[genre];

    // Same-genre real papers anchor the new task's shape.
    const anchors = bank.prompts
      .filter((p) => p.genre === genre)
      .sort((a, b) => Number(b.year) - Number(a.year));

    // "other" (résumé / form) is not an essay genre and has no template to
    // generate from; treat a request for it as practical writing.
    const fallbackKind: "practical" | "argument" =
      stat?.kind === "argument" ? "argument" : "practical";
    const kind = body.kind ?? fallbackKind;
    const genreLabel = body.genreLabel?.trim() || (kind === "argument" ? "议论文" : genre);

    const task = await generateTask({
      genre,
      genreLabel,
      kind,
      stat,
      anchors,
      province: body.province?.trim() || "四川",
      difficulty: body.difficulty ?? 2,
      override: overrideOf(body),
    });

    return Response.json(ok(task));
  } catch (err) {
    return toResponse(err);
  }
}
