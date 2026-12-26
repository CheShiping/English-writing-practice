/**
 * Check what the paragraph scaffold produces for the Sichuan papers.
 *
 * Run: ./node_modules/.bin/jiti scripts/check_scaffold.mjs
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { buildScaffold, canCarry } = await import(
  pathToFileURL(path.join(ROOT, "src/lib/writing/scaffold.ts")).href
);

const dir = path.join(ROOT, "public/data");
const genres = readdirSync(dir)
  .filter((f) => f.endsWith(".json") && !f.startsWith("exam-"))
  .map((f) => JSON.parse(readFileSync(path.join(dir, f), "utf8")))
  .filter((g) => g.meta);

let totalPrompts = 0;
let covered = 0;
const failures = [];

for (const g of genres) {
  for (const p of g.prompts) {
    const essay = g.essays.find((e) => e.promptId === p.id);
    if (!essay) continue;
    const tpl = g.templates.find((t) => t.id === essay.templateId) ?? g.templates[0];
    const sc = buildScaffold(p, tpl);
    totalPrompts += 1;
    if (sc.points.length) covered += 1;
    const carry = canCarry(tpl, sc);
    if (!carry.ok) failures.push({ genre: g.meta.name, prompt: p.title, reason: carry.reason });
  }
}

console.log(`有范文的题目: ${totalPrompts}，能拆出要点的: ${covered}`);
console.log(`\n套不进模板的: ${failures.length}`);
for (const f of failures.slice(0, 10)) {
  console.log(`  ${f.genre} · ${f.prompt}`);
  console.log(`     ${f.reason}`);
}

console.log("\n== 四川真题的段落骨架 ==");
const scGenres = ["invitation"];
for (const g of genres) {
  if (!scGenres.includes(g.meta.id)) continue;
  console.log(`\n【${g.meta.name}】`);
  for (const p of g.prompts) {
    if (!p.isSichuanReal) continue;
    const essay = g.essays.find((e) => e.promptId === p.id);
    if (!essay) continue;
    const tpl = g.templates.find((t) => t.id === essay.templateId) ?? g.templates[0];
    const sc = buildScaffold(p, tpl);
    console.log(`\n  ${p.title} (${p.source})`);
    console.log(`  提纲: ${p.requirements.join(" | ")}`);
    for (const pt of sc.points) {
      console.log(`    ${pt.index}. ${pt.text}`);
      console.log(`       段落 P${pt.paraIndex} [${pt.role}] ${pt.label}`);
      console.log(`       句型: ${pt.frame}`);
    }
  }
}
