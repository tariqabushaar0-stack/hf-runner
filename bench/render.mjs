// Usage:
//   node render.mjs <outDir> all [k/n]        render every frame (shard k of n)
//   node render.mjs <outDir> scenes:2,4       render only the frames of scenes 2 and 4 (1-based)
//   node render.mjs <outDir> 1.5,3.0          render single timestamps (t1.5.png)
// Frames already on disk are skipped, so a run is resumable. A frame whose canvas
// signature matches the frame just drawn is copied from that PNG instead of being
// captured again ("reused"), which is what makes static tails cheap.
import { spawn } from 'child_process'; import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath } from 'url';
const dir = path.dirname(fileURLToPath(import.meta.url)); const out = process.argv[2]; const arg = process.argv[3] || 'all';
const part = process.argv[4] ? process.argv[4].split('/').map(Number) : [0, 1]; // k/n for parallel shards
fs.mkdirSync(out, { recursive: true });
const port = 9300 + Math.floor(Math.random() * 500);
const profDir = path.join(os.tmpdir(), `chr${port}`);   // honours TMPDIR, so profiles stay in the profile's own scratch
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--allow-file-access-from-files', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profDir}`, '--window-size=1080,1920', 'about:blank'], { stdio: 'ignore' });
// build.sh runs each shard under `timeout`; a killed shard must still take its browser and
// profile with it, otherwise every aborted pass leaves a ~44 MB /tmp dir behind.
const reap = () => { try { chrome.kill('SIGKILL'); } catch {} try { fs.rmSync(profDir, { recursive: true, force: true }); } catch {} process.exit(0); };
process.on('SIGTERM', reap); process.on('SIGINT', reap);
const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets; for (let i = 0; i < 50; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.find(t => t.type === 'page')) break; } catch {} await sleep(200); }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value;
await send('Page.enable'); await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: +(process.env.DSF||1), mobile: false });
await send('Page.navigate', { url: 'file://' + path.join(dir, 'index.html') });
for (let i = 0; i < 100; i++) { if (await ev('window.READY===true')) break; await sleep(200); }
// Guard: a shard whose CSS viewport is not 1080x1920 captures the top-left 720x1280 of a
// 1080-wide canvas, so the layout looks 1.5x too big and is clipped at the right edge while
// every PNG is still a valid 720x1280 image. Assert the viewport, then assert each capture.
const vp = JSON.parse(await ev('JSON.stringify({w:innerWidth,h:innerHeight,dpr:devicePixelRatio})'));
if (vp.w !== 1080 || vp.h !== 1920) { console.error(`BAD VIEWPORT ${vp.w}x${vp.h} dpr=${vp.dpr} - refusing to render`); process.exit(3); }
const expW = Math.round(1080 * (+(process.env.DSF || 1)));
const total = await ev('TOTAL'); const fps = await ev('CFG.fps');
const part2 = (a, b) => [a, b];
let times = [];
if (arg === 'all') { const n = Math.round(total * fps); for (let i = 0; i < n; i++) if (i % part[1] === part[0]) times.push([i, i / fps]); }
else if (arg.startsWith('scenes:')) {
  const want = arg.slice(7).split(',').map(Number);
  const durs = await ev('JSON.stringify(CFG.dur)'); const D = JSON.parse(durs);
  let acc = 0; const ranges = D.map(d => { const a = acc; acc += d; return [a, acc]; });
  const n = Math.round(total * fps);
  for (let i = 0; i < n; i++) {
    const t = i / fps; const si = ranges.findIndex(([a, b]) => t >= a && t < b) + 1;
    if (want.includes(si)) times.push([i, t]);
  }
}
else times = arg.split(',').map((t, i) => [i, parseFloat(t)]);
const t0 = Date.now();
let reused = 0, drawn = 0, lastSig = null, lastFile = null;
for (const [i, t] of times) {
  const fn = path.join(out, arg === 'all' || arg.startsWith('scenes:') ? `f${String(i).padStart(5, '0')}.png` : `t${t}.png`);
  if (fs.existsSync(fn)) continue;
  await ev(`render(${t})`);
  const sig = await ev('canvasSig()');
  if (sig !== null && sig === lastSig && lastFile && fs.existsSync(lastFile)) {
    fs.copyFileSync(lastFile, fn); reused++; lastFile = fn; continue;
  }
  const r = await send('Page.captureScreenshot', { format: 'png' });
  const png = Buffer.from(r.result.data, 'base64');
  const cw = png.readUInt32BE(16), ch = png.readUInt32BE(20);
  if (cw !== expW || ch !== Math.round(1920 * (+(process.env.DSF || 1)))) { console.error(`BAD CAPTURE f${i}: ${cw}x${ch} expected ${expW}`); process.exit(4); }
  fs.writeFileSync(fn, png);
  lastSig = sig; lastFile = fn; drawn++;
}
console.log(`frames target=${times.length} drawn=${drawn} reused=${reused} wall=${((Date.now()-t0)/1000).toFixed(1)}s total=${total.toFixed(2)}s`);
ws.close(); chrome.kill('SIGKILL'); try { fs.rmSync(profDir, { recursive: true, force: true }); } catch {} process.exit(0);
