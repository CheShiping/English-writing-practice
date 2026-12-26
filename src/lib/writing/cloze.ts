import { splitTemplateLine } from "./index";
import type { TemplateLine } from "./types";

/**
 * Cloze (挖空填词) — what gets blanked and why.
 *
 * The old rule was "blank the longest words first", which is arbitrary: it drilled
 * `extraordinarily` as hard as `environment`, and it never touched the sentence
 * that actually carries the paragraph's job.
 *
 * The new rule follows the teacher's marking checklist, which the real exam
 * papers confirm:
 *
 *   合格线 · 分点叙述（First / Second / Last）    -> connective
 *   合格线 · 题目给的要点全部写到了               -> content
 *   合格线 · 分段清楚（三段体）                   -> skeleton
 *   高分线 · 结构有层次而且合逻辑                 -> skeleton
 *   高分线 · 用词准确、漂亮                       -> upgrade
 *
 * So the drill order is: skeleton (段首句的骨架) > connective (分点词) >
 * upgrade (高级替换词) > content (要点词).
 *
 * Function words are never blanked: the learner drills content words and set phrases.
 */

/** Function words and low-value words that are never blanked. */
const STOP = new Set([
  "this", "that", "with", "from", "have", "has", "had", "will", "would", "could", "should",
  "your", "yours", "their", "there", "these", "those", "which", "where", "when", "what", "while",
  "about", "after", "before", "again", "other", "others", "into", "onto", "over", "under", "some",
  "such", "than", "then", "them", "they", "were", "been", "being", "also", "only", "very", "much",
  "many", "more", "most", "each", "every", "both", "either", "neither", "because", "since", "until",
  "although", "though", "however", "therefore", "please", "thank", "thanks", "dear",
  "sincerely", "regards", "best", "wishing", "sure", "know", "make", "made", "take", "took", "give",
  "given", "just", "even", "still", "here", "thing", "things", "people", "time", "times", "kind",
  "really", "always", "never", "often", "sometimes", "order", "staff", "everyone", "anyone",
  "thus", "hence", "meanwhile", "instead", "otherwise", "apart", "overall", "per",
]);

/**
 * Enumeration / linking words. These carry the "分点叙述" line item, so they are
 * drilled on purpose — not because they happen to be long.
 */
const CONNECTIVES = new Set([
  "first", "firstly", "second", "secondly", "third", "thirdly", "last", "lastly", "finally",
  "besides", "moreover", "furthermore", "additionally", "meanwhile", "therefore", "thus",
  "hence", "instead", "otherwise", "overall", "apart", "additionally",
]);

/**
 * Advanced alternatives to plain words. Drilling these lifts the 高分线
 * "用词准确、漂亮" line item.
 */
const UPGRADES = new Set([
  "honored", "honoured", "invitation", "invite", "participate", "participation", "arrangement",
  "arrangements", "appreciate", "grateful", "occasion", "opportunity", "experience", "attitude",
  "impression", "suggestion", "recommendation", "introduction", "description", "preparation",
  "celebrate", "celebration", "organization", "organisation", "communication", "cooperation",
  "enthusiasm", "sincere", "sincerely", "gratefully", "pleasure", "meaningful", "memorable",
  "beneficial", "rewarding", "significant", "essential", "necessary", "important", "interesting",
  "impressive", "perfect", "excellent", "outstanding", "remarkable", "comfortable", "convenient",
  "suitable", "proper", "realistic", "practical", "typical", "common", "frequent",
  "generous", "friendly", "humble", "honest", "responsible", "confident", "enthusiastic",
  "cooperative", "creative", "punctual", "available", "capable", "reliable", "polite", "patient",
  "invitation", "preparation", "contribution", "communication",
]);

export type ClozeTier = "skeleton" | "connective" | "upgrade" | "content";

export const TIER_LABEL: Record<ClozeTier, string> = {
  skeleton: "骨架句",
  connective: "分点词",
  upgrade: "好词",
  content: "要点词",
};

export interface ClozeBlank {
  /** the exact word removed from the template */
  answer: string;
  /** stable id for persistence */
  key: string;
  /** why this word was blanked */
  tier: ClozeTier;
}

export type ClozeRun = { type: "text"; value: string } | { type: "blank"; index: number };

export interface ClozeLine {
  paraIndex: number;
  lineIndex: number;
  role: string;
  label: string;
  /** the line split into runs: fixed text, and blanks (index into `blanks`) */
  runs: ClozeRun[];
  blanks: ClozeBlank[];
  /** Chinese translation of the whole line */
  zh: string;
}

function isCandidate(word: string): boolean {
  const w = word.toLowerCase();
  return w.length >= 4 && !STOP.has(w);
}

function tierOf(word: string, inSkeleton: boolean): ClozeTier {
  const w = word.toLowerCase();
  // Connectives and advanced words keep their own tier wherever they appear:
  // they are drilled for their own sake, not for their position.
  if (CONNECTIVES.has(w)) return "connective";
  if (UPGRADES.has(w)) return "upgrade";
  // A content word in the paragraph's topic sentence is the paragraph's骨架:
  // it states what the paragraph is about, which is what "结构有层次" scores.
  if (inSkeleton) return "skeleton";
  return "content";
}

/**
 * Rank a candidate word. Higher = more worth drilling.
 *
 * The paragraph's topic sentence carries the paragraph's job, so words there
 * score higher than the same word in a later sentence — but only by a step, so
 * one line does not turn into three skeleton blanks. Connectives and advanced
 * words keep their own tier wherever they appear: they are drilled for their
 * own sake, which is what the "分点叙述" and "用词漂亮" line items score.
 *
 * Derived adjectives rank lowest: they are the easiest words to get wrong but
 * the least useful to memorise for a 100-word letter.
 */
function drillScore(word: string, inSkeleton: boolean): number {
  const w = word.toLowerCase();
  const tier = tierOf(w, inSkeleton);
  let score = 0;
  if (tier === "connective") score += 40;
  else if (tier === "upgrade") score += 34;
  else if (tier === "skeleton") score += 22;
  else score += 14;

  // Long words carry more meaning, but cap the effect so a 12-letter word
  // cannot outrank a connective.
  score += Math.min(w.length, 12);

  // Derived adjectives (-ful / -ous / -able / -ive / -al) are cheap to miswrite.
  if (/(ful|ous|able|ible|ive|al|less|ish)$/.test(w) && w.length > 6) score -= 18;

  return score;
}

/**
 * Turn a template line into a cloze.
 *
 * The blanks are chosen by the teacher's marking checklist rather than by word
 * length. Template placeholders such as `______（活动名称）` are content the
 * learner writes freely during the exam, so they stay visible and are never
 * scored here.
 */
export function buildCloze(
  line: TemplateLine & { role?: string },
  paraIndex: number,
  lineIndex: number,
  genreId: string,
  templateId: string,
  maxBlanks = 3,
): ClozeLine | null {
  // Salutations and sign-offs are formulaic; drilling them as cloze adds noise.
  if (line.role === "salutation" || line.role === "sign-off") return null;
  const segments = splitTemplateLine(line.en);

  // The paragraph's topic sentence is the first sentence of its first line: it
  // states what the paragraph is about, so it carries the paragraph's job.
  // Only that sentence is skeleton material — the rest of the paragraph is body.
  const isParagraphFirst = lineIndex === 0;
  const firstSentence = /[.!?](\s|$)/.exec(line.en);
  const skeletonEnd = isParagraphFirst
    ? (firstSentence ? firstSentence.index + 1 : line.en.length)
    : 0;

  // Collect blankable words with their (segment, start, end) positions.
  const words: { seg: number; start: number; end: number; text: string; inSkeleton: boolean }[] = [];
  let consumed = 0;
  segments.forEach((s, si) => {
    if (s.type !== "text") return;
    for (const m of s.value.matchAll(/[A-Za-z][A-Za-z'’-]*/g)) {
      const start = m.index ?? 0;
      const end = start + m[0].length;
      if (isCandidate(m[0])) {
        words.push({
          seg: si,
          start,
          end,
          text: m[0],
          inSkeleton: consumed < skeletonEnd,
        });
      }
      consumed += m[0].length;
    }
  });
  if (!words.length) return null;

  // Drill the most worth-drilling words: skeleton sentence first, then the
  // connective / upgrade words, then plain content.
  const ranked = words
    .map((w, i) => ({ ...w, i, score: drillScore(w.text, w.inSkeleton) }))
    .sort((a, b) => b.score - a.score);

  // Do not drill the same word twice in one line — the learner would only be
  // practising recognition, not recall. And drill at most one skeleton word per
  // line: the topic sentence is drilled once, not three times.
  const picked = new Set<number>();
  const seen = new Set<string>();
  let skeletonTaken = 0;
  for (const w of ranked) {
    if (picked.size >= maxBlanks) break;
    const key = w.text.toLowerCase();
    if (seen.has(key)) continue;
    if (w.inSkeleton && skeletonTaken >= 1) continue;
    seen.add(key);
    picked.add(w.i);
    if (w.inSkeleton) skeletonTaken += 1;
  }

  const runs: ClozeRun[] = [];
  const blanks: ClozeBlank[] = [];
  let text = "";
  const flush = () => {
    if (text) runs.push({ type: "text", value: text });
    text = "";
  };

  segments.forEach((s, si) => {
    if (s.type === "blank") {
      text += s.value;
      return;
    }
    let cursor = 0;
    words.forEach((w, wi) => {
      if (w.seg !== si || !picked.has(wi)) return;
      text += s.value.slice(cursor, w.start);
      flush();
      runs.push({ type: "blank", index: blanks.length });
      blanks.push({
        answer: s.value.slice(w.start, w.end),
        key: `${genreId}:${templateId}:${paraIndex}:${lineIndex}:${blanks.length}`,
        tier: tierOf(w.text, w.inSkeleton),
      });
      cursor = w.end;
    });
    text += s.value.slice(cursor);
  });
  flush();

  if (!blanks.length) return null;
  return { paraIndex, lineIndex, role: "", label: "", runs, blanks, zh: line.zh };
}

/** Case-insensitive, punctuation-insensitive comparison. */
export function normalize(s: string): string {
  return s.trim().toLowerCase().replace(/[’']/g, "'").replace(/[^a-z0-9'-]/g, "");
}

export function isCorrect(input: string, answer: string): boolean {
  const a = normalize(input);
  return a.length > 0 && a === normalize(answer);
}
