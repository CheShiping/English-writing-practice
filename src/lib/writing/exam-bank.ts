/**
 * Real-exam bank: every practical-writing task from the 23 province paper sets in
 * docx/英语真题Word, plus the cross-province statistics that drive AI generation.
 *
 * All content is extracted by scripts/extract_exam_bank.py →
 * scripts/classify_exam_tasks.py → scripts/build_exam_prompts.py. Nothing here is
 * hand-written English.
 */

export type ExamGenre =
  | "invitation"
  | "complaint"
  | "apology"
  | "thanks"
  | "help"
  | "recommendation"
  | "application"
  | "suggestion"
  | "introduction"
  | "speech"
  | "notice"
  | "letter"
  | "argument"
  | "opinion"
  | "cause"
  | "pros-cons"
  | "problem-solution"
  | "proverb"
  | "picture-chart"
  | "narrative";

export interface ExamPrompt {
  id: string;
  province: string;
  year: string;
  genre: ExamGenre;
  genreLabel: string;
  kind: "practical" | "argument";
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
}

export interface ExamBank {
  source: string;
  total: number;
  prompts: ExamPrompt[];
}

export interface ExamGenreStat {
  count: number;
  kind: "practical" | "argument";
  provinces: number;
  topProvinces: [string, number][];
  years: string[];
  latestYear: string;
}

export interface ExamProvinceStat {
  total: number;
  practical: number;
  argument: number;
  practicalRatio: number;
  genres: [string, number][];
  years: string[];
}

export interface ExamStats {
  source: string;
  totalTasks: number;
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

export interface ExamTask extends ExamPrompt {
  /** Only populated in the raw stats file, not in the prompt file */
  raw?: string;
}

const BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH ?? "";

export function examUrl(file: "exam-prompts" | "exam-stats"): string {
  return `${BASE_PATH}/data/${file}.json`;
}

let bankPromise: Promise<ExamBank> | null = null;
let statsPromise: Promise<ExamStats> | null = null;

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
