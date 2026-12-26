/**
 * Screenshot the 逐段套写 view (paragraph-by-paragraph scaffold).
 *
 * Usage: node scripts/shot_scaffold.mjs [--base http://localhost:3000]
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
const PORT = Number(arg("port", 9450));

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
    }
  }
  throw new Error("Chrome not found; set CHROME_PATH");
}

const chrome = findChrome();
const profile = fs.mkdtempSync(path.join(process.env.TEMP ?? ".", "ewp-scaffold-"));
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

// 进入 邀请信 → 选四川 2023 真题 → 逐段套写
await send("Page.navigate", { url: `${BASE}/draft?genre=invitation` });
await sleep(2600);

const click = (text) => `
(() => {
  const btn = [...document.querySelectorAll('button')].find(b => (b.textContent||'').includes(${JSON.stringify(text)}));
  if (btn) { btn.click(); return true; }
  return false;
})()
`;

const r1 = await send("Runtime.evaluate", { expression: click("邀请外教参加世界地球日"), awaitPromise: true });
console.log("点真题:", r1?.result?.value);
await sleep(1400);

// 确认当前是「逐段套写」模式（默认就是），并截图
const shot = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
fs.mkdirSync(OUT, { recursive: true });
const file = path.join(OUT, "draft-scaffold.png");
fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
console.log("shot ->", file);

// 展开「看这篇怎么写」
const r2 = await send("Runtime.evaluate", {
  expression: `(() => {
    const b = [...document.querySelectorAll('button')].find(x => (x.textContent||'').includes('看这篇怎么写'));
    if (b) { b.click(); return true; }
    return false;
  })()`,
});
console.log("点范文:", r2?.result?.value);
await sleep(700);

const shot2 = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: true });
const file2 = path.join(OUT, "draft-scaffold-revealed.png");
fs.writeFileSync(file2, Buffer.from(shot2.data, "base64"));
console.log("shot ->", file2);

ws.close();
child.kill();
process.exit(0);
