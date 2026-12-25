import { splitTemplateLine } from "./index";
import type { TemplateLine } from "./types";

/** Function words and low-value words that are never blanked: the learner drills content words and set phrases. */
const STOP = new Set([
  "this", "that", "with", "from", "have", "has", "had", "will", "would", "could", "should",
  "your", "yours", "their", "there", "these", "those", "which", "where", "when", "what", "while",
  "about", "after", "before", "again", "other", "others", "into", "onto", "over", "under", "some",
  "such", "than", "then", "them", "they", "were", "been", "being", "also", "only", "very", "much",
  "many", "more", "most", "each", "every", "both", "either", "neither", "because", "since", "until",
  "although", "though", "however", "therefore", "besides", "first", "firstly", "second", "secondly",
  "third", "thirdly", "last", "lastly", "furthermore", "moreover", "additionally",
  "please", "thank", "thanks", "dear", "yours", "sincerely", "regards", "best", "wishing",
  "wonderful", "great", "good", "well", "sure", "know", "make", "made", "take", "took", "give",
  "given", "just", "even", "still", "here", "thing", "things", "people", "time", "times", "kind",
  "really", "always", "never", "often", "sometimes", "order", "staff", "everyone", "anyone",
]);

export interface ClozeBlank {
  /** the exact word removed from the template */
  answer: string;
  /** stable id for persistence */
  key: string;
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

/** Higher = more worth drilling. Longer words first; adjectives built from common suffixes rank lower. */
function drillScore(word: string): number {
  const w = word.toLowerCase();
  const derivedAdj = /(ful|ous|able|ible|ive|al|less|ish)$/.test(w) && w.length > 6;
  return w.length + (derivedAdj ? -4 : 0);
}

/**
 * Turn a template line into a cloze: remove up to `maxBlanks` content words from the fixed text.
 * Template placeholders such as `______（活动名称）` are content the learner writes freely during the
 * exam, so they stay visible in the prompt and are never scored here.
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

  // Collect blankable words with their (segment, start, end) positions.
  const words: { seg: number; start: number; end: number }[] = [];
  segments.forEach((s, si) => {
    if (s.type !== "text") return;
    for (const m of s.value.matchAll(/[A-Za-z][A-Za-z'’-]*/g)) {
      if (isCandidate(m[0])) words.push({ seg: si, start: m.index ?? 0, end: (m.index ?? 0) + m[0].length });
    }
  });
  if (!words.length) return null;

  // Drill the most template-defining words: longer words first, derived adjectives last.
  const ranked = words
    .map((w, i) => ({ ...w, i, text: segments[w.seg].type === "text" ? segments[w.seg].value.slice(w.start, w.end) : "" }))
    .sort((a, b) => drillScore(b.text) - drillScore(a.text));
  const picks = new Set(ranked.slice(0, maxBlanks).map((w) => w.i));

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
      if (w.seg !== si || !picks.has(wi)) return;
      text += s.value.slice(cursor, w.start);
      flush();
      runs.push({ type: "blank", index: blanks.length });
      blanks.push({ answer: s.value.slice(w.start, w.end), key: `${genreId}:${templateId}:${paraIndex}:${lineIndex}:${blanks.length}` });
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
