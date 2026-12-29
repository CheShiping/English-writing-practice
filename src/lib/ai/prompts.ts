/**
 * Prompt templates for the four AI jobs:
 *
 *   1. generate  — 出题：按真题考情生成一道新的应用文 / 议论文题
 *   2. grade     — 评分：按四川阅卷口径逐条打分，给出 25 分制得分
 *   3. polish    — 批改：好词好句扩展 / 复杂句化简 / 不地道表达改写
 *   4. structure — 拆解：把范文或自己的作文拆成「开头 / 主体各段 / 结尾」的套写骨架
 *
 * The generation prompt is anchored on the statistics computed from the real
 * papers (public/data/exam-stats.json): the outline length, the word limit, the
 * way the opening is given, and the genre conventions.
 */

import type { ExamGenreStat, ExamPrompt } from "@/lib/writing/exam-bank";

export const SYSTEM_GENERATE = [
  "你是一名专升本英语写作命题老师，负责出「应用文 / 议论文」写作题。",
  "题目必须严格贴合给定省份的真题考情：体裁、提纲条数、字数要求、开头是否给出，都按【考情依据】来。",
  "题目要能真实考到：不能超纲、不能与给出的真题重复。",
  "只输出 JSON，不要任何解释、不要 Markdown 代码块。",
].join("\n");

export interface GenerateContext {
  genre: string;
  genreLabel: string;
  kind: "practical" | "argument";
  /** Cross-province statistics for this genre */
  stat?: ExamGenreStat;
  /** Real papers of the same genre, used as style anchors (not to be copied) */
  anchors: ExamPrompt[];
  /** The province the learner is preparing for */
  province: string;
  /** How hard the generated task should be */
  difficulty: 1 | 2 | 3;
}

export function buildGenerateMessages(ctx: GenerateContext): { role: "system" | "user"; content: string }[] {
  const { genre, genreLabel, kind, stat, anchors, province, difficulty } = ctx;

  const level =
    difficulty === 1 ? "基础：题面短、提纲只有 2 条、给足提示词" : difficulty === 2 ? "标准：贴近该体裁近年的真实题面" : "较难：提纲更细、需要自己组织细节";

  // The anchors show the shape of a real paper; the model must not reuse them.
  const anchorText = anchors
    .slice(0, 6)
    .map((a, i) => {
      const ol = a.requirements.length ? a.requirements.join(" / ") : "（无编号提纲）";
      return [
        `  样例 ${i + 1}（${a.source}，${a.genreLabel}）：${a.title}`,
        `    题面：${a.scenario.replace(/\n/g, " ").slice(0, 180)}`,
        `    提纲：${ol}`,
        `    字数：${a.wordLimit}；给定开头：${a.givenOpening ? "有" : "无"}`,
      ].join("\n");
    })
    .join("\n");

  // Statistics drive the shape of the new paper.
  const convention = stat
    ? [
        `  该体裁在 ${stat.provinces} 个省份考过，共 ${stat.count} 次；最近年份 ${stat.latestYear}。`,
        `  该体裁常见提纲条数：${Math.max(2, Math.round(stat.count / Math.max(stat.count, 1)))} 条左右（参考同体裁真题）。`,
        `  常考省份：${stat.topProvinces.map(([p, c]) => `${p}(${c})`).join("、")}。`,
      ].join("\n")
    : "";

  const outlineCount = kind === "practical" ? 3 : 3;
  const wordLimit = 100;

  const user = [
    `【目标省份】${province}`,
    `【体裁】${genreLabel}（${genre}，${kind === "practical" ? "应用文" : "议论文"}）`,
    `【难度】${level}`,
    ``,
    `【考情依据】`,
    convention || "  （暂无统计数据，按四川卷口径：约 100 词、3 条提纲、应用文给称呼与开头）",
    ``,
    `【同体裁真题样例（只作体裁与格式参考，严禁照抄题目或话题）】`,
    anchorText || "  （无样例）",
    ``,
    "请出一道**新的**写作题，并严格输出下面这个 JSON：",
    JSON.stringify(
      {
        title: "中文题目名（6-16 字，点出话题和体裁）",
        scenario: "中文题面正文。应用文要写清身份、对象、写信/发言的目的；议论文要写清主题",
        requirements: ["内容要点1", "内容要点2", "内容要点3"],
        wordLimit: `约 ${wordLimit} 词`,
        givenOpening: "应用文给出的称呼与开头（议论文填空）",
        hints: ["参考词汇1", "参考词汇2"],
        whyThisTopic: "为什么这个话题贴合该省考情（40 字以内，给学生看）",
        keyPoints: ["评分要点1", "评分要点2", "评分要点3", "评分要点4"],
        referenceAnswer: "参考范文（100 词左右，分 3-4 段）",
      },
      null,
      1,
    ),
    "",
    "要求：",
    `1. requirements 必须是 ${outlineCount} 条左右的内容要点，每条 6-20 字，是「要写什么」而不是「怎么写」；`,
    "2. 不得出现「如图」「下图」「材料中」这类依赖外部材料的表述；",
    "3. 应用文的 givenOpening 必须包含顶格称呼（如 Dear Prof. Smith,）和一句自然开头，且题面要说明「开头已给出，不计入总词数」；",
    "4. keyPoints 是阅卷时逐条核对的内容要点，2-6 条，每条不超过 40 字；",
    "5. referenceAnswer 必须真的把 requirements 全部写进去，不要写「内容略」；",
    "6. 话题要贴近大学生生活、校园活动、校园环保、朋友邀约、外教互动、求职申请等该体裁高频场景。",
  ].join("\n");

  return [
    { role: "system", content: SYSTEM_GENERATE },
    { role: "user", content: user },
  ];
}

export const SYSTEM_GRADE = [
  "你是一名严格的专升本英语作文阅卷老师，按《四川省普通专升本〈大学英语〉作文评分细则》打分，最终折算为 25 分制。",
  "细则原文：本题按综合方式评分，从格式、表达和语言三个方面衡量，只给一个整体印象分。分数可分为以下 5 个等级：",
  "①14 分：格式正确，内容完整，表达清楚，有一些语法错误，可以有个别句子结构上的错误。",
  "②11 分：格式基本正确，内容较完整，表达上清楚，有一些语法错误，可以有个别句子结构上的错误。",
  "③8 分：格式基本正确，内容大致完整，表达勉强理解，有较多的语法错误，包括少量严重错误。",
  "④5 分：格式勉强说得过去，内容不完整，但没有离题，表达上有较大困难，语言有很多错误，有一些严重错误。",
  "⑤2 分：格式不正确，内容表达不清楚，语言支离破碎存在明显的用词错误，仅有个别句正确。",
  "如果试卷的得分高于或低于某个等级，则应加一分或减一分，例如高于 14 分得 15 分，低于 8 分者给 7 分等等；如果不按提示写作或语言表达完全无法理解，应给低分；字数不够时应扣分，每少 10 个词扣一分。",
  "【25 分制换算】先按上面细则判档与加减分，得到 14 分制原始分 rubricScore（0–15），再按 ×25/14 四舍五入换算为 score（0–25）：14→25、11→20、8→14、5→9、2→4；字数每少 10 词扣 1 分。",
  "判定要宽容于同义表述、不同顺序和简单缩写；但要点确实没写，不得算命中。",
  "highlights 里必须直接引用考生作文中的原文片段：good 是做得好的句子/用词，bad 是有问题的句子/用词并给出具体改法；不许编造作文里没有的句子。",
  "只输出 JSON，不要任何解释或 Markdown 代码块。",
].join("\n");

export interface GradeContext {
  /** 题目名 */
  title: string;
  /** 中文题面 */
  scenario?: string;
  /** 内容要点，逐条判定 */
  keyPoints: string[];
  /** 题目给的称呼/开头 */
  givenOpening?: string;
  /** 词数要求，如 "约 100 词" */
  wordLimit?: string;
  /** 参考范文 */
  referenceAnswer?: string;
  /** 考生作答 */
  userAnswer: string;
}

export function buildGradeMessages(ctx: GradeContext): { role: "system" | "user"; content: string }[] {
  const user = [
    `【题目】${ctx.title}`,
    ctx.scenario ? `【中文题面】\n${ctx.scenario}` : "",
    ctx.givenOpening ? `【题目已给开头】${ctx.givenOpening}（考生必须沿用，不计入词数）` : "",
    ctx.wordLimit ? `【字数要求】${ctx.wordLimit}` : "",
    `【评分要点（逐条判定）】`,
    ctx.keyPoints.map((p, i) => `  ${i + 1}. ${p}`).join("\n"),
    ctx.referenceAnswer ? `【参考范文】\n${ctx.referenceAnswer}` : "",
    `【考生作答】`,
    ctx.userAnswer || "（考生未作答）",
    "",
    "请严格输出下面这个 JSON：",
    JSON.stringify(
      {
        rubricLevel: 1,
        rubricScore: 14,
        score: 25,
        verdict: "一句话总评（40 字以内）",
        breakdown: {
          format: "格式评价（20 字以内）",
          content: "内容完整度评价（20 字以内）",
          expression: "表达清晰度评价（20 字以内）",
          language: "语法与用词评价（20 字以内）",
        },
        highlights: [
          { tone: "good", quote: "作文中的原句片段", comment: "好在哪（30 字以内）" },
          { tone: "bad", quote: "作文中的原句片段", comment: "问题在哪（30 字以内）", suggestion: "具体怎么改（40 字以内）" },
        ],
        points: [
          { point: "评分要点原文", status: "hit|partial|miss", comment: "为什么命中/部分命中/漏了（20 字以内）" },
        ],
        missed: ["漏掉的要点原文"],
        suggest: "下次怎么答更稳（60 字以内）",
      },
      null,
      1,
    ),
    "",
    "要求：",
    "1. points 的条数必须与评分要点条数一致，point 字段原文照抄；status 只能是 hit / partial / miss；",
    "2. rubricLevel 取 1–5（1=14 分档，2=11 分档，3=8 分档，4=5 分档，5=2 分档），rubricScore 为按细则加减与字数扣分后的 14 分制原始分；",
    "3. score 是 0–25 的整数，由 rubricScore × 25/14 四舍五入得到（14→25、11→20、8→14、5→9、2→4），不要脱离细则随意给分；",
    "4. highlights 给 3–5 条，至少 1 条 good、至少 1 条 bad，quote 必须逐字出自考生作答；bad 必须带 suggestion；",
    "5. 考生未作答时 score / rubricScore 给 0，所有要点 status 记 miss，highlights 给空数组；",
    "6. 字数不够按细则每少 10 词扣 1 分，并在 language 或 verdict 里点明。",
  ]
    .filter(Boolean)
    .join("\n");

  return [
    { role: "system", content: SYSTEM_GRADE },
    { role: "user", content: user },
  ];
}

export const SYSTEM_POLISH = [
  "你是一名专升本英语写作coach，负责给学生的作文做精修。",
  "三类活都要干：把平淡的句子扩展成好词好句、把复杂到读不懂的句子化简、把不地道的表达改成地道说法。",
  "所有改动必须保留原意、保留学生自己的信息，不能替他重写成一篇范文。",
  "只输出 JSON，不要任何解释或 Markdown 代码块。",
].join("\n");

export interface PolishContext {
  text: string;
  /** 目标文体，用于判断语气是否得体 */
  genreLabel?: string;
  /** 词数要求 */
  wordLimit?: string;
  /** 只做这一类改动 */
  kind?: "expand" | "simplify" | "naturalize";
}

const POLISH_KIND_RULES: Record<string, string> = {
  expand:
    "扩展：把平淡、无信息量的句子换成有内容的好句。用升级过的词（更准确的动词、更具体的名词）、加一个细节或一个从句，但**不新增学生没写过的信息**（时间、地点、人名、承诺都不许自己编）。",
  simplify:
    "化简：把绕口的复杂句拆成读得懂的句子。去掉不必要的嵌套和从句，长句拆成短句，语序改成英语习惯的顺序。**意思一个字都不能少。**",
  naturalize:
    "地道：把中式英语改成地道说法。例如「请你参加我们的活动」→「We would be greatly honored if you could join us」、「我非常希望」→「I would be very grateful to」。语气要符合书信/演讲的得体程度，不要改成口语。",
};

export function buildPolishMessages(ctx: PolishContext): { role: "system" | "user"; content: string }[] {
  const kindRule = ctx.kind ? POLISH_KIND_RULES[ctx.kind] : "三类活都要做：扩展、化简、地道化。";

  const user = [
    ctx.genreLabel ? `【文体】${ctx.genreLabel}` : "",
    ctx.wordLimit ? `【字数要求】${ctx.wordLimit}` : "",
    `【本次任务】`,
    kindRule,
    `【学生作文】`,
    ctx.text || "（空）",
    "",
    "请严格输出下面这个 JSON：",
    JSON.stringify(
      {
        polished: "改好的完整段落（保持原段落结构）",
        variants: [
          {
            original: "原句片段（照抄作文里出现的文字）",
            revised: "改后的句子",
            reason: "为什么改（20 字以内）",
            frame: "可以套用的句型（英文）",
          },
        ],
        upgrades: [{ en: "升级后的好词好句", zh: "中文意思" }],
        notes: "整体评语（50 字以内）",
      },
      null,
      1,
    ),
    "",
    "要求：",
    "1. variants 最多 8 条，每条 original 必须是作文里真实出现的片段，不要编造；",
    "2. 每条只改一个点：扩展就是加信息量，化简就是拆长句，地道就是换说法；",
    "3. frame 给出这个改动背后的可套用句型，学生要能搬到别的题上；",
    "4. upgrades 给 3-5 条可以直接套进这篇文章的好词好句；",
    "5. 不要增加作文里没有的信息，也不要删掉要点。",
  ]
    .filter(Boolean)
    .join("\n");

  return [
    { role: "system", content: SYSTEM_POLISH },
    { role: "user", content: user },
  ];
}

export const SYSTEM_STRUCTURE = [
  "你是一名专升本英语写作coach，负责把一篇范文或学生作文拆成可套写的骨架。",
  "拆解必须对应真实段落：每一段都要说清它在整篇里承担什么功能、以及可以套什么句型。",
  "只输出 JSON，不要任何解释或 Markdown 代码块。",
].join("\n");

export interface StructureContext {
  text: string;
  genreLabel: string;
  /** The genre's paragraph skeleton from the course handouts */
  skeleton: { label: string; desc: string }[];
}

export function buildStructureMessages(ctx: StructureContext): { role: "system" | "user"; content: string }[] {
  const user = [
    `【文体】${ctx.genreLabel}`,
    `【该文体的标准段落骨架（拆解要对齐它）】`,
    ctx.skeleton.map((s) => `  ${s.label}：${s.desc}`).join("\n"),
    `【待拆解文本】`,
    ctx.text || "（空）",
    "",
    "请严格输出下面这个 JSON：",
    JSON.stringify(
      {
        parts: [
          {
            role: "salutation|purpose|body|detail|closing|sign-off",
            label: "这一段的功能（6-12 字）",
            original: "这一段的原文（照抄）",
            skeleton: "这一段对应的套写骨架（英文句子，含 ______ 空位）",
            zh: "这一段的意思",
            slots: ["这一段要替换的内容（中文）"],
          },
        ],
        reusable: [{ en: "可以套用到别的题目的句型", zh: "中文" }],
      },
      null,
      1,
    ),
    "",
    "要求：",
    "1. parts 的条数必须与原文实际段落数一致（称呼和落款单独成段也要算）；",
    "2. original 必须是原文真实内容，不要改写；",
    "3. skeleton 是可复用的英文模板句，用 ______（中文提示）标出要替换的部分；",
    "4. role 只能是 salutation / purpose / body / detail / closing / sign-off；",
    "5. reusable 给 3-5 条能直接搬到其他题目的句型。",
  ].join("\n");

  return [
    { role: "system", content: SYSTEM_STRUCTURE },
    { role: "user", content: user },
  ];
}
