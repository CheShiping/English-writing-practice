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
 *   - a missing two-row genre rail or its cards (empty data would render zero cards).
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
  { path: "/", key: "作文不知道怎么准备", expect: ({ rows }) => rows === 2, label: "两排应用文" },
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
    if (route.expect && !route.expect(m)) issues.push(`${route.label}: rows=${m.rows} cards=${m.railCards.join(",")}`);

    if (issues.length) broken += 1;
    results.push({ vp: viewport.tag, route: route.path, ok: !issues.length, issues, m });
  }
}

for (const r of results) {
  console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.vp.padEnd(7)} ${r.route.padEnd(11)} rows=${r.m.rows} cards=${r.m.railCards.join(",")} gh=${r.m.github}${r.ok ? "" : "  → " + r.issues.join(" | ")}`);
}

const githubOk = results.some((r) => r.route === "/" && r.m.github);
if (!githubOk) { console.log("FAIL  header GitHub link missing"); broken += 1; }

await close();
if (broken) fail(`${broken} check(s) failed`);
console.log("\nOK: all routes paint, no overflow, no console errors");
