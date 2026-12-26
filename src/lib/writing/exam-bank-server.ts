/**
 * Server-side exam-bank loader.
 *
 * A Route Handler runs on Node without a request origin, so a relative
 * `fetch("/data/…")` cannot be resolved there — the request would fail on
 * Vercel. Reading the JSON from disk works in every runtime (Vercel,
 * `npm start`) and skips a pointless HTTP round-trip.
 *
 * This lives in its own module so that `node:fs` never reaches the browser
 * bundle when a client component imports from `exam-bank.ts`.
 */
import { readFile } from "node:fs/promises";
import path from "node:path";
import type { ExamBank, ExamStats } from "./exam-bank";

async function readJson<T>(name: string): Promise<T> {
  const file = path.join(process.cwd(), "public", "data", name);
  const raw = await readFile(file, "utf8");
  return JSON.parse(raw) as T;
}

export function loadExamBank(): Promise<ExamBank> {
  return readJson<ExamBank>("exam-prompts.json");
}

export function loadExamStats(): Promise<ExamStats> {
  return readJson<ExamStats>("exam-stats.json");
}
