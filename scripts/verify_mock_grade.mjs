/**
 * Browser check for AI grading & sentence polish with a local mock model.
 *
 * Run after `npm run build`:
 *   node scripts/verify_mock_grade.mjs
 *
 * Launches scripts/mock-llm.mjs + next start on isolated ports, injects a
 * browser provider override, submits an essay in /mock, and asserts the
 * 25-point rubric score, green/red highlights and sentence-level AI polish.
 */
import { spawn, spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const BASE = "http://127.0.0.1:3461";
const LLM_PORT = 3999;
const CDP_PORT = 9456;
const CHROME = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "google-chrome",
].filter(Boolean).find((p) => p.includes("/") || p.includes("\\") ? fs.existsSync(p) : true);

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const children = [];
const stopAll = () => {
  for (const c of children) {
    try {
      if (process.platform === "win32" && c.pid) {
        spawnSync("taskkill", ["/PID", String(c.pid), "/T", "/F"], { stdio: "ignore" });
      } else {
        c.kill("SIGKILL");
      }
    } catch {}
  }
};
process.on("exit", stopAll);

const llm = spawn(process.execPath, [path.join(ROOT, "scripts/mock-llm.mjs"), String(LLM_PORT)], { stdio: "ignore" });
children.push(llm);
const server = spawn(process.execPath, [path.join(ROOT, "node_modules/next/dist/bin/next"), "start", "-p", "3461", "-H", "127.0.0.1"], { cwd: ROOT, stdio: "ignore" });
children.push(server);

let ready = false;
for (let i = 0; i < 60 && !ready; i += 1) {
  try {
    const r = await fetch(`${BASE}/api/ai/health`, { signal: AbortSignal.timeout(2000) });
    ready = r.ok;
  } catch {
    await wait(300);
  }
}
if (!ready) {
  console.error(`FAIL: next start did not come up (pid=${server.pid}, exit=${server.exitCode})`);
  process.exit(1);
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ewp-grade-"));
const chrome = spawn(CHROME, [
  "--headless=new", "--disable-gpu", "--no-sandbox", "--no-proxy-server",
  "--disable-dev-shm-usage", "--window-size=1280,900",
  `--user-data-dir=${profile}`, `--remote-debugging-port=${CDP_PORT}`, "about:blank",
], { stdio: "ignore" });
children.push(chrome);

let version = null;
for (let i = 0; i < 30 && !version; i += 1) {
  try {
    version = await fetch(`http://127.0.0.1:${CDP_PORT}/json/version`, { signal: AbortSignal.timeout(1000) }).then((r) => r.json());
  } catch { await wait(400); }
}
if (!version) { console.error("FAIL: Chrome DevTools did not come up"); process.exit(1); }

const targets = await fetch(`http://127.0.0.1:${CDP_PORT}/json`).then((r) => r.json());
const page = targets.find((t) => t.type === "page");
const ws = new WebSocket(page.webSocketDebuggerUrl);
await new Promise((res, rej) => { ws.onopen = res; ws.onerror = () => rej(new Error("ws failed")); });
let seq = 0;
const pending = new Map();
ws.onmessage = (ev) => {
  const msg = JSON.parse(ev.data);
  if (msg.id && pending.has(msg.id)) { pending.get(msg.id)(msg); pending.delete(msg.id); }
};
const send = (method, params = {}) => new Promise((res) => {
  const id = ++seq;
  pending.set(id, res);
  ws.send(JSON.stringify({ id, method, params }));
});
const evalJson = async (expression) => {
  const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
  if (r.result.exceptionDetails) throw new Error(r.result.exceptionDetails.text);
  return r.result.result.value;
};

await send("Page.navigate", { url: `${BASE}/mock/` });
await wait(1200);
await evalJson(`(() => {
  localStorage.setItem('ewp-ai-provider-v1', JSON.stringify({
    baseUrl: 'http://127.0.0.1:${LLM_PORT}/v1', apiKey: 'mock', model: 'mock-model',
  }));
  return '1';
})()`);
await send("Page.navigate", { url: `${BASE}/mock/?source=exam&task=exam-四川-2022` });
await wait(1600);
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
await wait(2200);

const graded = await evalJson(`(() => {
  const panel = document.querySelector('[data-testid="ai-grade-panel"]');
  return JSON.stringify({
    panel: !!panel,
    score: document.querySelector('[data-testid="ai-grade-score"]')?.innerText.replace(/\\s+/g, ' ').trim() ?? '',
    good: !!document.querySelector('[data-testid="grade-good"]'),
    bad: !!document.querySelector('[data-testid="grade-bad"]'),
    hasSuggestion: document.body.innerText.includes('提分建议'),
    hasBadSuggestion: document.body.innerText.includes('建议：'),
  });
})()`).then((s) => JSON.parse(s));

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
await evalJson(`(() => { document.querySelector('[data-testid="sentence-optimize-btn"]')?.click(); return '1'; })()`);
await wait(1500);
const polished = await evalJson(`(() => JSON.stringify({
  bar: !!document.querySelector('[data-testid="sentence-optimize-bar"]'),
  result: !!document.querySelector('[data-testid="sentence-optimize-result"]'),
  revised: document.querySelector('[data-testid="sentence-optimize-result"] .en-text')?.innerText ?? '',
}))()`).then((s) => JSON.parse(s));

const ok = graded.panel && /25/.test(graded.score) && graded.good && graded.bad
  && graded.hasSuggestion && graded.hasBadSuggestion && polished.bar && polished.result && polished.revised;
console.log(`${ok ? "PASS" : "FAIL"}  模拟实战 AI 评分（mock 模型）  ${graded.score} 亮点绿=${graded.good} 问题红=${graded.bad} 建议=${graded.hasSuggestion} 选句优化=${polished.result}`);
if (!ok) console.log(JSON.stringify({ graded, polished }, null, 2));

try { await send("Browser.close"); } catch {}
ws.close();
await wait(300);
stopAll();
await wait(400);
try { fs.rmSync(profile, { recursive: true, force: true, maxRetries: 3, retryDelay: 300 }); } catch {}
if (!ok) process.exit(1);
