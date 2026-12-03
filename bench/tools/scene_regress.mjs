// Scene-library regression: render one beat per component in src/lib/catalog.md with the
// fixed params in tools/fixtures/scenes.js and compare a frame fingerprint against
// tools/refs/scene_hashes.json. Any drift in src/clean.js, src/lib/motion.js or
// src/lib/ui.js moves a pixel and fails here — before it reaches a project.
// Usage: node tools/scene_regress.mjs [--update]
//   (no flag)  compare against the stored reference, exit 1 on drift
//   --update   rewrite the reference from the current engine (do this only when the change
//              is intended, and say so in the commit/round report)
import { spawn } from 'child_process'; import fs from 'fs'; import path from 'path'; import os from 'os'; import { fileURLToPath } from 'url';
const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)));   // tools/ -> project root
const update = process.argv.includes('--update');
const refFile = path.join(root, 'tools/refs/scene_hashes.json');
const port = 9400 + Math.floor(Math.random() * 400);
const profDir = path.join(os.tmpdir(), `chrreg${port}`);
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--allow-file-access-from-files', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=${profDir}`, '--window-size=1080,1920', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets; for (let i = 0; i < 60; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.find(t => t.type === 'page')) break; } catch {} await sleep(200); }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => { const r = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true }); if (r.result.exceptionDetails) { console.error('EVAL FAIL:', expr.slice(0, 90), r.result.exceptionDetails.text, r.result.exceptionDetails.exception?.description?.slice(0, 300)); } return r.result.result?.value; };
await send('Page.enable');
await send('Emulation.setDeviceMetricsOverride', { width: 1080, height: 1920, deviceScaleFactor: 1, mobile: false });
await send('Page.navigate', { url: 'file://' + path.join(root, 'tools/fixtures/index.html') });
let ready = false; for (let i = 0; i < 120; i++) { if (await ev('window.READY===true')) { ready = true; break; } await sleep(200); }
if (!ready) { console.error('fixture never became READY (fonts/scenes failed to load)'); chrome.kill('SIGKILL'); process.exit(2); }
// fingerprint: the engine's own cheap signature plus a sampled pixel hash and ink count.
// Two hashes on purpose: sig catches layout/string changes, px catches sub-perceptual drift.
const FP = `(() => {
  const cv = document.getElementById('c'), d = cv.getContext('2d').getImageData(0, 0, cv.width, cv.height).data;
  let h1 = 2166136261, h2 = 5381, ink = 0, n = 0;
  for (let i = 0; i < d.length; i += 20) {
    const v = (d[i] << 16) | (d[i + 1] << 8) | d[i + 2];
    h1 = ((h1 ^ v) * 16777619) >>> 0; h2 = (((h2 * 33) >>> 0) ^ v) >>> 0;
    const lum = (d[i] * 0.299 + d[i + 1] * 0.587 + d[i + 2] * 0.114);
    if (lum < 150) ink++; n++;
  }
  return { px: h1.toString(16).padStart(8, '0') + h2.toString(16).padStart(8, '0'), ink: ink, sampled: n, sig: window.canvasSig(), w: cv.width, h: cv.height };
})()`;
const names = JSON.parse(await ev('JSON.stringify(CFG.scenes)'));
const D = JSON.parse(await ev('JSON.stringify(CFG.dur)'));
const at = process.argv.find(a => a.startsWith('--at='));
const frac = at ? parseFloat(at.slice(5)) : 0.55;
const now = [];
let acc = 0;
for (let i = 0; i < D.length; i++) {
  const t = +(acc + D[i] * frac).toFixed(3); acc += D[i];
  await ev(`render(${t})`);
  const fp = JSON.parse(await ev(`JSON.stringify(${FP})`));
  now.push({ beat: i + 1, name: names[i] || `scene${i + 1}`, t: t, sig: fp.sig, px: fp.px, ink: fp.ink, sampled: fp.sampled });
}
const ref = fs.existsSync(refFile) ? JSON.parse(fs.readFileSync(refFile, 'utf8')) : null;
if (update || !ref) {
  fs.mkdirSync(path.dirname(refFile), { recursive: true });
  fs.writeFileSync(refFile, JSON.stringify({ engine: 'clean.js+motion.js+ui.js', frac: frac, at: new Date().toISOString().slice(0, 10), scenes: now }, null, 1));
  console.log(`scene_regress: wrote reference for ${now.length} component scenes -> ${path.relative(root, refFile)}`);
  now.forEach(s => console.log(`  ${String(s.beat).padStart(2)} ${s.name.padEnd(18)} t=${s.t.toFixed(2)} sig=${s.sig} px=${s.px} ink=${s.ink}`));
} else {
  const byName = new Map(ref.scenes.map(s => [s.name, s]));
  const drift = [];
  for (const s of now) {
    const r = byName.get(s.name);
    if (!r) { drift.push(`${s.name}: not in the reference (new component? run --update)`); continue; }
    const why = [];
    if (r.sig !== s.sig) why.push(`sig ${r.sig} -> ${s.sig}`);
    if (r.px !== s.px) why.push(`px ${r.px} -> ${s.px}`);
    if (Number.isFinite(r.ink) && Math.abs(r.ink - s.ink) / Math.max(1, r.ink) > 0.02) why.push(`ink ${r.ink} -> ${s.ink}`);
    console.log(`  ${why.length ? 'DRIFT' : 'ok   '} ${s.name.padEnd(18)} t=${s.t.toFixed(2)} ${why.join(', ')}`);
    if (why.length) drift.push(`${s.name}: ${why.join(', ')}`);
  }
  if (drift.length) {
    console.log(`\nscene_regress: ${drift.length} of ${now.length} component scenes drifted`);
    drift.forEach(d => console.log('  - ' + d));
    chrome.kill('SIGKILL'); try { fs.rmSync(profDir, { recursive: true, force: true }); } catch {} process.exit(1);
  }
  console.log(`\nscene_regress: ${now.length}/${now.length} component scenes match the reference`);
}
ws.close(); chrome.kill('SIGKILL'); try { fs.rmSync(profDir, { recursive: true, force: true }); } catch {} process.exit(0);
