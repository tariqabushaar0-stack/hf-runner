// Does the loaded font family actually cover the script we are about to draw?
// A missing Arabic face is silent: Chrome draws .notdef boxes and the frame audit
// (which only measures the boxes) still passes. This asks the browser directly.
// Usage: node tools/fontcheck.mjs "family:ما معركة بالعربية" "Lalezar:١٢٣" ...
import { spawn } from 'child_process';
import path from 'path';
import { fileURLToPath } from 'url';
const dir = path.dirname(path.dirname(fileURLToPath(import.meta.url)));
const port = 9400 + Math.floor(Math.random() * 400);
const chrome = spawn('google-chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--allow-file-access-from-files', '--hide-scrollbars', `--remote-debugging-port=${port}`, `--user-data-dir=/tmp/chrfc${port}`, '--window-size=1080,1920', 'about:blank'], { stdio: 'ignore' });
const sleep = ms => new Promise(r => setTimeout(r, ms));
let targets; for (let i = 0; i < 60; i++) { try { targets = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); if (targets.find(t => t.type === 'page')) break; } catch {} await sleep(200); }
const ws = new WebSocket(targets.find(t => t.type === 'page').webSocketDebuggerUrl); await new Promise(r => ws.onopen = r);
let id = 0; const pend = new Map(); ws.onmessage = m => { const d = JSON.parse(m.data); if (d.id && pend.has(d.id)) { pend.get(d.id)(d); pend.delete(d.id); } };
const send = (method, params = {}) => new Promise(r => { const i = ++id; pend.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
const ev = async expr => (await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true })).result.result?.value;
await send('Page.enable');
await send('Page.navigate', { url: 'file://' + path.join(dir, 'index.html') });
for (let i = 0; i < 120; i++) { if (await ev('window.READY===true')) break; await sleep(200); }
const specs = process.argv.slice(2);
if (!specs.length) specs.push('Baloo:معركة مؤتة ١٢٣', 'Lalezar:معركة ١٢٣');
let bad = 0;
for (const sp of specs) {
  const i = sp.indexOf(':'), fam = sp.slice(0, i), txt = sp.slice(i + 1);
  const ok = await ev(`document.fonts.check(${JSON.stringify('800 100px ' + fam)}, ${JSON.stringify(txt)})`);
  // width ratios catch a face that "loads" but renders .notdef: tofu boxes are all identical
  const w1 = await ev(`(() => { const c = document.getElementById('c').getContext('2d'); c.font = '800 100px ${fam}'; return c.measureText(${JSON.stringify(txt[0])}).width; })()`);
  const w2 = await ev(`(() => { const c = document.getElementById('c').getContext('2d'); c.font = '800 100px ${fam}'; return c.measureText(${JSON.stringify(txt)}).width; })()`);
  const shaped = w2 < w1 * txt.length * 0.92;   // joining makes real text narrower than n glyphs
  console.log(`${fam.padEnd(8)} coverage=${ok} width_first=${w1.toFixed(1)} width_all=${w2.toFixed(1)} shaped=${shaped}  ${JSON.stringify(txt)}`);
  if (!ok || !shaped) bad++;
}
ws.close(); chrome.kill();
console.log(bad ? `FONTCHECK FAIL (${bad})` : 'FONTCHECK PASS');
process.exit(bad ? 1 : 0);
