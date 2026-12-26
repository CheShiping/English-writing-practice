import { healthInfo, ok } from "@/lib/ai/http";

export const runtime = "nodejs";
export const maxDuration = 10;

export async function GET() {
  return Response.json(ok(healthInfo()));
}
