/** 段落在文体中承担的功能 */
export type ParagraphRole =
  | "salutation"
  | "purpose"
  | "body"
  | "detail"
  | "closing"
  | "sign-off";

export interface TemplateLine {
  en: string;
  zh: string;
}

export interface TemplateParagraph {
  role: ParagraphRole;
  /** 给学生看的段落功能名，如“目的：邀请 + 时间地点” */
  label: string;
  lines: TemplateLine[];
}

export interface WritingTemplate {
  id: string;
  name: string;
  /** 适用于哪种题目情形 */
  when: string;
  paragraphs: TemplateParagraph[];
}

export interface ModelEssay {
  promptId: string;
  templateId: string;
  paragraphs: TemplateLine[];
}

export interface PhraseGroup {
  title: string;
  items: { en: string; zh: string }[];
}

export interface PracticePrompt {
  id: string;
  /** 真题或模拟题出处 */
  source: string;
  isSichuanReal: boolean;
  title: string;
  scenario: string;
  requirements: string[];
  hints?: string[];
  wordLimit: string;
  givenOpening?: string;
  /**
   * Genre id when the prompt's genre is not the handout chapter it is listed
   * under — a real-exam paper (e.g. 介绍信, which has no handout chapter).
   */
  genreId?: string;
  /** The paper's own model answer, for real-exam prompts that carry one */
  essayParagraphs?: string[];
  /** Handout template binding + analysis for audited model answers */
  templateLabel?: string;
  analysis?: string;
}

export type GenreGroup = "letter" | "speech" | "notice" | "argument";

/** 由 scripts/extract_writing.py 生成的单个文体数据（src/data/<genre>.json） */
export interface GenreData {
  meta: {
    id: string;
    name: string;
    englishName: string;
    emoji: string;
    group: GenreGroup;
    cue: string;
    /** 越大越该先准备（依据四川近年考频） */
    priority: number;
    structure: { label: string; desc: string }[];
    tips: string[];
    examHistory: string[];
  };
  templates: WritingTemplate[];
  essays: ModelEssay[];
  phraseGroups: PhraseGroup[];
  prompts: PracticePrompt[];
}
