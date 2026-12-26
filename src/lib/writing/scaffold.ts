import type { GenreData, ModelEssay, PracticePrompt, WritingTemplate } from "./types";
import { alignLine } from "./draft";

/**
 * Paragraph-by-paragraph scaffolding (逐段套写).
 *
 * The problem this solves: the exam papers hand out a numbered outline of
 * 2-3 content points, and the marking checklist scores 「要点全部写到了」plus
 * 「分点叙述（First / Second / Last）」. A single body paragraph that answers
 * three points at once is exactly how a learner writes a flat essay: the
 * opening and the closing get rehearsed, and the middle gets skipped.
 *
 * So practice is organised around the outline, not around the template:
 *   - every outline point is bound to the paragraph that must carry it;
 *   - the body is split into one block per point, so each point gets its own
 *     "First / Second / Last" slot and its own sentence frame.
 *
 * Which paragraph carries which point is decided by matching the point's words
 * against the paragraph's label and its placeholder hints — the handout already
 * says what each paragraph is for ("目的：邀请 + 时间地点", "活动目的 + 活动内容").
 */

export interface PointPlan {
  /** 1-based index into the prompt's requirements */
  index: number;
  /** the requirement text, verbatim from the paper */
  text: string;
  /** the paragraph that carries this point (0-based paragraph index) */
  paraIndex: number;
  /** the paragraph's role */
  role: string;
  /** the paragraph's label from the handout */
  label: string;
  /** the sentence frame the learner fills this point into */
  frame: string;
  /** the placeholder hint this point is expected to fill, if any */
  slotHint: string;
}

export interface Scaffold {
  /** the prompt's outline, one entry per point */
  points: PointPlan[];
  /** how many points the body must carry */
  bodyPoints: number;
  /** paragraphs that carry no point (opening / closing / sign-off) */
  supportParas: { paraIndex: number; role: string; label: string }[];
}

/** Ordinal connectives — the "分点叙述" line item of the marking checklist. */
const BODY_FRAMES = ["First of all, ______（要点）.", "Second, ______（要点）.", "Last but not least, ______（要点）."];
const SINGLE_FRAMES = ["To begin with, ______（要点）.", "Besides, ______（要点）.", "In addition, ______（要点）."];

/** How many earlier requirements already landed in a body paragraph. */
function bodyOrdinalOf(index: number, reqs: string[], template: WritingTemplate, paras: WritingTemplate["paragraphs"]): number {
  const bodyAt = paras.findIndex((p) => p.role === "body" || p.role === "detail");
  if (bodyAt < 0) return 0;
  let n = 0;
  for (let k = 0; k < index; k += 1) {
    if (targetParagraph(reqs[k], template, paras, bodyAt) === bodyAt) n += 1;
  }
  return n;
}

/** The paragraph a requirement belongs to (shared by the plan and its ordinals). */
function targetParagraph(
  requirement: string,
  template: WritingTemplate,
  paras: WritingTemplate["paragraphs"],
  fallback: number,
): number {
  let best = -1;
  let bestScore = 0;
  for (let pi = 0; pi < paras.length; pi += 1) {
    if (paras[pi].role === "sign-off" || paras[pi].role === "salutation") continue;
    const sc = affinity(requirement, template, pi);
    if (sc > bestScore) {
      bestScore = sc;
      best = pi;
    }
  }
  return best < 0 ? fallback : best;
}

/** Extract the placeholder hints of a template paragraph, in order. */
export function placeholdersOf(template: WritingTemplate, paraIndex: number): string[] {
  const para = template.paragraphs[paraIndex];
  if (!para) return [];
  const out: string[] = [];
  for (const line of para.lines) {
    for (const m of line.en.matchAll(/_+（([^）]*)）/g)) out.push(m[1] ?? "");
  }
  return out;
}

/** 2-char slices of a Chinese string, used as a cheap keyword bag. */
function tokens(text: string): string[] {
  const s = text.replace(/[^\u4e00-\u9fff]/g, "");
  const out: string[] = [];
  for (let i = 0; i < s.length - 1; i += 1) out.push(s.slice(i, i + 2));
  return out;
}

/** How well a paragraph's label + placeholder hints match a requirement. */
function affinity(requirement: string, template: WritingTemplate, paraIndex: number): number {
  const para = template.paragraphs[paraIndex];
  if (!para) return 0;
  const haystack = [para.label, ...placeholdersOf(template, paraIndex)].join(" ");
  const words = tokens(requirement);
  if (!words.length) return 0;
  let score = 0;
  for (const w of words) {
    if (haystack.includes(w)) score += 1;
  }
  // A placeholder whose hint is literally the requirement is a perfect match.
  for (const hint of placeholdersOf(template, paraIndex)) {
    if (hint && (hint === requirement || hint.includes(requirement) || requirement.includes(hint))) {
      score += 6;
    }
  }
  return score;
}

/** Split a template line into sentences. */
function sentencesOf(line: string): string[] {
  return line
    .split(/(?<=[.!?])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
}

/**
 * The template sentence that this requirement is expected to fill.
 *
 * The handout's paragraph is a few fixed sentences with placeholders; the one
 * whose placeholder hint matches the requirement is the sentence the learner
 * should copy the shape of. Returns "" when no sentence matches.
 */
function frameSentence(requirement: string, template: WritingTemplate, paraIndex: number): string {
  const para = template.paragraphs[paraIndex];
  if (!para) return "";
  const words = tokens(requirement);

  let best = "";
  let bestScore = 0;
  for (const line of para.lines) {
    for (const s of sentencesOf(line.en)) {
      const hints = [...s.matchAll(/_+（([^）]*)）/g)].map((m) => m[1] ?? "");
      let score = 0;
      for (const h of hints) {
        if (h && (requirement.includes(h) || h.includes(requirement))) score += 6;
        for (const w of words) if (h.includes(w)) score += 1;
      }
      if (score > bestScore) {
        bestScore = score;
        best = s;
      }
    }
  }
  return best;
}

/**
 * Decide which paragraph carries which outline point.
 *
 * Each point goes to the paragraph whose label / placeholder hints it matches
 * best. A paragraph may take several points (that is the body). The purpose
 * paragraph is preferred for the first point when nothing matches, and the body
 * is the fallback.
 */
export function buildScaffold(prompt: PracticePrompt, template: WritingTemplate): Scaffold {
  const reqs = prompt.requirements ?? [];
  const paras = template.paragraphs;

  const bodyAt = paras.findIndex((p) => p.role === "body" || p.role === "detail");
  const purposeAt = paras.findIndex((p) => p.role === "purpose");
  const closingAt = paras.findIndex((p) => p.role === "closing");

  if (!reqs.length) {
    return {
      points: [],
      bodyPoints: 0,
      supportParas: paras.map((p, i) => ({ paraIndex: i, role: p.role, label: p.label })),
    };
  }

  const points: PointPlan[] = reqs.map((text, i) => {
    // Which paragraph carries this point — matched on its label and placeholders.
    const fallback = bodyAt >= 0 ? bodyAt : purposeAt >= 0 ? purposeAt : 0;
    const best = targetParagraph(text, template, paras, fallback);

    const role = paras[best]?.role ?? "body";
    const hints = placeholdersOf(template, best);
    // Prefer a placeholder whose hint matches the requirement; otherwise fall
    // back to the requirement's own words so the frame still reads naturally.
    const matched = hints.find((h) => h && (text.includes(h) || h.includes(text)));
    const slotHint = matched ?? text.replace(/[；;。.]+$/, "");

    // Use the handout's own sentence as the frame when one matches — it is the
    // sentence shape the learner is meant to reuse. Body points additionally
    // take an ordinal connective (the "分点叙述" line item).
    const sentence = frameSentence(text, template, best);
    let frame: string;
    if (sentence) {
      frame = sentence;
    } else if (role === "body" || role === "detail") {
      const bodyOrdinal = bodyOrdinalOf(i, reqs, template, paras);
      const pool = bodyAt >= 0 ? BODY_FRAMES : SINGLE_FRAMES;
      frame = pool[bodyOrdinal % pool.length];
    } else {
      frame = "______（要点）.";
    }

    if (role === "body" || role === "detail") {
      const bodyOrdinal = bodyOrdinalOf(i, reqs, template, paras);
      const connective = (bodyAt >= 0 ? BODY_FRAMES : SINGLE_FRAMES)[bodyOrdinal % 3];
      const lead = connective.replace("______（要点）.", "").trim().replace(/,$/, "");
      // Prefix the connective when the sentence does not already start with one.
      if (lead && !/^(first|second|third|last|besides|finally|moreover|what)/i.test(frame.trim())) {
        frame = `${lead}, ${frame.charAt(0).toLowerCase()}${frame.slice(1)}`;
      }
    }

    frame = frame.replace(/_{3,}（[^）]*）/g, (m) => m);

    return {
      index: i + 1,
      text,
      paraIndex: best,
      role,
      label: paras[best]?.label ?? "",
      frame,
      slotHint,
    };
  });

  const bodyPoints = points.filter((p) => p.paraIndex === bodyAt).length;
  const carried = new Set(points.map((p) => p.paraIndex));
  const supportParas = paras
    .map((p, i) => ({ paraIndex: i, role: p.role, label: p.label }))
    .filter((p) => !carried.has(p.paraIndex));

  return { points, bodyPoints, supportParas };
}

/** How many content slots a paragraph must offer for its points. */
export function slotsNeeded(scaffold: Scaffold, paraIndex: number): number {
  return scaffold.points.filter((p) => p.paraIndex === paraIndex).length;
}

/** Whether a template can carry the prompt's outline. */
export function canCarry(template: WritingTemplate, scaffold: Scaffold): { ok: boolean; reason: string } {
  if (!scaffold.points.length) return { ok: true, reason: "" };

  const byPara = new Map<number, number>();
  for (const p of scaffold.points) {
    byPara.set(p.paraIndex, (byPara.get(p.paraIndex) ?? 0) + 1);
  }

  for (const [paraIndex, need] of byPara) {
    const slots = placeholdersOf(template, paraIndex).length;
    if (slots < need) {
      const para = template.paragraphs[paraIndex];
      return {
        ok: false,
        reason: `第 ${paraIndex + 1} 段（${para?.label ?? para?.role}）要写 ${need} 个要点，模板只留了 ${slots} 个空位 —— 多出来的要点用 First / Second 自己补一句。`,
      };
    }
  }
  return { ok: true, reason: "" };
}

/** The genre's paragraph skeleton, used to label the blocks in the UI. */
export function skeletonOf(genre: GenreData): { label: string; desc: string }[] {
  return genre.meta.structure;
}

/**
 * Map each template paragraph to the model-essay paragraph that answers it.
 *
 * The essay usually has an extra salutation line the template does not carry,
 * and its paragraphs are not always cut the same way, so index equality is not
 * reliable. Each template line is aligned against the essay paragraphs the same
 * way the guided-draft does it; the first essay paragraph that aligns wins.
 */
export function essayParagraphOf(
  template: WritingTemplate,
  essay: ModelEssay,
  paraIndex: number,
): { en: string; zh: string } | null {
  const para = template.paragraphs[paraIndex];
  if (!para) return null;

  for (const ep of essay.paragraphs) {
    for (const line of para.lines) {
      const a = alignLine(line.en, ep.en);
      if (a && a.some((x) => x.trim())) return ep;
    }
  }

  // Fallback: walk the essay paragraphs in order, skipping a salutation line
  // the template does not have.
  const offset = essay.paragraphs[0]?.en?.trim().startsWith("Dear") ? 1 : 0;
  return essay.paragraphs[paraIndex + offset] ?? null;
}
