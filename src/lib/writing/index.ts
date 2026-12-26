import type { GenreData, ParagraphRole } from "./types";

export type { GenreData, ParagraphRole, PhraseGroup, PracticePrompt, TemplateLine, TemplateParagraph, WritingTemplate } from "./types";

/** All genres, ordered by recommended preparation priority: the top 3 are 高频. */
export const GENRE_ORDER = [
  "invitation", "recommendation", "notice", "application", "speech",
  "suggestion", "thanks", "complaint", "help", "apology",
  "pros-cons", "problem-solution", "opinion", "picture-chart", "cause", "proverb",
] as const;

export type GenreId = (typeof GENRE_ORDER)[number];

export const PRACTICAL_IDS = GENRE_ORDER.slice(0, 10) as GenreId[];
export const ARGUMENT_IDS = GENRE_ORDER.slice(10) as GenreId[];

const cache = new Map<string, Promise<GenreData>>();

/** Base path for client-side fetches: Next's basePath does not apply to manual fetch() calls. */
export const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function dataUrl(id: string): string {
  return `${BASE_PATH}/data/${id}.json`;
}

export function fetchGenre(id: string): Promise<GenreData> {
  const hit = cache.get(id);
  if (hit) return hit;
  const p = fetch(dataUrl(id))
    .then((r) => {
      if (!r.ok) throw new Error(`无法加载 ${id}`);
      return r.json() as Promise<GenreData>;
    })
    .catch((err) => {
      cache.delete(id);
      throw err;
    });
  cache.set(id, p);
  return p;
}

export function fetchMany(ids: readonly string[]): Promise<GenreData[]> {
  return Promise.all(ids.map(fetchGenre));
}

export const ROLE_LABEL: Record<ParagraphRole, string> = {
  salutation: "称呼",
  purpose: "开头 · 表明目的",
  body: "主体",
  detail: "展开",
  closing: "结尾",
  "sign-off": "落款",
};

/** Split an English template line into fixed text and blanks (______ or ______ with a Chinese hint). */
export interface Segment {
  type: "text" | "blank";
  value: string;
  /** Chinese hint inside the brackets, e.g. 活动名称 */
  hint?: string;
}

const BLANK = /_+（([^）]*)）|_+/g;

export function splitTemplateLine(line: string): Segment[] {
  const out: Segment[] = [];
  let last = 0;
  for (const m of line.matchAll(BLANK)) {
    const idx = m.index ?? 0;
    if (idx > last) out.push({ type: "text", value: line.slice(last, idx) });
    out.push({ type: "blank", value: m[0], hint: m[1] });
    last = idx + m[0].length;
  }
  if (last < line.length) out.push({ type: "text", value: line.slice(last) });
  return out;
}

export function hasBlank(line: string): boolean {
  return /_{3,}/.test(line);
}

/** Count English words in a student essay (letters/digits/apostrophes, hyphenated counts as one). */
export function countWords(text: string): number {
  const matches = text.match(/[A-Za-z0-9]+(?:['’-][A-Za-z0-9]+)*/g);
  return matches ? matches.length : 0;
}

/** Split an essay into non-empty paragraphs by blank lines or line breaks. */
export function splitParagraphs(text: string): string[] {
  return text
    .split(/\n\s*\n|\n/)
    .map((p) => p.trim())
    .filter(Boolean);
}
