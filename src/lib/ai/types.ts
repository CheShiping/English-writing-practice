/**
 * The three polish jobs, as the learner sees them.
 *
 *   扩展  — a flat sentence becomes a good one (高分线「用词准确、漂亮」)
 *   化简  — a sentence that is hard to parse becomes readable
 *   地道  — a Chinese-English hybrid becomes idiomatic English
 *
 * Each job is graded by the marking checklist, so the polish prompt asks for
 * the reason in those terms.
 */

export type PolishKind = "expand" | "simplify" | "naturalize";

export interface PolishKindInfo {
  id: PolishKind;
  label: string;
  hint: string;
  /** which line item of the teacher's checklist this job serves */
  criterion: string;
}

export const POLISH_KINDS: PolishKindInfo[] = [
  {
    id: "expand",
    label: "扩展",
    hint: "平淡的句子 → 有内容的好句",
    criterion: "高分线 · 用词准确、漂亮",
  },
  {
    id: "simplify",
    label: "化简",
    hint: "绕口的复杂句 → 读得懂的句子",
    criterion: "合格线 · 语句通顺",
  },
  {
    id: "naturalize",
    label: "地道",
    hint: "中式表达 → 地道的英语",
    criterion: "高分线 · 用词准确、漂亮",
  },
];

export interface PolishVariant {
  /** the sentence as written */
  original: string;
  /** the improved sentence */
  revised: string;
  /** why this is better, in the checklist's terms */
  reason: string;
  /** the sentence frame that was used */
  frame?: string;
}

export interface PolishResult {
  kind: PolishKind;
  variants: PolishVariant[];
  /** sentences worth memorising, with their Chinese meaning */
  upgrades: { en: string; zh: string }[];
  /** the whole paragraph after the change */
  polished: string;
  notes: string;
}
