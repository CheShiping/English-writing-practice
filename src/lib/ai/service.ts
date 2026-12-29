/**
 * AI jobs: generate a task, grade an essay, polish an essay, break an essay down.
 *
 * Every job is grounded on the extracted real-exam bank — generation is anchored
 * on same-genre papers, grading follows the Sichuan rubric (content points first),
 * and the anchor text is what the AI must imitate rather than copy.
 */

import { randomUUID } from "node:crypto";
import {
  AiError,
  chatCompletion,
  extractJson,
  providerConfigured,
  resolveProvider,
  type ProviderOverride,
} from "./client";
import {
  buildGenerateMessages,
  buildGradeMessages,
  buildPolishMessages,
  buildStructureMessages,
} from "./prompts";
import type { ExamGenreStat, ExamPrompt } from "@/lib/writing/exam-bank";
import type { GradeHighlight, GradeHighlightTone, GradePoint, GradeResult, PointStatus, PolishKind } from "./types";

export type { GradeHighlight, GradeHighlightTone, GradePoint, GradeResult, PointStatus } from "./types";
export { RUBRIC_TO_25 } from "./types";

export interface GeneratedTask {
  id: string;
  genre: string;
  genreLabel: string;
  kind: "practical" | "argument";
  title: string;
  scenario: string;
  requirements: string[];
  wordLimit: string;
  givenOpening: string;
  hints: string[];
  whyThisTopic: string;
  keyPoints: string[];
  referenceAnswer: string;
  source: "ai";
  createdAt: number;
}

export interface PolishVariant {
  original: string;
  revised: string;
  reason: string;
  frame?: string;
}

export interface PolishResult {
  kind: PolishKind;
  polished: string;
  variants: PolishVariant[];
  upgrades: { en: string; zh: string }[];
  notes: string;
}

export interface StructurePart {
  role: string;
  label: string;
  original: string;
  skeleton: string;
  zh: string;
  slots: string[];
}

export interface StructureResult {
  parts: StructurePart[];
  reusable: { en: string; zh: string }[];
}

const clean = (s: unknown) => String(s ?? "").replace(/\s+/g, " ").trim();
const cleanMultiline = (s: unknown) => String(s ?? "").trim();

function clamp(text: string, max: number): string {
  const t = clean(text);
  return t.length > max ? `${t.slice(0, max - 1)}…` : t;
}

function needProvider(override?: ProviderOverride) {
  const provider = resolveProvider(override);
  if (!providerConfigured(provider)) {
    throw new AiError(
      "还没有配置模型服务",
      undefined,
      "在「AI 设置」里填 base URL / 模型 / key，或让部署方配置 LLM_BASE_URL / LLM_API_KEY / LLM_MODEL",
    );
  }
  return provider;
}

/** 出题：按同体裁真题出题，附阅卷要点和参考范文。 */
export async function generateTask(opts: {
  genre: string;
  genreLabel: string;
  kind: "practical" | "argument";
  stat?: ExamGenreStat;
  anchors: ExamPrompt[];
  province: string;
  difficulty: 1 | 2 | 3;
  override?: ProviderOverride;
}): Promise<GeneratedTask> {
  const provider = needProvider(opts.override);
  const messages = buildGenerateMessages({
    genre: opts.genre,
    genreLabel: opts.genreLabel,
    kind: opts.kind,
    stat: opts.stat,
    anchors: opts.anchors,
    province: opts.province,
    difficulty: opts.difficulty,
  });

  const raw = await chatCompletion({
    baseUrl: provider.baseUrl,
    apiKey: provider.apiKey,
    model: provider.model,
    messages,
    temperature: 0.85,
    json: true,
    maxTokens: 2400,
  });

  const parsed = extractJson(raw) as {
    title?: string;
    scenario?: string;
    requirements?: string[];
    wordLimit?: string;
    givenOpening?: string;
    hints?: string[];
    whyThisTopic?: string;
    keyPoints?: string[];
    referenceAnswer?: string;
  };

  const title = clean(parsed.title ?? "");
  if (!title) throw new AiError("模型没有给出题目名", undefined, raw.slice(0, 200));

  const requirements = (parsed.requirements ?? []).map((r) => clamp(r, 60)).filter(Boolean).slice(0, 6);
  const keyPoints = (parsed.keyPoints ?? []).map((p) => clamp(p, 80)).filter(Boolean).slice(0, 8);
  if (!requirements.length || !keyPoints.length) {
    throw new AiError("模型没有给出内容要点或评分要点", undefined, raw.slice(0, 200));
  }

  return {
    id: `ai-${opts.genre}-${randomUUID().slice(0, 8)}`,
    genre: opts.genre,
    genreLabel: opts.genreLabel,
    kind: opts.kind,
    title,
    scenario: cleanMultiline(parsed.scenario ?? ""),
    requirements,
    wordLimit: clean(parsed.wordLimit ?? "约 100 词"),
    givenOpening: clean(parsed.givenOpening ?? ""),
    hints: (parsed.hints ?? []).map((h) => clamp(h, 40)).filter(Boolean).slice(0, 8),
    whyThisTopic: clamp(parsed.whyThisTopic ?? "", 120),
    keyPoints,
    referenceAnswer: cleanMultiline(parsed.referenceAnswer ?? ""),
    source: "ai",
    createdAt: Date.now(),
  };
}

const STATUSES: PointStatus[] = ["hit", "partial", "miss"];

/** 评分：按要点逐条判定，给 0-25 分。 */
export async function gradeEssay(opts: {
  title: string;
  scenario?: string;
  keyPoints: string[];
  givenOpening?: string;
  wordLimit?: string;
  referenceAnswer?: string;
  userAnswer: string;
  override?: ProviderOverride;
}): Promise<GradeResult> {
  const provider = needProvider(opts.override);
  const messages = buildGradeMessages({
    title: opts.title,
    scenario: opts.scenario,
    keyPoints: opts.keyPoints,
    givenOpening: opts.givenOpening,
    wordLimit: opts.wordLimit,
    referenceAnswer: opts.referenceAnswer,
    userAnswer: opts.userAnswer,
  });

  const raw = await chatCompletion({
    baseUrl: provider.baseUrl,
    apiKey: provider.apiKey,
    model: provider.model,
    messages,
    temperature: 0.2,
    json: true,
    maxTokens: 1600,
  });

  const parsed = extractJson(raw) as {
    score?: number;
    rubricLevel?: number;
    rubricScore?: number;
    verdict?: string;
    points?: { point?: string; status?: string; comment?: string }[];
    missed?: string[];
    suggest?: string;
    breakdown?: { format?: string; content?: string; expression?: string; language?: string };
    highlights?: { tone?: string; quote?: string; comment?: string; suggestion?: string }[];
  };

  const points = (parsed.points ?? [])
    .map((p) => ({
      point: clean(p.point ?? ""),
      status: (STATUSES.includes(p.status as PointStatus) ? p.status : "miss") as PointStatus,
      comment: clean(p.comment ?? ""),
    }))
    .filter((p) => p.point);

  if (!points.length) throw new AiError("模型没有给出逐条判定", undefined, raw.slice(0, 200));

  // Align with the caller's key points so the hit table always matches.
  const aligned: GradePoint[] = opts.keyPoints.map((kp, i) => {
    const hit = points.find((p) => p.point === kp) ?? points[i];
    return hit
      ? { point: kp, status: hit.status, comment: hit.comment }
      : { point: kp, status: "miss" as PointStatus, comment: "" };
  });

  const rubricLevel = Math.max(1, Math.min(5, Math.round(Number(parsed.rubricLevel ?? 3))));
  const rubricScore = Math.max(
    0,
    Math.min(15, Math.round(Number(parsed.rubricScore ?? (14 - (rubricLevel - 1) * 3)))),
  );
  const score = Math.max(
    0,
    Math.min(25, Math.round(Number(parsed.score ?? (rubricScore * 25) / 14))),
  );
  const missed = aligned.filter((p) => p.status !== "hit").map((p) => p.point);
  const highlights: GradeHighlight[] = (parsed.highlights ?? [])
    .map((h) => ({
      tone: (h.tone === "good" ? "good" : "bad") as GradeHighlightTone,
      quote: clamp(h.quote ?? "", 140),
      comment: clamp(h.comment ?? "", 100),
      suggestion: h.tone === "bad" ? clamp(h.suggestion ?? "", 140) : undefined,
    }))
    .filter((h) => h.quote && h.comment);
  const breakdown = parsed.breakdown
    ? {
        format: clamp(parsed.breakdown.format ?? "", 60),
        content: clamp(parsed.breakdown.content ?? "", 60),
        expression: clamp(parsed.breakdown.expression ?? "", 60),
        language: clamp(parsed.breakdown.language ?? "", 60),
      }
    : undefined;

  return {
    score,
    verdict: clamp(parsed.verdict ?? "", 80),
    points: aligned,
    missed,
    suggest: clamp(parsed.suggest ?? "", 160),
    rubricLevel,
    rubricScore,
    breakdown,
    highlights,
  };
}

/** 批改：扩展 / 化简 / 地道化 —— 每次只做 learner 选的那一类。 */
export async function polishEssay(opts: {
  text: string;
  genreLabel?: string;
  wordLimit?: string;
  kind?: PolishKind;
  override?: ProviderOverride;
}): Promise<PolishResult> {
  const provider = needProvider(opts.override);
  const kind: PolishKind = opts.kind ?? "expand";
  const messages = buildPolishMessages({
    text: opts.text,
    genreLabel: opts.genreLabel,
    wordLimit: opts.wordLimit,
    kind,
  });

  const raw = await chatCompletion({
    baseUrl: provider.baseUrl,
    apiKey: provider.apiKey,
    model: provider.model,
    messages,
    temperature: 0.6,
    json: true,
    maxTokens: 2600,
  });

  const parsed = extractJson(raw) as {
    polished?: string;
    variants?: { original?: string; revised?: string; reason?: string; frame?: string }[];
    upgrades?: { en?: string; zh?: string }[];
    notes?: string;
  };

  const variants: PolishVariant[] = (parsed.variants ?? [])
    .map((v) => ({
      original: cleanMultiline(v.original ?? ""),
      revised: cleanMultiline(v.revised ?? ""),
      reason: clamp(v.reason ?? "", 60),
      frame: clean(v.frame ?? "") || undefined,
    }))
    .filter((v) => v.original && v.revised)
    .slice(0, 8);

  const upgrades = (parsed.upgrades ?? [])
    .map((u) => ({ en: clean(u.en ?? ""), zh: clean(u.zh ?? "") }))
    .filter((u) => u.en)
    .slice(0, 6);

  return {
    kind,
    polished: cleanMultiline(parsed.polished ?? ""),
    variants,
    upgrades,
    notes: clamp(parsed.notes ?? "", 120),
  };
}

/** 拆解：把文本拆成可套写的段落骨架。 */
export async function structureEssay(opts: {
  text: string;
  genreLabel: string;
  skeleton: { label: string; desc: string }[];
  override?: ProviderOverride;
}): Promise<StructureResult> {
  const provider = needProvider(opts.override);
  const messages = buildStructureMessages({
    text: opts.text,
    genreLabel: opts.genreLabel,
    skeleton: opts.skeleton,
  });

  const raw = await chatCompletion({
    baseUrl: provider.baseUrl,
    apiKey: provider.apiKey,
    model: provider.model,
    messages,
    temperature: 0.4,
    json: true,
    maxTokens: 2600,
  });

  const parsed = extractJson(raw) as {
    parts?: {
      role?: string;
      label?: string;
      original?: string;
      skeleton?: string;
      zh?: string;
      slots?: string[];
    }[];
    reusable?: { en?: string; zh?: string }[];
  };

  const parts: StructurePart[] = (parsed.parts ?? [])
    .map((p) => ({
      role: clean(p.role ?? "body"),
      label: clamp(p.label ?? "", 24),
      original: cleanMultiline(p.original ?? ""),
      skeleton: cleanMultiline(p.skeleton ?? ""),
      zh: clamp(p.zh ?? "", 200),
      slots: (p.slots ?? []).map((s) => clamp(s, 40)).filter(Boolean).slice(0, 6),
    }))
    .filter((p) => p.original || p.skeleton);

  if (!parts.length) throw new AiError("模型没有给出拆解结果", undefined, raw.slice(0, 200));

  const reusable = (parsed.reusable ?? [])
    .map((r) => ({ en: clean(r.en ?? ""), zh: clean(r.zh ?? "") }))
    .filter((r) => r.en)
    .slice(0, 6);

  return { parts, reusable };
}
