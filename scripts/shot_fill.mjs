/**
 * Screenshot the 挖空填词 tab with answers revealed, so the tier labels
 * (骨架句 / 分点词 / 好词 / 要点词) can be checked.
 *
 * Usage: node scripts/shot_fill.mjs [--base http://localhost:3000]
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";

const argv = process.argv.slice(2);
const arg = (name, fallback) => {
  const i = argv.indexOf(`--${name}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : fallback;
};

const BASE = arg("base", "http://localhost:3000");
const OUT = path.resolve("build/shots");
const PORT = Number(arg("port", 9446));

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "google-chrome",
  "chromium",
].filter(Boolean);

function findChrome() {
  for (const c of CHROME_CANDIDATES) {
    if (c.includes("/") || c.includes("\\")) {
      if (fs.existsSync(c)) return c;
    } else {
      const r = spawn(c, ["--version"], { stdio: "ignore" });
      if (r.pid) return c;
    }
  }
  throw new Error("Chrome not found; set CHROME_PATH");
}

const chrome = findChrome();
const profile = fs.mkdtempSync(path.join(process.env.TEMP ?? ".", "ewp-fill-"));
const child = spawn(chrome, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  "--no-first-run",
  "--disable-gpu",
  "--hide-scrollbars",
  "--window-size=1280,1000",
  "about:blank",
]);
child.stderr.on("data", () => {});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function target() {
  for (let i = 0; i < 40; i += 1) {
    try {
      const res = await fetch(`http://127.0.0.1:${PORT}/json/list`);
      const list = await res.json();
      const page = list.find((t) => t.type === "page");
      if (page?.webSocketDebuggerUrl) return page.webSocketDebuggerUrl;
    } catch {
      /* not up yet */
    }
    await sleep(250);
  }
  throw new Error("no debugging target");
}

const ws = new WebSocket(await target());
await new Promise((res, rej) => {
  ws.addEventListener("open", res, { once: true });
  ws.addEventListener("error", rej, { once: true });
});

let msgId = 0;
const pending = new Map();
ws.addEventListener("message", (ev) => {
  const msg = JSON.parse(String(ev.data));
  if (msg.id && pending.has(msg.id)) {
    pending.get(msg.id)(msg.result);
    pending.delete(msg.id);
  }
});
const send = (method, params = {}) =>
  new Promise((res) => {
    const id = ++msgId;
    pending.set(id, res);
    ws.send(JSON.stringify({ id, method, params }));
  });

await send("Page.enable");
await send("Runtime.enable");
await send("Emulation.setDeviceMetricsOverride", {
  width: 1280,
  height: 1000,
  deviceScaleFactor: 1,
  mobile: false,
});

await send("Page.navigate", { url: `${BASE}/memorize?genre=invitation` });
await sleep(2600);

// Switch to the 挖空填词 tab and fill every blank with a wrong answer, then
// check, so the app reveals the answer chips with their tier labels.
const script = `
(async () => {
  const tabs = [...document.querySelectorAll('button[role="tab"]')];
  const fill = tabs.find(b => b.textContent.includes('挖空填词'));
  if (fill) fill.click();
  await new Promise(r => setTimeout(r, 900));
  const inputs = [...document.querySelectorAll('input[aria-label^="第"]')];
  // React controlled inputs need the native setter to fire a change event.
  const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, 'value').set;
  inputs.forEach(i => {
    setter.call(i, 'x');
    i.dispatchEvent(new Event('input', { bubbles: true }));
  });
  await new Promise(r => setTimeout(r, 300));
  const check = [...document.querySelectorAll('button')].find(b => b.textContent.trim() === '检查');
  if (check) check.click();
  await new Promise(r => setTimeout(r, 900));
  return inputs.length;
})()
`;
const res = await send("Runtime.evaluate", { expression: script, awaitPromise: true, returnByValue: true });
console.log("blanks:", res?.result?.value);

await sleep(600);
const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
fs.mkdirSync(OUT, { recursive: true });
const file = path.join(OUT, "memorize-cloze-tiers.png");
fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
console.log("shot ->", file);

ws.close();
child.kill();
process.exit(0);
