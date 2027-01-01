#!/usr/bin/env node
/**
 * Browser smoke gate — the project's real "did it actually work?" check.
 *
 * Type checking and `next build` both passed right before the homepage froze with an
 * infinite requestAnimationFrame loop, so static checks alone are not enough proof.
 * This script renders every route in headless Chrome over CDP and fails on:
 *   - console errors,
 *   - horizontal overflow (page wider than the viewport),
 *   - a route whose key content never paints,
 *   - a missing two-row genre rail or its cards (empty data would render zero cards),
 *   - a genre rail card without its line icon (emoji are not icons).
 *
 * Usage:
 *   npm run build && npm start        # then, in another shell:
 *   node scripts/verify_ui.mjs
 *   node scripts/verify_ui.mjs --base http://localhost:3458 --port 9333
 *
 * Chrome is auto-located; override with CHROME_PATH.
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const BASE = arg("base", "http://localhost:3458");
const PORT = Number(arg("port", "9333"));
const SETTLE = Number(arg("settle", "1600"));

const ROUTES = [
  { path: "/", key: "作文不知道怎么准备", expect: ({ rows, railCards, railIcons, cardEmoji }) => rows === 2 && railIcons.every((n, i) => n === railCards[i]) && cardEmoji === 0, label: "两排应用文" },
  { path: "/memorize", key: "段落骨架" },
  { path: "/draft", key: "这个文体有哪些题" },
  { path: "/mock", key: "可选题目" },
  { path: "/ai", key: "AI 服务" },
  { path: "/patterns", key: "高频共性" },
  { path: "/cycle", key: "走完循环的应用文" },
];

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "google-chrome",
  "chromium",
].filter(Boolean);

const fail = (msg) => {
  console.error(`\nFAIL: ${msg}`);
  process.exit(1);
};

const chrome = CHROME_CANDIDATES.find((p) => fs.existsSync(p)) ?? CHROME_CANDIDATES.at(-1);
if (!chrome) fail("Chrome not found. Set CHROME_PATH.");

try {
  const head = await fetch(`${BASE}/`, { signal: AbortSignal.timeout(4000) });
  if (!head.ok) fail(`${BASE}/ returned ${head.status}`);
} catch {
  fail(`${BASE} is not reachable. Run "npm run build && npm start" first (stop any older server before building).`);
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ewp-verify-"));
const server = spawn(
  chrome,
  [
    "--headless=new",
    "--disable-gpu",
    "--no-sandbox",
    "--no-proxy-server",
    "--disable-dev-shm-usage",
    "--hide-scrollbars",
    "--window-size=1280,900",
    `--user-data-dir=${profile}`,
    `--remote-debugging-port=${PORT}`,
    "about:blank",
  ],
  { stdio: "ignore" }
);

let ws;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const close = async () => {
  try { ws?.close(); } catch {}
  try { server.kill(); } catch {}
  // Chrome keeps a lock on its profile for a moment after SIGTERM; never let cleanup crash the gate.
  await wait(600);
  try {
    fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 });
  } catch {
    console.log(`note: could not remove temp profile ${profile} (safe to delete later)`);
  }
};
process.on("exit", () => { try { server.kill(); } catch {} });

let version = null;
for (let i = 0; i < 30 && !version; i += 1) {
  try {
    version = await fetch(`http://127.0.0.1:${PORT}/json/version`, { signal: AbortSignal.timeout(1000) }).then((r) => r.json());
  } catch {
    await wait(400);
  }
}
if (!version) fail("DevTools endpoint did not come up");

const targets = await fetch(`http://127.0.0.1:${PORT}/json`).then((r) => r.json());
const page = targets.find((t) => t.type === "page");
if (!page) fail("no page target");

ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("ws open failed")); });

let seq = 0;
const pending = new Map();
const consoleErrors = [];
ws.onmessage = (event) => {
  const msg = JSON.parse(event.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); return; }
  if (msg.method === "Runtime.consoleAPICalled" && msg.params.type === "error") {
    consoleErrors.push(msg.params.args.map((a) => a.value ?? a.description ?? a.type).join(" ").slice(0, 160));
  }
  if (msg.method === "Log.entryAdded" && msg.params.entry.level === "error") {
    consoleErrors.push(msg.params.entry.text.slice(0, 160));
  }
};
const send = (method, params = {}) =>
  new Promise((res) => { const id = ++seq; pending.set(id, res); ws.send(JSON.stringify({ id, method, params })); });

await send("Runtime.enable");
await send("Log.enable");
await send("Page.enable");

const probe = () =>
  send("Runtime.evaluate", {
    expression: `(() => {
      const vw = document.documentElement.clientWidth;
      const rows = [...document.querySelectorAll('[role="region"][aria-label^="应用文类型"]')];
      return JSON.stringify({
        overflow: document.documentElement.scrollWidth - vw,
        vw,
        sw: document.documentElement.scrollWidth,
        rows: rows.length,
        railCards: rows.map((r) => r.querySelectorAll("button").length),
        railIcons: rows.map((r) => r.querySelectorAll("button [data-genre-icon]").length),
        cardEmoji: [...document.querySelectorAll(".rail-card")].filter((c) => /\\p{Extended_Pictographic}/u.test(c.textContent || "")).length,
        github: !!document.querySelector('a[aria-label="在 GitHub 上查看项目"]'),
        text: (document.body.innerText || "").length,
      });
    })()`,
    returnByValue: true,
  }).then((r) => JSON.parse(r.result.result.value));

const results = [];
let broken = 0;

for (const viewport of [{ w: 1280, h: 900, tag: "desktop" }, { w: 390, h: 844, tag: "phone" }]) {
  await send("Emulation.setDeviceMetricsOverride", { width: viewport.w, height: viewport.h, deviceScaleFactor: 1, mobile: false });
  for (const route of ROUTES) {
    consoleErrors.length = 0;
    await send("Page.navigate", { url: `${BASE}${route.path}` });
    await wait(SETTLE);
    const m = await probe();
    const painted = await send("Runtime.evaluate", {
      expression: `document.body.innerText.includes(${JSON.stringify(route.key)})`,
      returnByValue: true,
    }).then((r) => r.result.result.value);

    const issues = [];
    if (!painted) issues.push(`"${route.key}" not painted`);
    if (m.overflow > 1) issues.push(`overflow ${m.sw}/${m.vw}`);
    if (consoleErrors.length) issues.push(`console errors: ${consoleErrors[0]}`);
    if (route.expect && !route.expect(m)) issues.push(`${route.label}: rows=${m.rows} cards=${m.railCards.join(",")} icons=${m.railIcons.join(",")} emoji=${m.cardEmoji}`);

    if (issues.length) broken += 1;
    results.push({ vp: viewport.tag, route: route.path, ok: !issues.length, issues, m });
  }
}

for (const r of results) {
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.vp.padEnd(7)} ${r.route.padEnd(11)} rows=${r.m.rows} cards=${r.m.railCards.join(",")} icons=${r.m.railIcons.join(",")} gh=${r.m.github}${r.ok ? "" : "  → " + r.issues.join(" | ")}`);
}

const githubOk = results.some((r) => r.route === "/" && r.m.github);
if (!githubOk) { console.log("FAIL  header GitHub link missing"); broken += 1; }

// ---- 真题考情：every bar must open onto the papers behind its number -------
// The chart is only honest if each bar lists the real tasks that add up to it,
// and no task hides in a catch-all genre. Run on the desktop viewport only.
await send("Emulation.setDeviceMetricsOverride", { width: 1280, height: 900, deviceScaleFactor: 1, mobile: false });

const evalJson = (expression) =>
  send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true }).then((r) => {
    if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.text);
    return r.result.result.value;
  });

consoleErrors.length = 0;
await send("Page.navigate", { url: `${BASE}/patterns` });
await wait(SETTLE + 600);
const chart = await evalJson(`(() => {
  const bars = [...document.querySelectorAll('[data-testid="genre-chart"] li[data-genre]')];
  return JSON.stringify({
    genres: bars.map((b) => b.dataset.genre),
    counts: Object.fromEntries(bars.map((b) => [b.dataset.genre, Number(b.dataset.count)])),
    highFreq: bars.filter((b) => b.querySelector("button").innerText.includes("高频")).map((b) => b.dataset.genre),
    hasGenericLetter: /书信（通用）|通用书信/.test(document.body.innerText),
  });
})()`).then((s) => JSON.parse(s));
const chartIssues = [];
const EXPECTED_ORDER = ["invitation", "recommendation", "notice", "application", "speech", "suggestion", "thanks", "complaint", "help", "apology"];
if (chart.hasGenericLetter) chartIssues.push("catch-all 书信（通用） still shown");
if (chart.genres.slice(0, 10).join(",") !== EXPECTED_ORDER.join(",")) chartIssues.push(`practical order ${chart.genres.slice(0, 10).join(",")} != ${EXPECTED_ORDER.join(",")}`);
if (chart.counts.invitation !== 15 || chart.counts.recommendation !== 19 || chart.counts.notice !== 13) chartIssues.push(`unexpected counts ${JSON.stringify(chart.counts)}`);
if (chart.highFreq.join(",") !== "invitation,recommendation,notice") chartIssues.push(`高频 bars ${chart.highFreq.join(",")} != invitation,recommendation,notice`);

// Open the 邀请信 bar: the 15 papers, each with its reason, plus a practice link.
await evalJson(`(() => {
  const row = document.querySelector('[data-testid="genre-chart"] li[data-genre="invitation"] > button');
  row.click();
  return true;
})()`);
await wait(500);
const opened = await evalJson(`(() => {
  const row = document.querySelector('[data-testid="genre-chart"] li[data-genre="invitation"]');
  const tasks = [...row.querySelectorAll('li[data-task]')];
  return JSON.stringify({
    n: tasks.length,
    withReason: tasks.filter((t) => t.innerText.includes("归类依据：")).length,
    practiceLinks: tasks.filter((t) => t.querySelector('a[href*="source=exam&task="]')).length,
    genreLink: !!row.querySelector('a[href*="source=exam&genre=invitation"]'),
  });
})()`).then((s) => JSON.parse(s));
if (opened.n !== 15) chartIssues.push(`invitation expanded shows ${opened.n} tasks, expected 15`);
if (opened.withReason !== opened.n) chartIssues.push(`${opened.n - opened.withReason} invitation tasks lack 归类依据`);
if (opened.practiceLinks !== opened.n) chartIssues.push(`${opened.n - opened.practiceLinks} invitation tasks lack a practice link`);
if (!opened.genreLink) chartIssues.push("去练习邀请信 link missing");

// Open the 推荐信（介绍信） bar: 19 papers = 4 推荐 + 15 介绍信, all with reasons.
await evalJson(`(() => {
  document.querySelector('[data-testid="genre-chart"] li[data-genre="invitation"] > button').click();
  document.querySelector('[data-testid="genre-chart"] li[data-genre="recommendation"] > button').click();
  return true;
})()`);
await wait(500);
const merged = await evalJson(`(() => {
  const row = document.querySelector('[data-testid="genre-chart"] li[data-genre="recommendation"]');
  const tasks = [...row.querySelectorAll('li[data-task]')];
  return JSON.stringify({
    n: tasks.length,
    withReason: tasks.filter((t) => t.innerText.includes("归类依据：")).length,
    withMergeNote: tasks.filter((t) => t.innerText.includes("介绍信归入推荐信")).length,
  });
})()`).then((s) => JSON.parse(s));
if (merged.n !== 19) chartIssues.push(`推荐信 expanded shows ${merged.n} tasks, expected 19`);
if (merged.withReason !== merged.n) chartIssues.push(`${merged.n - merged.withReason} 推荐信 tasks lack 归类依据`);
if (merged.withMergeNote !== 15) chartIssues.push(`${merged.withMergeNote} 介绍信 tasks lack merge note, expected 15`);
const insight = await evalJson(`(() => {
  const card = document.querySelector('[data-testid="genre-chart"] li[data-genre="recommendation"] [data-testid="genre-insight"]');
  const groups = [...(card?.querySelectorAll('[data-insight-group]') ?? [])].map((g) => g.dataset.insightGroup);
  return JSON.stringify({
    present: !!card,
    groups,
    top: card?.querySelector('[data-insight-group="景点 / 家乡 / 旅游场所"]')?.innerText.includes("5 道") ?? false,
    priorities: card?.querySelectorAll('ol li').length ?? 0,
  });
})()`).then((s) => JSON.parse(s));
if (!insight.present || !insight.top || insight.groups.length !== 6 || insight.priorities !== 4) {
  chartIssues.push(`推荐信考情总结不符: ${JSON.stringify(insight)}`);
}
if (consoleErrors.length) chartIssues.push(`console errors: ${consoleErrors[0]}`);
if (chartIssues.length) broken += 1;
console.log(`${chartIssues.length ? "FAIL" : "PASS"}  考情条形图  bars=${chart.genres.length} 高频=${chart.highFreq.join("/")} 推荐信展开=${merged.n} 有依据=${merged.withReason} 练习链接=${opened.practiceLinks} 考情总结=${insight.groups.length}组/最高${insight.top ? "景点5道" : "不符"}${chartIssues.length ? "  → " + chartIssues.join(" | ") : ""}`);

// ---- 模拟实战 · 历年真题：the 10 genres, 高频 tags, and the 考情 → 练习 deep link ------
consoleErrors.length = 0;
await send("Page.navigate", { url: `${BASE}/mock/?source=exam&genre=recommendation` });
await wait(SETTLE + 600);
const examList = await evalJson(`(() => {
  const list = document.querySelector('[data-testid="exam-list"]');
  const cards = [...(list?.querySelectorAll('[data-task]') ?? [])];
  const chips = [...document.querySelectorAll('[data-testid="exam-filters"] button')].map((b) => b.innerText.replace(/\\s+/g, " ").trim());
  const hot = [...document.querySelectorAll('[data-testid="exam-filters"] button[data-highfreq="true"]')].map((b) => b.innerText.replace(/\\s+/g, " ").trim());
  return JSON.stringify({ n: cards.length, chips, hot, title: list?.querySelector("h2")?.innerText ?? "" });
})()`).then((s) => JSON.parse(s));
const examIssues = [];
if (!/推荐信（介绍信）/.test(examList.title)) examIssues.push(`title "${examList.title}" does not name 推荐信（介绍信）`);
if (examList.n !== 19) examIssues.push(`推荐信 shows ${examList.n} papers, expected 19`);
if (!examList.chips.some((c) => c.startsWith("推荐信（介绍信） 19"))) examIssues.push("推荐信（介绍信） filter chip missing");
if (!examList.chips.some((c) => c.startsWith("求助信 3"))) examIssues.push("求助信 filter chip missing");
if (examList.hot.length !== 3 || !examList.hot.every((c) => /高频/.test(c))) examIssues.push(`high-frequency chips unexpected: ${examList.hot.join(" | ")}`);

// The old ?genre=introduction deep link must still land on the merged 推荐信.
await send("Page.navigate", { url: `${BASE}/mock/?source=exam&genre=introduction` });
await wait(SETTLE + 400);
const compat = await evalJson(`(() => JSON.stringify({
  title: document.querySelector('[data-testid="exam-list"] h2')?.innerText ?? "",
  n: document.querySelectorAll('[data-testid="exam-list"] [data-task]').length,
}))()`).then((s) => JSON.parse(s));
if (compat.n !== 19 || !/推荐信（介绍信）/.test(compat.title)) examIssues.push(`legacy introduction link did not map to 推荐信: ${JSON.stringify(compat)}`);

// Deep link to one paper must open it in the writer.
await send("Page.navigate", { url: `${BASE}/mock/?source=exam&task=exam-四川-2022` });
await wait(SETTLE + 800);
const deep = await evalJson(`(() => JSON.stringify({
  writing: !!document.querySelector("textarea"),
  title: document.querySelector("aside h2")?.innerText ?? "",
  body: document.body.innerText.includes("介绍四川一个知名景点") || document.body.innerText.includes("知名景点"),
}))()`).then((s) => JSON.parse(s));
if (!deep.writing) examIssues.push("task deep link did not open the writer");
if (!deep.body) examIssues.push("writer does not show the task text");

// Homepage 四川历年真题: 2026 is 建议信, 2022 follows the merged 推荐信 label.
await send("Page.navigate", { url: `${BASE}/` });
await wait(SETTLE + 400);
const home = await evalJson(`(() => {
  const text = document.body.innerText.replace(/\\s+/g, " ");
  return JSON.stringify({
    y2026: /2026[^0-9]{0,40}建议信/.test(text),
    noBook: !/2026[^0-9]{0,40}书信/.test(text),
    noIntro: !/2022[^0-9]{0,40}介绍信/.test(text),
  });
})()`).then((s) => JSON.parse(s));
if (!home.y2026 || !home.noBook || !home.noIntro) examIssues.push(`首页四川历年真题标注不符: ${JSON.stringify(home)}`);
if (consoleErrors.length) examIssues.push(`console errors: ${consoleErrors[0]}`);
if (examIssues.length) broken += 1;
console.log(`${examIssues.length ? "FAIL" : "PASS"}  真题练习入口  推荐信=${examList.n} 高频=${examList.hot.length} 兼容=${compat.n} 首页2026=${home.y2026} 深链打开=${deep.writing}${examIssues.length ? "  → " + examIssues.join(" | ") : ""}`);

// ---- 套写补充题：全部套用讲义现有模板，不加新模板 ----
consoleErrors.length = 0;
await send("Page.navigate", { url: `${BASE}/draft` });
await wait(SETTLE + 600);
const switchGenre = async (label) => evalJson(`(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.innerText.includes('${label}'));
  btn?.click();
  return JSON.stringify({ switched: !!btn });
})()`).then((s) => JSON.parse(s));
const clickCard = async (needle) => evalJson(`(() => {
  const card = [...document.querySelectorAll('button')].find((b) => b.innerText.includes('${needle}'));
  card?.click();
  return JSON.stringify({ clicked: !!card });
})()`).then((s) => JSON.parse(s));
const inspectSession = async (tplName, blankTotal, scenarioNeedle, expectedTplCount) => {
  await wait(600);
  return evalJson(`(() => {
    const text = document.body.innerText;
    const tpl = [...document.querySelectorAll('button')].find((b) => b.innerText.includes('${tplName}'));
    const progress = (text.match(/已填[^\\n]*/) || [''])[0];
    const tplCount = document.querySelectorAll('button[data-template-btn]').length;
    return JSON.stringify({
      scenario: text.includes('${scenarioNeedle}'),
      templateActive: tpl?.className.includes('bg-primary') ?? false,
      progress,
      blanksOk: /${blankTotal}/.test(progress),
      tplCount,
      tplCountOk: ${expectedTplCount ?? 0} === 0 || tplCount === ${expectedTplCount ?? 0},
    });
  })()`).then((s) => JSON.parse(s));
};

const addonIssues = [];
const nextPrompt = async (needle, msg) => {
  await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('换一道题')); b?.click(); return '1'; })()`);
  await wait(300);
  if (!(await clickCard(needle)).clicked) addonIssues.push(msg);
};
if (!(await switchGenre("推荐信（介绍信）")).switched) addonIssues.push("推荐信按钮未找到");
if (!(await clickCard("回信分享志愿者经历")).clicked) addonIssues.push("Judy 志愿者题卡片未找到");
const judy = await inspectSession("模板三 · 推荐物", "0 \\/ 6", "Judy", 3);
if (!judy.scenario || !judy.templateActive || !judy.blanksOk || !judy.tplCountOk) addonIssues.push(`Judy 题套写不符: ${JSON.stringify(judy)}`);

await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('换一道题')); b?.click(); return '1'; })()`);
await wait(300);
if (!(await switchGenre("邀请信")).switched) addonIssues.push("邀请信按钮未找到");
if (!(await clickCard("中国传统民间艺术展")).clicked) addonIssues.push("Mary 艺术展题卡片未找到");
const mary = await inspectSession("模板一 · 万能邀请", "0 \\/ 8", "Mary", 2);
if (!mary.scenario || !mary.templateActive || !mary.blanksOk || !mary.tplCountOk) addonIssues.push(`Mary 题套写不符: ${JSON.stringify(mary)}`);

await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('换一道题')); b?.click(); return '1'; })()`);
await wait(300);
if (!(await clickCard("中英口语互练搭档")).clicked) addonIssues.push("Amy 口语搭档题卡片未找到");
const amy = await inspectSession("模板一 · 万能邀请", "0 \\/ 8", "Amy");
if (!amy.scenario || !amy.templateActive || !amy.blanksOk) addonIssues.push(`Amy 题套写不符: ${JSON.stringify(amy)}`);

await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('换一道题')); b?.click(); return '1'; })()`);
await wait(300);
if (!(await switchGenre("申请信")).switched) addonIssues.push("申请信按钮未找到");
if (!(await clickCard("爱心读书员")).clicked) addonIssues.push("王林爱心读书员题卡片未找到");
const wang = await inspectSession("模板一 · 社团/俱乐部/公司", "0 \\/ 4", "Wang Lin", 2);
if (!wang.scenario || !wang.templateActive || !wang.blanksOk || !wang.tplCountOk) addonIssues.push(`王林题套写不符: ${JSON.stringify(wang)}`);

await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('换一道题')); b?.click(); return '1'; })()`);
await wait(300);
if (!(await clickCard("垃圾分类志愿者")).clicked) addonIssues.push("李华垃圾分类志愿者题卡片未找到");
const li = await inspectSession("模板二 · 志愿者/求职", "0 \\/ 3", "伦敦");
if (!li.scenario || !li.templateActive || !li.blanksOk) addonIssues.push(`李华题套写不符: ${JSON.stringify(li)}`);

await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('换一道题')); b?.click(); return '1'; })()`);
await wait(300);
if (!(await switchGenre("演讲稿")).switched) addonIssues.push("演讲稿按钮未找到");
if (!(await clickCard("保护眼睛")).clicked) addonIssues.push("李华护眼演讲题卡片未找到");
const eye = await inspectSession("模板一", "0 \\/ 4", "at least 160 words", 2);
if (!eye.scenario || !eye.templateActive || !eye.blanksOk || !eye.tplCountOk) addonIssues.push(`李华护眼演讲题套写不符: ${JSON.stringify(eye)}`);

await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('换一道题')); b?.click(); return '1'; })()`);
await wait(300);
if (!(await clickCard("好书影响人生")).clicked) addonIssues.push("李华好书演讲题卡片未找到");
const book = await inspectSession("模板二", "0 \\/ 3", "Good Books Can Affect Our Life", 2);
if (!book.scenario || !book.templateActive || !book.blanksOk || !book.tplCountOk) addonIssues.push(`李华好书演讲题套写不符: ${JSON.stringify(book)}`);

await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('换一道题')); b?.click(); return '1'; })()`);
await wait(300);
if (!(await switchGenre("邀请信")).switched) addonIssues.push("邀请信按钮未找到");
if (!(await clickCard("参观市博物馆")).clicked) addonIssues.push("李华博物馆参观邀请题卡片未找到");
const museum = await inspectSession("模板一 · 万能邀请", "0 \\/ 8", "校学生会主席", 2);
if (!museum.scenario || !museum.templateActive || !museum.blanksOk || !museum.tplCountOk) addonIssues.push(`李华博物馆参观邀请题套写不符: ${JSON.stringify(museum)}`);

await nextPrompt("中国剪纸艺术展", "李华剪纸艺术展邀请题卡片未找到");
const paper = await inspectSession("模板一 · 万能邀请", "0 \\/ 8", "Peter Smith", 2);
if (!paper.scenario || !paper.templateActive || !paper.blanksOk || !paper.tplCountOk) addonIssues.push(`李华剪纸艺术展邀请题套写不符: ${JSON.stringify(paper)}`);

await nextPrompt("邀请 Alice 一起去旅行", "李华杭州旅行邀请题卡片未找到");
const alice = await inspectSession("模板一 · 万能邀请", "0 \\/ 8", "邀请她和你一起去旅行", 2);
if (!alice.scenario || !alice.templateActive || !alice.blanksOk || !alice.tplCountOk) addonIssues.push(`李华杭州旅行邀请题套写不符: ${JSON.stringify(alice)}`);

await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('换一道题')); b?.click(); return '1'; })()`);
await wait(300);
if (!(await switchGenre("申请信")).switched) addonIssues.push("申请信按钮未找到");
if (!(await clickCard("传统文化节志愿者")).clicked) addonIssues.push("李华传统文化节志愿者题卡片未找到");
const festival = await inspectSession("模板二 · 志愿者/求职", "0 \\/ 3", "中国传统文化节", 2);
if (!festival.scenario || !festival.templateActive || !festival.blanksOk || !festival.tplCountOk) addonIssues.push(`李华传统文化节志愿者题套写不符: ${JSON.stringify(festival)}`);

await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('换一道题')); b?.click(); return '1'; })()`);
await wait(300);
if (!(await switchGenre("建议信")).switched) addonIssues.push("建议信按钮未找到");
if (!(await clickCard("博物馆传统艺术展志愿者")).clicked) addonIssues.push("Lucy 博物馆志愿者建议题卡片未找到");
const lucy = await inspectSession("模板二 · 回复他人求助", "0 \\/ 4", "笔友卢倩", 2);
if (!lucy.scenario || !lucy.templateActive || !lucy.blanksOk || !lucy.tplCountOk) addonIssues.push(`Lucy 博物馆志愿者建议题套写不符: ${JSON.stringify(lucy)}`);

await nextPrompt("建议开设急救课程", "李华急救课程建议题卡片未找到");
const firstAid = await inspectSession("模板一 · 针对问题提建议", "0 \\/ 11", "急救常识", 2);
if (!firstAid.scenario || !firstAid.templateActive || !firstAid.blanksOk || !firstAid.tplCountOk) addonIssues.push(`李华急救课程建议题套写不符: ${JSON.stringify(firstAid)}`);

await nextPrompt("北京旅游建议", "李华北京旅游建议题卡片未找到");
const beijing = await inspectSession("模板二 · 回复他人求助", "0 \\/ 4", "打算到北京旅游", 2);
if (!beijing.scenario || !beijing.templateActive || !beijing.blanksOk || !beijing.tplCountOk) addonIssues.push(`李华北京旅游建议题套写不符: ${JSON.stringify(beijing)}`);

await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('换一道题')); b?.click(); return '1'; })()`);
await wait(300);
if (!(await switchGenre("通知")).switched) addonIssues.push("通知按钮未找到");
if (!(await clickCard("校园读书分享会")).clicked) addonIssues.push("学生会读书分享会通知题卡片未找到");
const sharing = await inspectSession("模板一 · 万能通知", "0 \\/ 3", "学生会的会长", 3);
if (!sharing.scenario || !sharing.templateActive || !sharing.blanksOk || !sharing.tplCountOk) addonIssues.push(`读书分享会通知题套写不符: ${JSON.stringify(sharing)}`);

await nextPrompt("校园英语诗歌创作大赛", "英语诗歌创作大赛通知题卡片未找到");
const poetry = await inspectSession("模板一 · 万能通知", "0 \\/ 3", "英语俱乐部的负责人李华", 3);
if (!poetry.scenario || !poetry.templateActive || !poetry.blanksOk || !poetry.tplCountOk) addonIssues.push(`英语诗歌创作大赛通知题套写不符: ${JSON.stringify(poetry)}`);

// 切回选题页，再切到目标体裁开题。GenreSwitcher 只在选题阶段渲染，
// 议论文还折叠在「展开议论文」后面，必须先展开。
const backToPick = async () => {
  await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('换一道题')); b?.click(); return '1'; })()`);
  await wait(300);
};
const openGenre = async (label, expandArgument = false) => {
  await backToPick();
  if (expandArgument) {
    await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('展开议论文')); b?.click(); return '1'; })()`);
    await wait(300);
  }
  return switchGenre(label);
};

if (!(await openGenre("建议信")).switched) addonIssues.push("建议信按钮未找到");
if (!(await clickCard("乒乓球友谊赛安排与建议")).clicked) addonIssues.push("李华乒乓友谊赛建议题卡片未找到");
const tennis = await inspectSession("模板二 · 回复他人求助", "0 \\/ 4", "Mr.Williams", 2);
if (!tennis.scenario || !tennis.templateActive || !tennis.blanksOk || !tennis.tplCountOk) addonIssues.push(`李华乒乓友谊赛建议题套写不符: ${JSON.stringify(tennis)}`);

if (!(await openGenre("投诉信")).switched) addonIssues.push("投诉信按钮未找到");
if (!(await clickCard("代购手表质量问题")).clicked) addonIssues.push("李华手表投诉题卡片未找到");
const watch = await inspectSession("产品质量 · 模板一", "0 \\/ 5", "Bob", 4);
if (!watch.scenario || !watch.templateActive || !watch.blanksOk || !watch.tplCountOk) addonIssues.push(`李华手表投诉题套写不符: ${JSON.stringify(watch)}`);

if (!(await openGenre("申请信")).switched) addonIssues.push("申请信按钮未找到");
if (!(await clickCard("英文主持人应聘")).clicked) addonIssues.push("李华主持人应聘题卡片未找到");
const host = await inspectSession("模板二 · 志愿者/求职", "0 \\/ 3", "Recitation Contest", 2);
if (!host.scenario || !host.templateActive || !host.blanksOk || !host.tplCountOk) addonIssues.push(`李华主持人应聘题套写不符: ${JSON.stringify(host)}`);

if (!(await openGenre("谚语类议论文", true)).switched) addonIssues.push("谚语类议论文按钮未找到");
if (!(await clickCard("Learn from Failure")).clicked) addonIssues.push("Learn from Failure 征文题卡片未找到");
const failure = await inspectSession("范文结构 · 谚语类议论文", "0 \\/ 7", "Learn from Failure", 1);
if (!failure.scenario || !failure.templateActive || !failure.blanksOk || !failure.tplCountOk) addonIssues.push(`Learn from Failure 征文题套写不符: ${JSON.stringify(failure)}`);

if (!(await openGenre("建议信")).switched) addonIssues.push("建议信按钮未找到");
if (!(await clickCard("成都生活与学习建议")).clicked) addonIssues.push("David 成都生活学习建议题卡片未找到");
const chengdu = await inspectSession("模板二 · 回复他人求助", "0 \\/ 4", "David", 2);
if (!chengdu.scenario || !chengdu.templateActive || !chengdu.blanksOk || !chengdu.tplCountOk) addonIssues.push(`David 成都建议题套写不符: ${JSON.stringify(chengdu)}`);

await nextPrompt("给大一新生的心理健康建议", "大一新生心理健康建议题卡片未找到");
const mental = await inspectSession("模板一 · 针对问题提建议", "0 \\/ 11", "心理健康", 2);
if (!mental.scenario || !mental.templateActive || !mental.blanksOk || !mental.tplCountOk) addonIssues.push(`新生心理健康建议题套写不符: ${JSON.stringify(mental)}`);

await nextPrompt("Jim 融入寄宿家庭", "Jim 寄宿家庭建议题卡片未找到");
const jim = await inspectSession("模板二 · 回复他人求助", "0 \\/ 4", "Jim", 2);
if (!jim.scenario || !jim.templateActive || !jim.blanksOk || !jim.tplCountOk) addonIssues.push(`Jim 寄宿家庭建议题套写不符: ${JSON.stringify(jim)}`);

await nextPrompt("建议 Peter 乘坐高铁", "Peter 高铁建议题卡片未找到");
const rail = await inspectSession("模板二 · 回复他人求助", "0 \\/ 4", "Peter", 2);
if (!rail.scenario || !rail.templateActive || !rail.blanksOk || !rail.tplCountOk) addonIssues.push(`Peter 高铁建议题套写不符: ${JSON.stringify(rail)}`);

if (!(await openGenre("申请信")).switched) addonIssues.push("申请信按钮未找到");
if (!(await clickCard("晨光希望小学英语辅导")).clicked) addonIssues.push("希望小学辅导申请题卡片未找到");
const tutor = await inspectSession("模板二 · 志愿者/求职", "0 \\/ 3", "Chenguang Hope School", 2);
if (!tutor.scenario || !tutor.templateActive || !tutor.blanksOk || !tutor.tplCountOk) addonIssues.push(`希望小学辅导申请题套写不符: ${JSON.stringify(tutor)}`);

if (!(await openGenre("感谢信")).switched) addonIssues.push("感谢信按钮未找到");
if (!(await clickCard("感谢新加坡导游 Cathy")).clicked) addonIssues.push("感谢导游 Cathy 题卡片未找到");
const cathy = await inspectSession("模板二", "0 \\/ 3", "Cathy", 2);
if (!cathy.scenario || !cathy.templateActive || !cathy.blanksOk || !cathy.tplCountOk) addonIssues.push(`感谢导游 Cathy 题套写不符: ${JSON.stringify(cathy)}`);

if (!(await openGenre("投诉信")).switched) addonIssues.push("投诉信按钮未找到");
if (!(await clickCard("英国手机店的手机故障")).clicked) addonIssues.push("英国手机店投诉题卡片未找到");
const ukPhone = await inspectSession("产品质量 · 模板一", "0 \\/ 5", "手机店", 4);
if (!ukPhone.scenario || !ukPhone.templateActive || !ukPhone.blanksOk || !ukPhone.tplCountOk) addonIssues.push(`英国手机店投诉题套写不符: ${JSON.stringify(ukPhone)}`);

if (!(await openGenre("通知")).switched) addonIssues.push("通知按钮未找到");
if (!(await clickCard("月亮湖徒步旅行")).clicked) addonIssues.push("月亮湖徒步通知题卡片未找到");
const moon = await inspectSession("模板二 · 活动通知", "0 \\/ 4", "月亮湖", 3);
if (!moon.scenario || !moon.templateActive || !moon.blanksOk || !moon.tplCountOk) addonIssues.push(`月亮湖徒步通知题套写不符: ${JSON.stringify(moon)}`);

if (!(await openGenre("演讲稿")).switched) addonIssues.push("演讲稿按钮未找到");
if (!(await clickCard("介绍我的家乡")).clicked) addonIssues.push("介绍家乡发言题卡片未找到");
const hometown = await inspectSession("模板二", "0 \\/ 3", "国际青年联谊会", 2);
if (!hometown.scenario || !hometown.templateActive || !hometown.blanksOk || !hometown.tplCountOk) addonIssues.push(`介绍家乡发言题套写不符: ${JSON.stringify(hometown)}`);
if (consoleErrors.length) addonIssues.push(`console errors: ${consoleErrors[0]}`);
if (addonIssues.length) broken += 1;
console.log(`${addonIssues.length ? "FAIL" : "PASS"}  套写补充题  Judy=${judy.blanksOk} Mary=${mary.blanksOk} Amy=${amy.blanksOk} Wang=${wang.blanksOk} Li=${li.blanksOk} Eye=${eye.blanksOk} Book=${book.blanksOk} Museum=${museum.blanksOk} Paper=${paper.blanksOk} Alice=${alice.blanksOk} Festival=${festival.blanksOk} Lucy=${lucy.blanksOk} FirstAid=${firstAid.blanksOk} Beijing=${beijing.blanksOk} Sharing=${sharing.blanksOk} Poetry=${poetry.blanksOk} Tennis=${tennis.blanksOk} Watch=${watch.blanksOk} Host=${host.blanksOk} Failure=${failure.blanksOk} Chengdu=${chengdu.blanksOk} Mental=${mental.blanksOk} Jim=${jim.blanksOk} Rail=${rail.blanksOk} Tutor=${tutor.blanksOk} Cathy=${cathy.blanksOk} UKPhone=${ukPhone.blanksOk} Moon=${moon.blanksOk} Hometown=${hometown.blanksOk}${addonIssues.length ? "  → " + addonIssues.join(" | ") : ""}`);

// ---- 背模板 · 好词好句闪卡：补充题产出的词组必须可见 ----
consoleErrors.length = 0;
const flashGroups = async (genre) => {
  await send("Page.navigate", { url: `${BASE}/memorize?genre=${genre}` });
  await wait(SETTLE + 500);
  await evalJson(`(() => { const b = [...document.querySelectorAll('button')].find((x) => x.innerText.includes('好词好句闪卡')); b?.click(); return '1'; })()`);
  await wait(300);
  return evalJson(`(() => JSON.stringify([...document.querySelectorAll('button')]
    .map((b) => b.innerText.trim()).filter((t) => t.startsWith('好词好句 ·'))))()`).then((s) => JSON.parse(s));
};
const recFlash = await flashGroups("recommendation");
const invFlash = await flashGroups("invitation");
const appFlash = await flashGroups("application");
const speechFlash = await flashGroups("speech");
const suggestionFlash = await flashGroups("suggestion");
const noticeFlash = await flashGroups("notice");
const complaintFlash = await flashGroups("complaint");
const thanksFlash = await flashGroups("thanks");
const flashOk = recFlash.includes("好词好句 · 四川2022推荐景点")
  && recFlash.includes("好词好句 · 志愿者经历回信")
  && invFlash.includes("好词好句 · 民间艺术展邀请")
  && invFlash.includes("好词好句 · 口语互练邀请")
  && invFlash.includes("好词好句 · 博物馆参观邀请")
  && invFlash.includes("好词好句 · 剪纸艺术展邀请")
  && invFlash.includes("好词好句 · 杭州旅行邀请")
  && appFlash.includes("好词好句 · 爱心读书员申请")
  && appFlash.includes("好词好句 · 垃圾分类志愿者申请")
  && appFlash.includes("好词好句 · 传统文化节志愿者申请")
  && speechFlash.includes("好词好句 · 保护眼睛演讲")
  && speechFlash.includes("好词好句 · 好书影响人生演讲")
  && suggestionFlash.includes("好词好句 · 博物馆志愿者建议")
  && suggestionFlash.includes("好词好句 · 急救课程建议")
  && suggestionFlash.includes("好词好句 · 北京旅游建议")
  && noticeFlash.includes("好词好句 · 读书分享会通知")
  && noticeFlash.includes("好词好句 · 英语诗歌大赛通知")
  && suggestionFlash.includes("好词好句 · 乒乓友谊赛安排询问")
  && suggestionFlash.includes("好词好句 · 成都生活学习建议")
  && suggestionFlash.includes("好词好句 · 新生心理健康建议")
  && suggestionFlash.includes("好词好句 · 寄宿家庭融入建议")
  && suggestionFlash.includes("好词好句 · 高铁出行建议")
  && complaintFlash.includes("好词好句 · 代购手表投诉")
  && complaintFlash.includes("好词好句 · 英国手机店投诉")
  && appFlash.includes("好词好句 · 朗诵大赛主持人申请")
  && appFlash.includes("好词好句 · 希望小学辅导申请")
  && thanksFlash.includes("好词好句 · 感谢导游 Cathy")
  && noticeFlash.includes("好词好句 · 月亮湖徒步通知")
  && speechFlash.includes("好词好句 · 介绍家乡发言")
  && !consoleErrors.length;
if (!flashOk) broken += 1;
console.log(`${flashOk ? "PASS" : "FAIL"}  好词好句闪卡  推荐信=${recFlash.length}组 邀请信=${invFlash.length}组 申请信=${appFlash.length}组 演讲稿=${speechFlash.length}组 建议信=${suggestionFlash.length}组 通知=${noticeFlash.length}组 投诉信=${complaintFlash.length}组 感谢信=${thanksFlash.length}组${flashOk ? "" : "  → " + JSON.stringify({ recFlash, invFlash, appFlash, speechFlash, suggestionFlash, noticeFlash, complaintFlash, thanksFlash })}`);

// ---- 模拟实战 · AI 评分与选中句优化入口 ----
consoleErrors.length = 0;
await send("Page.navigate", { url: `${BASE}/mock/?source=exam&task=exam-四川-2022` });
await wait(SETTLE + 800);
await evalJson(`(() => {
  const ta = document.querySelector('textarea');
  if (!ta) return '0';
  const setter = Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set;
  setter.call(ta, 'Dear friends, I am Li Xia, a volunteer for the 31st Summer Universiade. I am writing to recommend Jiuzhaigou Valley to you. It is very beautiful. Please come to visit it.');
  ta.dispatchEvent(new Event('input', { bubbles: true }));
  return '1';
})()`);
await wait(200);
await evalJson(`(() => {
  const btn = [...document.querySelectorAll('button')].find((b) => b.innerText.includes('交卷'));
  btn?.click();
  return '1';
})()`);
await wait(1200);
const reviewBase = await evalJson(`(() => JSON.stringify({
  hasReview: !!document.querySelector('[data-testid="mock-ai-review"]'),
  hasEssay: !!document.querySelector('[data-testid="essay-selectable"]'),
  fallback: document.body.innerText.includes('AI 评分暂不可用'),
  hasGradePanel: !!document.querySelector('[data-testid="ai-grade-panel"]'),
}))()`).then((s) => JSON.parse(s));
await evalJson(`(() => {
  const p = document.querySelector('[data-testid="essay-selectable"] p');
  if (!p) return '0';
  const range = document.createRange();
  range.selectNodeContents(p);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  p.dispatchEvent(new MouseEvent('mouseup', { bubbles: true }));
  return '1';
})()`);
await wait(300);
const optimizeBar = await evalJson(`(() => JSON.stringify({
  bar: !!document.querySelector('[data-testid="sentence-optimize-bar"]'),
  btn: !!document.querySelector('[data-testid="sentence-optimize-btn"]'),
}))()`).then((s) => JSON.parse(s));
const mockGradeOk = reviewBase.hasReview && reviewBase.hasEssay
  && (reviewBase.hasGradePanel || reviewBase.fallback)
  && optimizeBar.bar && optimizeBar.btn && !consoleErrors.length;
if (!mockGradeOk) broken += 1;
console.log(`${mockGradeOk ? "PASS" : "FAIL"}  模拟实战 AI 评分  评分区=${reviewBase.hasReview} 选句优化=${optimizeBar.btn} 已评分=${reviewBase.hasGradePanel}${mockGradeOk ? "" : "  → " + JSON.stringify({ reviewBase, optimizeBar, consoleErrors })}`);

// AI 实战: genre chips follow the same canonical order as 考情 / 模拟实战 / 首页轨道.
await send("Page.navigate", { url: `${BASE}/ai` });
await wait(SETTLE);
const aiGenres = await evalJson(`(() => JSON.stringify([...document.querySelectorAll('[data-genre]')].map((b) => b.dataset.genre)))()`).then((s) => JSON.parse(s));
const aiOrderOk = aiGenres.slice(0, 10).join(",") === EXPECTED_ORDER.join(",");
if (!aiOrderOk) broken += 1;
console.log(`${aiOrderOk ? "PASS" : "FAIL"}  AI 体裁顺序  ${aiGenres.slice(0, 10).join(",")}${aiOrderOk ? "" : "  → expected " + EXPECTED_ORDER.join(",")}`);

await close();
if (broken) fail(`${broken} check(s) failed`);
console.log("\nOK: all routes paint, no overflow, no console errors; 考情 bars list their papers; 真题练习入口 works");
