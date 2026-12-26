/**
 * Does the guided-draft exercise actually cover the body paragraphs?
 *
 * Run: ./node_modules/.bin/jiti scripts/check_draft_coverage.mjs
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { buildDraft } = await import(pathToFileURL(path.join(ROOT, "src/lib/writing/draft.ts")).href);

const dir = path.join(ROOT, "public/data");
const all = [];
for (const f of readdirSync(dir).filter((x) => x.endsWith(".json") && !x.startsWith("exam-"))) {
  const d = JSON.parse(readFileSync(path.join(dir, f), "utf8"));
  if (d.meta) all.push(d);
}

let total = 0;
let bodyLines = 0, bodyBlanks = 0;
let openLines = 0, openBlanks = 0;
const perGenre = new Map();

for (const g of all) {
  for (const tpl of g.templates) {
    const d = buildDraft(g, tpl.id, all);
    if (!d) continue;
    total += 1;
    const rec = perGenre.get(g.meta.name) ?? { templates: 0, bodyLines: 0, bodyBlanks: 0 };
    rec.templates += 1;

    for (const line of d.lines) {
      const isBody = line.role === "body" || line.role === "detail";
      if (isBody) {
        bodyLines += 1;
        bodyBlanks += line.blanks.length;
        rec.bodyLines += 1;
        rec.bodyBlanks += line.blanks.length;
      } else if (line.role === "purpose" || line.role === "closing") {
        openLines += 1;
        openBlanks += line.blanks.length;
      }
    }
    perGenre.set(g.meta.name, rec);
  }
}

console.log(`可套写模板: ${total}`);
console.log(`中段(body/detail) 行数: ${bodyLines}  空位: ${bodyBlanks}`);
console.log(`首尾(purpose/closing) 行数: ${openLines}  空位: ${openBlanks}`);
console.log("");
console.log("按文体：");
for (const [name, r] of perGenre) {
  const flag = r.bodyLines === 0 ? "  <-- 中段没覆盖" : "";
  console.log(`  ${name.padEnd(12)} 模板${r.templates}  中段行${r.bodyLines}  中段空位${r.bodyBlanks}${flag}`);
}
