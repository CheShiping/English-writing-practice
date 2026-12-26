/**
 * Screenshot the pages that changed in this session, for a visual check.
 *
 * Usage: node scripts/shot_pages.mjs [--base http://localhost:3000] [--out build/shots]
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
const OUT = path.resolve(arg("out", "build/shots"));
const PORT = Number(arg("port", 9444));

const CHROME_CANDIDATES = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "google-chrome",
  "chromium",
].filter(Boolean);

const PAGES = [
  { path: "/patterns", name: "patterns", full: true },
  { path: "/ai", name: "ai", full: true },
  { path: "/memorize?genre=invitation", name: "memorize-fill", full: false },
  { path: "/", name: "home", full: false },
];

function findChrome() {
  for (const c of CHROME_CANDIDATES) {
    try {
      if (c.includes("/") || c.includes("\\")) {
        if (fs.existsSync(c)) return c;
      } else {
        const r = spawn(c, ["--version"], { stdio: "ignore" });
        if (r.pid) return c;
      }
    } catch {
      /* try the next candidate */
    }
  }
  throw new Error("Chrome not found; set CHROME_PATH");
}

const chrome = findChrome();
const profile = fs.mkdtempSync(path.join(process.env.TEMP ?? ".", "ewp-shot-"));
const child = spawn(chrome, [
  "--headless=new",
  `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`,
  "--no-first-run",
  "--no-default-browser-check",
  "--disable-gpu",
  "--hide-scrollbars",
  "--window-size=1280,900",
  "about:blank",
]);
child.stderr.on("data", () => {});

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function cdpTargets() {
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
  throw new Error("Chrome did not expose a debugging target");
}

const wsUrl = await cdpTargets();
const { WebSocket } = await import("node:worker_threads").then(() => globalThis);
const ws = new WebSocket(wsUrl);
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
await send("Emulation.setDeviceMetricsOverride", {
  width: 1280,
  height: 900,
  deviceScaleFactor: 1,
  mobile: false,
});

fs.mkdirSync(OUT, { recursive: true });

for (const page of PAGES) {
  await send("Page.navigate", { url: `${BASE}${page.path}` });
  await sleep(2600);
  const shot = await send("Page.captureScreenshot", {
    format: "png",
    captureBeyondViewport: page.full,
  });
  const file = path.join(OUT, `${page.name}.png`);
  fs.writeFileSync(file, Buffer.from(shot.data, "base64"));
  console.log(`shot ${page.path} -> ${file}`);
}

ws.close();
child.kill();
process.exit(0);
