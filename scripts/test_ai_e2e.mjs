/**
 * End-to-end check of the AI layer against the real model service.
 *
 * Run:  node --experimental-strip-types scripts/test_ai_e2e.mjs
 *
 * Needs LLM_BASE_URL / LLM_API_KEY / LLM_MODEL in the environment.
 * It exercises all four AI jobs with the real exam bank as the anchor:
 *   generate -> grade -> polish -> structure
 */

import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");

const { generateTask, gradeEssay, polishEssay, structureEssay } = await import(
  pathToFileURL(path.join(ROOT, "src/lib/ai/service.ts")).href
);

const stats = JSON.parse(readFileSync(path.join(ROOT, "public/data/exam-stats.json"), "utf8"));
const prompts = JSON.parse(readFileSync(path.join(ROOT, "public/data/exam-prompts.json"), "utf8"));

function line(t) {
  console.log(`\n${"=".repeat(70)}\n${t}\n${"=".repeat(70)}`);
}

const GENRE = process.argv[2] || "invitation";
const stat = stats.byGenre[GENRE];
const anchors = prompts.prompts.filter((p) => p.genre === GENRE).slice(0, 6);

line(`1. 出题 · ${GENRE}`);
const task = await generateTask({
  genre: GENRE,
  genreLabel: GENRE,
  kind: stat?.kind ?? "practical",
  stat,
  anchors,
  province: "四川",
  difficulty: 2,
});
console.log("标题:", task.title);
console.log("题面:", task.scenario);
console.log("提纲:", task.requirements);
console.log("字数:", task.wordLimit, "| 开头:", task.givenOpening);
console.log("参考词汇:", task.hints);
console.log("为什么考:", task.whyThisTopic);
console.log("评分要点:", task.keyPoints);
console.log("参考范文:\n" + task.referenceAnswer);

line("2. 评分 · 一篇完整作答");
const good =
  `${task.givenOpening || "Dear Sir or Madam,"}\n\n` +
  `I am writing to ${task.title}. First, ${task.requirements[0] ?? "the purpose"}. ` +
  `Second, ${task.requirements[1] ?? "the arrangement"}. ` +
  `Last, ${task.requirements[2] ?? "the closing"}. ` +
  `We would be grateful if you could join us. I am looking forward to your early reply.`;
const graded = await gradeEssay({
  title: task.title,
  scenario: task.scenario,
  keyPoints: task.keyPoints,
  givenOpening: task.givenOpening,
  wordLimit: task.wordLimit,
  referenceAnswer: task.referenceAnswer,
  userAnswer: good,
});
console.log("分数:", graded.score, "/ 25");
console.log("总评:", graded.verdict);
for (const p of graded.points) console.log(`  [${p.status}] ${p.point} — ${p.comment}`);
console.log("漏写:", graded.missed);
console.log("建议:", graded.suggest);

line("3. 评分 · 一篇没写要点短文");
const bad = gradeEssay({
  title: task.title,
  scenario: task.scenario,
  keyPoints: task.keyPoints,
  userAnswer: "Dear Sir or Madam,\n\nI am very happy. Thank you.",
});
console.log("短文分数:", (await bad).score, "/ 25", "| 漏写:", (await bad).missed.length, "条");

line("4. 批改 · 扩展 / 化简 / 地道化");
const polished = await polishEssay({
  text: "I am writing to invite you to a wonderful event. It is very good. There will be many fun things. We all very happy. Please come.",
  genreLabel: "邀请信",
  wordLimit: "约 100 词",
  kind: "expand",
});
console.log("润色后:\n" + polished.polished);
console.log("\n逐句改动:");
for (const c of polished.variants) {
  console.log(`  ${c.original}`);
  console.log(`      → ${c.revised}`);
  console.log(`      ${c.reason}${c.frame ? " | 可套用: " + c.frame : ""}`);
}
console.log("\n可套用句型:");
for (const u of polished.upgrades) console.log(`  ${u.en}  // ${u.zh}`);
console.log("评语:", polished.notes);

line("5. 拆解 · 套写骨架");
const structured = await structureEssay({
  text: task.referenceAnswer || good,
  genreLabel: "邀请信",
  skeleton: [
    { label: "第一段", desc: "打招呼 + 写信目的：邀请对方参加某活动（点明活动名称、时间、地点）" },
    { label: "第二段", desc: "活动目的 + 活动内容（写全题目给出的要点）" },
    { label: "第三段", desc: "注意事项（穿着、携带物品、安全、准时）" },
    { label: "第四段", desc: "表达期待 + 请对方在某个日期前回复" },
  ],
});
for (const p of structured.parts) {
  console.log(`\n  [${p.role}] ${p.label}`);
  console.log(`    原文: ${p.original.slice(0, 100)}`);
  console.log(`    骨架: ${p.skeleton.slice(0, 140)}`);
  if (p.slots.length) console.log(`    空位: ${p.slots.join(" / ")}`);
}
console.log("\n可复用句型:");
for (const r of structured.reusable) console.log(`  ${r.en}  // ${r.zh}`);

line("全部通过");
