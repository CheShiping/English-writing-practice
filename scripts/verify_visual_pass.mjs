#!/usr/bin/env node
/**
 * Targeted check for the 2026-12 visual pass:
 *   1. buttons / cards render as rounded rectangles (not pills),
 *   2. the homepage rail keeps gliding while the cursor hovers a card, and that card highlights,
 *   3. the floating header is detached from the viewport edges and is white,
 *   4. the old "pause" row under the rail is gone.
 *
 * Usage: node scripts/verify_visual_pass.mjs [--base http://localhost:3458] [--port 9344]
 */
import { spawn } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";

const argv = process.argv.slice(2);
const arg = (n, d) => {
  const i = argv.indexOf(`--${n}`);
  return i >= 0 && argv[i + 1] ? argv[i + 1] : d;
};
const BASE = arg("base", "http://localhost:3458");
const PORT = Number(arg("port", "9344"));

const CHROME = [
  process.env.CHROME_PATH,
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "C:/Program Files (x86)/Google/Chrome/Application/chrome.exe",
].filter(Boolean).find((p) => fs.existsSync(p));
if (!CHROME) {
  console.error("FAIL: Chrome not found");
  process.exit(1);
}

const profile = fs.mkdtempSync(path.join(os.tmpdir(), "ewp-vis-"));
const chrome = spawn(CHROME, [
  "--headless=new",
  "--disable-gpu",
  "--no-sandbox",
  "--no-proxy-server",
  "--disable-dev-shm-usage",
  "--hide-scrollbars",
  "--window-size=1280,900",
  `--user-data-dir=${profile}`,
  `--remote-debugging-port=${PORT}`,
], { stdio: "ignore" });

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

let results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok, detail });
  console.log(`${ok ? "PASS" : "FAIL"}  ${name}  ${detail}`);
};

try {
  let ws;
  for (let i = 0; i < 40; i++) {
    try {
      const list = await (await fetch(`http://127.0.0.1:${PORT}/json`)).json();
      const page = list.find((t) => t.type === "page");
      if (page) {
        ws = new WebSocket(page.webSocketDebuggerUrl);
        break;
      }
    } catch {}
    await sleep(250);
  }
  if (!ws) throw new Error("CDP did not come up");
  await new Promise((r) => (ws.onopen = r));

  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((r) => {
      const i = ++id;
      pending.set(i, r);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const evaluate = async (expression) => {
    const r = await send("Runtime.evaluate", { expression, returnByValue: true, awaitPromise: true });
    if (r.result?.exceptionDetails) throw new Error(JSON.stringify(r.result.exceptionDetails));
    return r.result?.result?.value;
  };

  await send("Page.enable");
  await send("Page.navigate", { url: `${BASE}/` });
  await sleep(2200);

  // ---------- 1. radii ----------
  const radii = await evaluate(`(() => {
    const r = (el) => el ? getComputedStyle(el).borderRadius : null;
    const heroBtn = document.querySelector('main button[class*="rounded"]');
    const card = document.querySelector('.surface-flat');
    const chip = document.querySelector('.chip');
    return { heroBtn: r(heroBtn), card: r(card), chip: r(chip) };
  })()`);
  const isRect = (v) => {
    const n = parseFloat(String(v));
    return Number.isFinite(n) && n > 0 && n < 28;
  };
  check("hero button is a rounded rectangle", isRect(radii.heroBtn), radii.heroBtn);
  check("rail card is a rounded rectangle", isRect(radii.card), radii.card);
  check("chip is a rounded rectangle", isRect(radii.chip), radii.chip);

  // ---------- 2. rail keeps gliding under hover + card highlights ----------
  const rail = await evaluate(`(() => {
    const el = document.querySelector('.genre-rail');
    if (!el) return null;
    const b = el.getBoundingClientRect();
    return { x: b.left + b.width / 2, y: b.top + b.height / 2 };
  })()`);
  if (!rail) {
    check("rail present", false, "no .genre-rail");
  } else {
    // The rail sits below the first screen; bring it into the viewport before hovering.
    await evaluate(`document.querySelector('.genre-rail').scrollIntoView({ block: 'center', behavior: 'instant' })`);
    await sleep(300);
    const pt = await evaluate(`(() => {
      const card = [...document.querySelectorAll('.rail-card')].find((c) => {
        const r = c.getBoundingClientRect();
        return r.left >= 0 && r.right <= innerWidth && r.top >= 0 && r.bottom <= innerHeight;
      });
      const r = card.getBoundingClientRect();
      return { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    })()`);
    // park the mouse in the middle of a fully visible card
    await send("Input.dispatchMouseEvent", { type: "mouseMoved", x: pt.x, y: pt.y });
    await sleep(250);
    const before = await evaluate(`document.querySelector('.genre-rail').scrollLeft`);
    const hoveredBefore = await evaluate(`document.querySelectorAll('.rail-card:hover').length`);
    await sleep(700);
    const after = await evaluate(`document.querySelector('.genre-rail').scrollLeft`);
    const hoveredAfter = await evaluate(`document.querySelectorAll('.rail-card:hover').length`);
    const moved = Math.abs(after - before);
    check("rail keeps gliding while hovered", moved > 5, `scrollLeft ${before.toFixed(1)} -> ${after.toFixed(1)} (${moved.toFixed(1)}px in 0.7s)`);
    check("exactly one card highlighted under cursor", hoveredBefore === 1 && hoveredAfter === 1, `hover count ${hoveredBefore} / ${hoveredAfter}`);

    const hl = await evaluate(`(() => {
      const c = document.querySelector('.rail-card:hover');
      if (!c) return { missing: true };
      const s = getComputedStyle(c);
      return { border: s.borderColor, bg: s.backgroundColor, shadow: s.boxShadow !== 'none' };
    })()`);
    // Faint by request: the tint must exist, but no bright ring and no strong border.
    const faint = !hl.shadow && hl.bg !== "rgb(255, 255, 255)" && !!hl.border && !hl.border.startsWith("rgb(255, 122, 133)");
    check("hovered card faintly highlighted (no bright ring)", faint, JSON.stringify(hl));
  }

  // ---------- 3. floating header ----------
  const head = await evaluate(`(() => {
    const bar = document.querySelector('.site-header-bar');
    if (!bar) return null;
    const b = bar.getBoundingClientRect();
    const s = getComputedStyle(bar);
    return { left: b.left, top: b.top, right: innerWidth - b.right, bg: s.backgroundColor, radius: s.borderRadius };
  })()`);
  if (!head) {
    check("floating header present", false, "no .site-header-bar");
  } else {
    check("header detached from edges", head.left >= 6 && head.top >= 6 && head.right >= 6, `left ${head.left}px top ${head.top}px right ${head.right}px`);
    check("header is white", head.bg === "rgb(255, 255, 255)", head.bg);
    check("header bar rounded rectangle", isRect(head.radius), head.radius);
  }

  // ---------- 4. pause row removed ----------
  const pauseRow = await evaluate(`document.body.innerText.includes('暂停自动滑动') || [...document.querySelectorAll('button')].some(b => b.textContent.trim() === '暂停')`);
  check("pause row removed", pauseRow === false, `found=${pauseRow}`);

  // ---------- 5. phone width: header still fits ----------
  await send("Emulation.setDeviceMetricsOverride", { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
  await sleep(600);
  const phone = await evaluate(`(() => {
    const bar = document.querySelector('.site-header-bar').getBoundingClientRect();
    return { left: bar.left, right: innerWidth - bar.right, overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth };
  })()`);
  check("phone: header fits with margins", phone.left >= 4 && phone.right >= 4 && phone.overflow <= 0, JSON.stringify(phone));

  const navFit = await evaluate(`(() => {
    const nav = document.querySelector('.site-header-nav');
    const n = nav.getBoundingClientRect();
    const btns = [...nav.querySelectorAll('button')];
    const first = btns[0].getBoundingClientRect(), last = btns.at(-1).getBoundingClientRect();
    const brand = document.querySelector('.site-header-bar > button').getBoundingClientRect();
    const actions = document.querySelector('.site-header-actions').getBoundingClientRect();
    return { insideL: first.left >= n.left - 0.5, insideR: last.right <= n.right + 0.5,
      clearBrand: first.left >= brand.right, clearActions: last.right <= actions.left,
      btnH: Math.round(first.height), navW: Math.round(n.width) };
  })()`);
  check("phone: nav icons stay inside their block and clear brand/actions",
    navFit.insideL && navFit.insideR && navFit.clearBrand && navFit.clearActions && navFit.btnH >= 44,
    JSON.stringify(navFit));

  ws.close();
} catch (e) {
  console.error("FAIL: script error", e);
  results.push({ ok: false });
} finally {
  chrome.kill();
  try { fs.rmSync(profile, { recursive: true, force: true }); } catch {}
}

const failed = results.filter((r) => !r.ok).length;
console.log(failed ? `\nFAILED: ${failed} check(s)` : `\nOK: ${results.length} checks passed`);
process.exit(failed ? 1 : 0);
