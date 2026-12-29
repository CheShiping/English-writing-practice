/**
 * Real-exam bank: every writing task from the 23 province paper sets in
 * docx/英语真题Word, plus the cross-province statistics shown on 真题考情.
 *
 * All content is extracted by scripts/extract_exam_bank.py →
 * scripts/classify_exam_tasks.py → scripts/build_exam_prompts.py. Nothing here is
 * hand-written English.
 *
 * Genre verdicts for 应用文 come from scripts/exam_reviewed.json (read by hand,
 * with a reason per task); scripts/audit_exam_genre.py fails the build if a
 * practical task has no verdict. There is no catch-all "letter" genre.
 */

/** The 10 practical genres, in display order; 介绍信 is folded into 推荐信. */
export const PRACTICAL_GENRES = [
  "invitation", "recommendation", "notice", "application", "speech",
  "suggestion", "thanks", "complaint", "help", "apology",
] as const;

/** The top three practical genres, marked 高频 across the site. */
export const HIGH_FREQ_GENRES: readonly string[] = PRACTICAL_GENRES.slice(0, 3);

export type ExamGenre =
  | (typeof PRACTICAL_GENRES)[number]
  | "argument"
  | "opinion"
  | "cause"
  | "pros-cons"
  | "problem-solution"
  | "proverb"
  | "picture-chart"
  | "narrative"
  | "other";

/** Display name of a genre id, shared by the chart and the practice list. */
export const EXAM_GENRE_LABEL: Record<string, string> = {
  invitation: "邀请信",
  application: "申请信",
  notice: "通知",
  speech: "演讲稿",
  suggestion: "建议信",
  recommendation: "推荐信（介绍信）",
  thanks: "感谢信",
  apology: "道歉信",
  complaint: "投诉信",
  help: "求助信",
  introduction: "介绍信",
  argument: "议论文",
  opinion: "观点选择型议论文",
  cause: "原因分析型议论文",
  "pros-cons": "利弊型议论文",
  "problem-solution": "问题解决型议论文",
  proverb: "谚语类议论文",
  "picture-chart": "图片图表类议论文",
  narrative: "记叙类议论文",
  other: "简历 / 表格",
};

export function isPracticalGenre(g: string): boolean {
  return (PRACTICAL_GENRES as readonly string[]).includes(g);
}

export interface ExamPrompt {
  id: string;
  province: string;
  year: string;
  genre: ExamGenre;
  genreLabel: string;
  kind: "practical" | "argument" | "other";
  /** Why this task was put in its genre — the evidence behind the chart */
  genreReason: string;
  source: string;
  isSichuanReal: boolean;
  title: string;
  /** The Chinese task statement, verbatim from the paper */
  scenario: string;
  /** The numbered content requirements, verbatim */
  requirements: string[];
  hints: string[];
  wordLimit: string;
  /** The opening the paper supplies */
  givenOpening: string;
  /** The paper's own model answer, one entry per paragraph */
  essayParagraphs: string[];
  /** The paper's own explanation of how the outline maps onto the answer */
  analysis: string;
  /** Handout template this audited model answer follows, when one is bound */
  templateId?: string;
  templateLabel?: string;
}

export interface ExamBank {
  source: string;
  total: number;
  prompts: ExamPrompt[];
}

/** Hand-reviewed 考情 summary for one genre (e.g. what 推荐信 actually recommends). */
export interface ExamInsightGroup {
  label: string;
  count: number;
  top?: boolean;
  taskIds: string[];
  note: string;
}

export interface ExamInsight {
  genre: string;
  title: string;
  summary: string;
  groups: ExamInsightGroup[];
  priorities: string[];
}

export interface ExamInsights {
  source: string;
  insights: ExamInsight[];
}

/** One task listed under a chart bar: enough to judge the verdict and to practise it. */
export interface ExamTaskEvidence {
  id: string;
  province: string;
  year: string;
  genre: string;
  genreLabel: string;
  kind: "practical" | "argument" | "other";
  title: string;
  scenario: string;
  requirements: string[];
  wordLimit: string;
  genreReason: string;
  source: string;
}

export interface ExamGenreStat {
  count: number;
  kind: "practical" | "argument" | "other";
  label: string;
  highFreq?: boolean;
  provinces: number;
  topProvinces: [string, number][];
  years: string[];
  latestYear: string;
  /** The tasks that make up `count`, newest paper first */
  tasks: ExamTaskEvidence[];
}

export interface ExamProvinceStat {
  total: number;
  practical: number;
  argument: number;
  other: number;
  practicalRatio: number;
  genres: [string, number][];
  years: string[];
}

export interface ExamStats {
  source: string;
  totalTasks: number;
  essayTasks: number;
  otherTasks: number;
  provinces: number;
  byGenre: Record<string, ExamGenreStat>;
  byProvince: Record<string, ExamProvinceStat>;
  conventions: {
    应用文占比: number;
    议论文占比: number;
    给出开头结尾比例: number;
    明确字数要求比例: number;
    带编号提纲比例: number;
    提供参考词汇比例: number;
    平均提纲条数: number;
    最常见词数要求: [string, number][];
    "平均题面长度(字)": number;
  };
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function examUrl(file: "exam-prompts" | "exam-stats" | "exam-insights"): string {
  return `${BASE_PATH}/data/${file}.json`;
}

let bankPromise: Promise<ExamBank> | null = null;
let statsPromise: Promise<ExamStats> | null = null;
let insightsPromise: Promise<ExamInsights> | null = null;

/** Browser-side loader. */
export function fetchExamBank(): Promise<ExamBank> {
  if (!bankPromise) {
    bankPromise = fetch(examUrl("exam-prompts"))
      .then((r) => {
        if (!r.ok) throw new Error("无法加载真题题库");
        return r.json() as Promise<ExamBank>;
      })
      .catch((e) => {
        bankPromise = null;
        throw e;
      });
  }
  return bankPromise;
}

/** Browser-side loader. */
export function fetchExamStats(): Promise<ExamStats> {
  if (!statsPromise) {
    statsPromise = fetch(examUrl("exam-stats"))
      .then((r) => {
        if (!r.ok) throw new Error("无法加载考情统计");
        return r.json() as Promise<ExamStats>;
      })
      .catch((e) => {
        statsPromise = null;
        throw e;
      });
  }
  return statsPromise;
}

/** Browser-side loader for hand-reviewed 考情 summaries. */
export function fetchExamInsights(): Promise<ExamInsights> {
  if (!insightsPromise) {
    insightsPromise = fetch(examUrl("exam-insights"))
      .then((r) => {
        if (!r.ok) throw new Error("无法加载考情总结");
        return r.json() as Promise<ExamInsights>;
      })
      .catch((e) => {
        insightsPromise = null;
        throw e;
      });
  }
  return insightsPromise;
}

/** Practical tasks only — the ones a learner can drill with a template. */
export function practicalPrompts(bank: ExamBank): ExamPrompt[] {
  return bank.prompts.filter((p) => p.kind === "practical");
}

/** Tasks of one genre, newest paper first. */
export function promptsOfGenre(bank: ExamBank, genre: string): ExamPrompt[] {
  return bank.prompts
    .filter((p) => p.genre === genre)
    .sort((a, b) => Number(b.year) - Number(a.year));
}
