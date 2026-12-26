/**
 * Check what the new cloze algorithm blanks, and how the tiers distribute.
 *
 * Run: ./node_modules/.bin/jiti scripts/check_cloze.mjs
 */
import { readFileSync, readdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const { buildCloze, TIER_LABEL } = await import(
  pathToFileURL(path.join(ROOT, "src/lib/writing/cloze.ts")).href
);

const dir = path.join(ROOT, "public/data");
const tierCount = {};
let totalBlanks = 0;
let totalLines = 0;
const samples = [];

for (const file of readdirSync(dir).filter((f) => f.endsWith(".json") && !f.startsWith("exam-"))) {
  const data = JSON.parse(readFileSync(path.join(dir, file), "utf8"));
  if (!data.meta) continue;
  for (const tpl of data.templates) {
    tpl.paragraphs.forEach((p, pi) => {
      p.lines.forEach((l, li) => {
        const line = buildCloze({ ...l, role: p.role }, pi, li, data.meta.id, tpl.id);
        if (!line) return;
        totalLines += 1;
        for (const b of line.blanks) {
          totalBlanks += 1;
          tierCount[b.tier] = (tierCount[b.tier] ?? 0) + 1;
        }
        if (samples.length < 8 && line.blanks.length >= 2) {
          samples.push({
            genre: data.meta.name,
            label: p.label,
            answers: line.blanks.map((b) => `${b.answer}（${TIER_LABEL[b.tier]}）`),
          });
        }
      });
    });
  }
}

console.log(`挖空行数: ${totalLines}   空格数: ${totalBlanks}`);
console.log("\n分层分布:");
for (const [tier, n] of Object.entries(tierCount).sort((a, b) => b[1] - a[1])) {
  console.log(`  ${TIER_LABEL[tier]}: ${n} (${Math.round((n / totalBlanks) * 100)}%)`);
}

console.log("\n抽样:");
for (const s of samples) {
  console.log(`  ${s.genre} · ${s.label}`);
  console.log(`    ${s.answers.join("  |  ")}`);
}
