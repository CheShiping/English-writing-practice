/**
 * Local mock model service.
 *
 * The real provider gateway is not reachable from every environment, so this
 * server stands in for it: it speaks the OpenAI Chat Completions protocol and
 * returns well-formed JSON for each of the four AI jobs. It proves the request
 * shapes, the prompt wiring, the JSON extraction and the result alignment —
 * it does not prove model quality.
 *
 * Run:  node scripts/mock-llm.mjs [port]
 * Then: LLM_BASE_URL=http://127.0.0.1:3999/v1 LLM_API_KEY=mock LLM_MODEL=mock-model
 */

import { createServer } from "node:http";

const port = Number(process.argv[2] ?? 3999);

const GRADE_PAYLOAD = {
  rubricLevel: 2,
  rubricScore: 11,
  score: 20,
  verdict: "要点基本写全，注意事项展开不足。",
  breakdown: {
    format: "称呼与落款齐全",
    content: "主要内容写到",
    expression: "表达清楚",
    language: "有个别语法错误",
  },
  highlights: [
    { tone: "good", quote: "I am writing to invite you to a wonderful event", comment: "开头直接点明写信目的" },
    { tone: "bad", quote: "Please come to our activity", comment: "语气偏口语、不够得体", suggestion: "改成 We would be extremely honored if you could join us." },
  ],
  points: [],
  missed: [],
  suggest: "把注意事项单独写成一句，用 Please note that 起头。",
};

const POLISH_PAYLOAD = {
  polished:
    "Dear Prof. Smith,\n\nI am writing to invite you to a wonderful event, the World Earth Day mountain climbing. It will be held on April 22nd at 8:00 a.m. at the foot of Green Mountain.\n\nThis event is going to be a great opportunity to raise awareness of environmental protection. We will pick up litter along the way to keep the mountain clean. What is more, we will share small ideas for protecting the environment after reaching the top.\n\nWe would be extremely honored if you could join us. Please let me know if you are able to attend by April 18th.\n\nBest regards,\nLi Xia",
  variants: [
    {
      original: "It is very good.",
      revised: "It is a great opportunity to raise awareness of environmental protection.",
      reason: "展开成有内容的句子",
      frame: "It is a great opportunity to…",
    },
    {
      original: "We will, in the course of which we intend to, undertake the collection of litter.",
      revised: "We will pick up litter along the way.",
      reason: "长句化简",
      frame: "We will ______ along the way.",
    },
    {
      original: "Please come to our activity.",
      revised: "We would be extremely honored if you could join us.",
      reason: "中式表达改地道",
      frame: "We would be extremely honored if you could…",
    },
  ],
  upgrades: [
    { en: "It is a great opportunity to…", zh: "这是一个……的好机会" },
    { en: "What is more, …", zh: "此外，……" },
    { en: "We would be extremely honored if you could…", zh: "如果您能……我们将不胜荣幸" },
    { en: "Please let me know if you are able to attend by…", zh: "请在……前告知我您是否能参加" },
  ],
  notes: "整体通顺，主要问题是第二段展开不足。",
};

const STRUCTURE_PAYLOAD = {
  parts: [
    {
      role: "salutation",
      label: "称呼",
      original: "Dear Prof. Smith,",
      skeleton: "Dear ______（称呼）,",
      zh: "亲爱的史密斯教授：",
      slots: ["称呼"],
    },
    {
      role: "purpose",
      label: "表明目的 + 时间地点",
      original: "I am writing to invite you to a wonderful event...",
      skeleton: "I am writing to invite you to ______（活动名称）. It will be held on ______（日期）at ______（时间）in ______（地点）.",
      zh: "我写信邀请你参加……",
      slots: ["活动名称", "日期", "时间", "地点"],
    },
    {
      role: "body",
      label: "活动目的 + 内容",
      original: "This event is going to be a great opportunity to...",
      skeleton: "This event is going to be a great opportunity to ______（活动目的）. There will be ______（活动1）.",
      zh: "这个活动将是一个绝佳的机会……",
      slots: ["活动目的", "活动1"],
    },
    {
      role: "closing",
      label: "期待 + 回复期限",
      original: "We would be extremely honored if you could join us...",
      skeleton: "We would be extremely honored if you could join us. Please let me know if you are able to attend by ______（回复日期）.",
      zh: "如果您能加入我们，我们将倍感荣幸……",
      slots: ["回复日期"],
    },
    {
      role: "sign-off",
      label: "落款",
      original: "Best regards,\nLi Xia",
      skeleton: "Best regards,\n______（署名）",
      zh: "致以最诚挚的问候，李夏",
      slots: ["署名"],
    },
  ],
  reusable: [
    { en: "I am writing to invite you to…", zh: "我写信是为了邀请你参加……" },
    { en: "It will be held on… at… in…", zh: "它将于……举行" },
    { en: "This event is going to be a great opportunity to…", zh: "这个活动将是一个绝佳的机会……" },
    { en: "We would be extremely honored if you could join us.", zh: "如果您能加入我们，我们将倍感荣幸" },
  ],
};

const GENERATE_PAYLOAD = {
  title: "邀请信：世界读书日读书分享会",
  scenario:
    "假设你是李夏，你校英语协会将于 4 月 23 日举办世界读书日读书分享会，请你给外教 Smith 教授写一封邀请信，请他参加活动并做简短分享。",
  requirements: ["活动目的与时间地点", "活动主要安排", "对他分享的期待"],
  wordLimit: "约 100 词",
  givenOpening: "Dear Prof. Smith,",
  hints: ["World Book Day", "book sharing", "reading habits"],
  whyThisTopic: "四川近 5 年连考两年邀请信，话题多为校园活动加外教互动。",
  keyPoints: [
    "写清活动名称、时间与地点",
    "说明活动目的是培养阅读习惯",
    "交代读书分享会的具体安排",
    "表达期待并请他回复",
  ],
  referenceAnswer:
    "Dear Prof. Smith,\n\nI am writing to invite you to our World Book Day sharing session on April 23rd at 3 p.m. in the library. The activity aims to help students build good reading habits. We will have four students share their favourite books, and there will be a short discussion afterwards. It would be a great honour if you could give us a few words of advice on reading. Please let me know if you are able to attend.\n\nBest regards,\nLi Xia",
};

/** Build a grade payload that echoes the caller's own key points. */
function buildGradePayload(userMsg) {
  const points = [];
  const re = /^\s*(\d+)\.\s*(.+)$/gm;
  let m;
  while ((m = re.exec(userMsg)) !== null) {
    const idx = Number(m[1]) - 1;
    if (!points[idx]) points[idx] = { point: m[2].trim(), status: "hit", comment: "写到了" };
  }
  const cleaned = points.filter(Boolean);
  for (const p of cleaned) {
    if (p.point.includes("注意事项")) {
      p.status = "partial";
      p.comment = "只写了一半";
    }
  }
  return {
    ...GRADE_PAYLOAD,
    points: cleaned,
    missed: cleaned.filter((p) => p.status !== "hit").map((p) => p.point),
  };
}

const server = createServer(async (req, res) => {
  let body = "";
  for await (const c of req) body += c;

  let reqJson = {};
  try {
    reqJson = JSON.parse(body || "{}");
  } catch {
    /* keep the empty object */
  }

  const userMsg = reqJson.messages?.find((m) => m.role === "user")?.content ?? "";

  let payload;
  if (userMsg.includes("【评分要点")) {
    payload = buildGradePayload(userMsg);
  } else if (userMsg.includes("待拆解文本")) {
    payload = STRUCTURE_PAYLOAD;
  } else if (userMsg.includes("【学生作文】")) {
    payload = POLISH_PAYLOAD;
  } else {
    payload = GENERATE_PAYLOAD;
  }

  res.writeHead(200, { "content-type": "application/json" });
  res.end(JSON.stringify({ choices: [{ message: { content: JSON.stringify(payload) } }] }));
});

server.listen(port, () => console.log(`mock llm on ${port}`));
