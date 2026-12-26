/**
 * Why do the body paragraphs fail to align in the guided-draft exercise?
 *
 * Run: ./node_modules/.bin/jiti scripts/debug_align.mjs [genre]
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { alignLine, usableAnswers } = await import(
  pathToFileURL(path.join(ROOT, "src/lib/writing/draft.ts")).href
);

const genreId = process.argv[2] || "invitation";
const g = JSON.parse(readFileSync(path.join(ROOT, `public/data/${genreId}.json`), "utf8"));
const tpl = g.templates[0];
const essay = g.essays[0];

console.log(`体裁: ${g.meta.name} | 模板: ${tpl.name} | 范文: ${essay.promptId}`);
console.log("\n== 模板行 vs 整篇范文 ==");
const whole = essay.paragraphs.map((x) => x.en).join(" ");
tpl.paragraphs.forEach((p, pi) => {
  p.lines.forEach((l, li) => {
    const res = alignLine(l.en, whole);
    const ok = res ? usableAnswers(res) : false;
    console.log(
      `P${pi}[${p.role}] L${li}: ${res ? "align=" + JSON.stringify(res).slice(0, 110) : "null"}  usable=${ok}`,
    );
  });
});

console.log("\n== 范文段落 ==");
essay.paragraphs.forEach((e, i) => console.log(`  ${i}: ${e.en.slice(0, 110)}`));
