// Deterministic layout audit: instead of eyeballing frames, record the bounding box of
// every string the scene actually draws, then check them in Python (tools/audit_text.py).
// Usage: node textbox.mjs out/textboxes.json [t1,t2,...]
//        (no times -> 3 samples per scene: +0.45s, middle, -0.35s)
import { spawn } from 'child_process'; import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath } from 'url';
const dir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));   // tools/ -> project root
const outFile = process.argv[2] || 'out/textboxes.json';
const port = 9800 + Math.floor(Math.random() * 400);
const profDir = path.join(os.tmpdir(), `chrtb${port}`);   // honours TMPDIR, so profiles stay in the profile's own scratch
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--allow-file-access-from-files', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profDir}`, '--window-size=1080,1920', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets; for (let i = 0; i < 60; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.find(t => t.type === 'page')) break; } catch {} await sleep(200); }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) { console.error('EVAL FAIL:', expr.slice(0, 80), r.result.exceptionDetails.text, r.result.exceptionDetails.exception?.description?.slice(0, 300)); } return r.result.result?.value; };
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'file://' + path.join(dir, 'index.html') });
for (let i = 0; i < 120; i++) { if (await ev('window.READY===true')) break; await sleep(200); }
// hook: every fillText/strokeText records where the glyphs actually landed
await ev(`(() => {
  window.__TB = [];
  const P = CanvasRenderingContext2D.prototype;
  const hook = (name) => { const f = P[name];
    P[name] = function (s, x, y, mw) {
      try {
        const m = this.font.match(/(\\d+(?:\\.\\d+)?)px/); const size = m ? +m[1] : 16;
        const w = mw !== undefined ? mw : this.measureText(s).width;
        const a = this.textAlign || 'start';
        const x0 = a === 'center' ? x - w / 2 : a === 'right' || a === 'end' ? x - w : x;
        // alpha is the *live* ctx.globalAlpha at draw time (T() multiplies into it), so the
        // lint can tell "never finished fading in" from "deliberately faded".
        window.__TB.push({ s: String(s), x0: x0, x1: x0 + w, y0: y - size * 0.86, y1: y + size * 0.30, size: size, a: a, alpha: (this.globalAlpha === undefined ? 1 : this.globalAlpha) });
      } catch (e) {}
      return f.apply(this, arguments);
    }; };
  hook('fillText'); hook('strokeText');
  return true;
})()`);
const total = await ev('TOTAL'), fps = await ev('CFG.fps');
let times;
if (process.argv[3]) times = process.argv[3].split(',').map(Number);
else {
  const D = JSON.parse(await ev('JSON.stringify(CFG.dur)'));
  times = []; let acc = 0;
  D.forEach(d => { times.push(+(acc + 0.45).toFixed(3), +(acc + d / 2).toFixed(3), +(acc + d - 0.35).toFixed(3)); acc += d; });
}
const res = [];
// Ink profile: rows that actually carry pixels. Text boxes alone cannot see cards, charts or
// mocks, so the "empty vertical strip" check reads this instead of text gaps alone.
const INK = `(() => {
  const c = document.getElementById('c'), g = c.getContext('2d'), W = c.width, H = c.height;
  const d = g.getImageData(0, 0, W, H).data;
  const hist = new Map();
  for (let y = 0; y < H; y += 16) for (let x = 0; x < W; x += 16) {
    const i = (y * W + x) * 4, k = ((d[i] >> 3) << 10) | ((d[i + 1] >> 3) << 5) | (d[i + 2] >> 3);
    hist.set(k, (hist.get(k) || 0) + 1);
  }
  let bk = 0, bn = -1; for (const [k, n] of hist) if (n > bn) { bn = n; bk = k; }
  const br = ((bk >> 10) & 31) << 3, bg = ((bk >> 5) & 31) << 3, bb = (bk & 31) << 3;
  const step = 4, bands = []; let cur = null;
  for (let y0 = 0; y0 < H; y0 += step) {
    let ink = 0;
    for (let y = y0; y < Math.min(H, y0 + step) && ink <= 4; y++) {
      const off = y * W * 4;
      for (let x = 0; x < W; x += 2) {
        const i = off + x * 4;
        if (Math.abs(d[i] - br) + Math.abs(d[i + 1] - bg) + Math.abs(d[i + 2] - bb) > 36 && ++ink > 4) break;
      }
    }
    if (ink > 4) { if (cur) cur[1] = y0 + step; else cur = [y0, y0 + step]; }
    else if (cur) { bands.push(cur); cur = null; }
  }
  if (cur) bands.push(cur);
  return JSON.stringify(bands);
})()`;
for (const t of times) {
  await ev('window.__TB.length = 0');
  await ev(`render(${t})`);
  const boxes = JSON.parse(await ev('JSON.stringify(window.__TB)'));
  res.push({ t: t, boxes: boxes, ink: JSON.parse(await ev(INK)) });
}
fs.writeFileSync(outFile, JSON.stringify({ w: await ev('document.getElementById("c").width'), h: await ev('document.getElementById("c").height'), total: total, fps: fps, cfg: JSON.parse(await ev('JSON.stringify(CFG)')), samples: res }, null, 0));
console.log(`textboxes ${res.length} samples -> ${outFile}`);
ws.close(); chrome.kill('SIGKILL'); try { fs.rmSync(profDir, { recursive: true, force: true }); } catch {} process.exit(0);
