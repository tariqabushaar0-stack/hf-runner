// Clean product-demo rendering engine (crisp UI, canvas 2D, deterministic in time)
const W = 1080, H = 1920;
const C = { ink:'#23283b', mut:'#8b93a7', card:'#ffffff', brd:'#e7e9f4', org:'#f6821f', orgD:'#da6a0a',
  green:'#1fa96b', red:'#ef4c4a', blue:'#4a90e2', purple:'#8b5cf6', teal:'#14b8a6', yellow:'#ffc531',
  bgTop:'#f0f2fa', bgBot:'#faf6ef', dark:'#1e2433' };
let ctx;
const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const seg = (t, a, b) => clamp((t - a) / (b - a));
const lerp = (a, b, t) => a + (b - a) * t;
const E = {
  out: t => 1 - Math.pow(1 - t, 3),
  in: t => t * t * t,
  io: t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2,
  back: t => { const c = 1.70158; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); },
  elastic: t => t <= 0 ? 0 : t >= 1 ? 1 : Math.pow(2, -9 * t) * Math.sin((t * 10 - .75) * (2 * Math.PI) / 3) + 1,
};
const pop = (t, a, b = a + .55) => E.elastic(seg(t, a, b));
const rise = (t, a, b = a + .5) => E.out(seg(t, a, b));
function rr(x, y, w, h, r) { ctx.beginPath(); ctx.roundRect(x, y, w, h, Math.min(r, w / 2, h / 2)); }
function card(x, y, w, h, o = {}) {
  const { r = 26, fill = C.card, shadow = true, border = true, alpha = 1, bw = 2 } = o;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (shadow) { ctx.shadowColor = 'rgba(35,40,59,.13)'; ctx.shadowBlur = 34; ctx.shadowOffsetY = 10; }
  rr(x, y, w, h, r); ctx.fillStyle = fill; ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  if (border) { ctx.strokeStyle = C.brd; ctx.lineWidth = bw; rr(x, y, w, h, r); ctx.stroke(); }
  ctx.restore();
}
// rtl: null (default) = auto. Direction is RTL only when the string actually contains Arabic
// script, so a Latin sentence keeps its trailing period on the right; rtl:true/false still forces.
const AR_RE = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF\uFB50-\uFDFF\uFE70-\uFEFF]/;
const isRTL = s => AR_RE.test(String(s));
function T(s, x, y, o = {}) {
  const { size = 48, font = 'Baloo', c = C.ink, align = 'center', alpha = 1, rtl = null, w = 700, p = 1 } = o;
  if (alpha <= 0 || p <= 0) return 0;
  ctx.save(); ctx.font = `${w} ${size}px ${font}`; ctx.textAlign = align; ctx.textBaseline = 'middle';
  ctx.direction = (rtl === null || rtl === undefined) ? (isRTL(s) ? "rtl" : "ltr") : (rtl ? "rtl" : "ltr"); ctx.globalAlpha *= alpha;
  const tw = ctx.measureText(s).width;
  if (p < 1) { ctx.beginPath(); const x0 = align === 'center' ? -tw / 2 : align === 'left' ? 0 : -tw; ctx.save(); ctx.translate(x, y); ctx.rect(x0 - 14, -size * 1.1, tw * p + 28, size * 2.2); ctx.clip(); ctx.fillStyle = c; ctx.fillText(s, x0 + (align === 'center' ? 0 : 0), 0, ); ctx.restore(); ctx.restore(); return tw; }
  ctx.fillStyle = c; ctx.fillText(s, x, y); ctx.restore(); return tw;
}
function tw_(s, size, font = 'Baloo', w = 700) { ctx.save(); ctx.font = `${w} ${size}px ${font}`; const r = ctx.measureText(s).width; ctx.restore(); return r; }
const CAP_Y = 1560;
const CAP_GAP = .04; // dead air between two pills: they can never be on screen together
function caption(sc, t) {
  const caps = CFG.captions[sc] || [];
  for (let i = 0; i < caps.length; i++) {
    const [s, a, b] = caps[i];
    let t0 = CFG.lead + a - .05, t1 = CFG.lead + b + .18;
    // tail clamp: this pill is fully faded out at least CAP_GAP before the next one fades in
    if (i + 1 < caps.length) t1 = Math.min(t1, CFG.lead + caps[i + 1][1] - .05 - CAP_GAP);
    if (t < t0 || t1 <= t0 || t > t1) continue;
    const span = t1 - t0;
    // A short pill must still reach full opacity: cap the in-ramp at a third of its own
    // window instead of a flat 0.22 s, or a 0.5 s pill only ever half-fades in.
    const fi = Math.min(.22, Math.max(.08, span * .33));
    const fd = Math.min(.14, Math.max(.06, span * .25)); // fade-out never swallows the fade-in
    const k = E.out(seg(t, t0, t0 + fi)) * (1 - seg(t, t1 - fd, t1));
    let size = 54, w = tw_(s, size);
    if (w > 820) { size = Math.floor(54 * 820 / w); w = tw_(s, size); }
    ctx.save(); ctx.globalAlpha = k;
    const y = CAP_Y + (1 - k) * 16;
    ctx.shadowColor = 'rgba(35,40,59,.14)'; ctx.shadowBlur = 22; ctx.shadowOffsetY = 6;
    rr(540 - w / 2 - 36, y - 46, w + 72, 92, 46); ctx.fillStyle = 'rgba(255,255,255,.97)'; ctx.fill();
    ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
    T(s, 540, y + 3, { size, c: C.ink });
    ctx.restore();
  }
}
// window with browser chrome
function win(x, y, w, h, url, o = {}) {
  const { p = 1, dark = false, chrome = true } = o;
  if (p <= 0) return;
  if (!chrome) { ctx.save(); ctx.globalAlpha *= p; ctx.translate(0, (1 - E.out(p)) * 40); card(x, y, w, h, { r: 28, fill: dark ? C.dark : C.card }); ctx.restore(); return; }
  ctx.save(); ctx.globalAlpha = p; ctx.translate(0, (1 - E.out(p)) * 40);
  card(x, y, w, h, { r: 28, fill: dark ? C.dark : C.card });
  const tb = 76;
  rr(x, y, w, tb, 28); ctx.fillStyle = dark ? '#262e42' : '#f4f5fb'; ctx.fill();
  ctx.fillStyle = dark ? C.dark : C.card; ctx.fillRect(x, y + tb - 28, w, 28);
  ctx.strokeStyle = C.brd; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x, y + tb); ctx.lineTo(x + w, y + tb); ctx.stroke();
  ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { ctx.fillStyle = c; ctx.beginPath(); ctx.arc(x + 44 + i * 34, y + 38, 10, 0, 7); ctx.fill(); });
  if (url) { rr(x + 170, y + 18, w - 210, 40, 20); ctx.fillStyle = dark ? '#1a2130' : '#ffffff'; ctx.fill(); ctx.strokeStyle = C.brd; ctx.lineWidth = 1.5; rr(x + 170, y + 18, w - 210, 40, 20); ctx.stroke();
    T(url, x + 170 + (w - 210) / 2, y + 39, { size: 30, rtl: false, c: C.mut, w: 500 }); }
  ctx.restore();
}
// official Cloudflare logo (cloud mark image + wordmark text)
let IMG = {};
function logoLock(x, y, h, o = {}) {
  const { alpha = 1, p = 1, word = true, wc = C.ink } = o;
  if (!IMG.logo) return;
  const iw = h * (1366 / 618);
  ctx.save(); ctx.globalAlpha = alpha;
  if (p < 1) { ctx.beginPath(); ctx.rect(x, y - h / 2, (iw + (word ? h * 3.4 : 0)) * p, h); ctx.clip(); }
  ctx.drawImage(IMG.logo, x, y - h / 2, iw, h);
  if (word) T('Cloudflare', x + iw + h * .55, y + 2, { size: h * .78, font: 'Baloo', rtl: false, c: wc, align: 'left', w: 800 });
  ctx.restore();
  return iw;
}
// icons (crisp strokes)
function icShield(x, y, s, col = C.org) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, -52); ctx.lineTo(44, -36); ctx.lineTo(44, 4); ctx.quadraticCurveTo(44, 34, 0, 52); ctx.quadraticCurveTo(-44, 34, -44, 4); ctx.lineTo(-44, -36); ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.restore();
}
function icBolt(x, y, s, col = C.yellow) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(8, -52); ctx.lineTo(-30, 6); ctx.lineTo(-4, 6); ctx.lineTo(-10, 52); ctx.lineTo(30, -8); ctx.lineTo(3, -8); ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.restore();
}
function icHeart(x, y, s, col = '#f45b9b') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 40); ctx.bezierCurveTo(-55, 0, -38, -42, 0, -16); ctx.bezierCurveTo(38, -42, 55, 0, 0, 40); ctx.closePath();
  ctx.fillStyle = col; ctx.fill(); ctx.restore();
}
function icGlobe(x, y, s, col = C.blue) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = col; ctx.lineWidth = 6;
  ctx.beginPath(); ctx.arc(0, 0, 46, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.ellipse(0, 0, 20, 46, 0, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-46, 0); ctx.lineTo(46, 0); ctx.moveTo(-38, -24); ctx.lineTo(38, -24); ctx.moveTo(-38, 24); ctx.lineTo(38, 24); ctx.stroke(); ctx.restore();
}
function icUser(x, y, s, col = C.blue) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(0, -24, 20, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(0, 40, 34, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.restore();
}
function icServer(x, y, s, col = '#6b7688') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  for (let i = 0; i < 2; i++) { rr(-46, -44 + i * 52, 92, 42, 8); ctx.fillStyle = '#eef0f7'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 4; rr(-46, -44 + i * 52, 92, 42, 8); ctx.stroke();
    ctx.fillStyle = i ? C.green : C.green; ctx.beginPath(); ctx.arc(-30, -23 + i * 52, 5, 0, 7); ctx.fill(); }
  ctx.restore();
}
function icCheck(x, y, s, col = C.green) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = col; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(-26, 2); ctx.lineTo(-6, 24); ctx.lineTo(30, -22); ctx.stroke(); ctx.restore();
}
function icX(x, y, s, col = C.red) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.strokeStyle = col; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(-20, -20); ctx.lineTo(20, 20); ctx.moveTo(20, -20); ctx.lineTo(-20, 20); ctx.stroke(); ctx.restore();
}
function icCal(x, y, s, col = C.red) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rr(-44, -40, 88, 88, 14); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = '#d9dce8'; ctx.lineWidth = 4; rr(-44, -40, 88, 88, 14); ctx.stroke();
  rr(-44, -40, 88, 26, 14); ctx.fillStyle = col; ctx.fill();
  ctx.fillStyle = '#fff'; ctx.fillRect(-44, -18, 88, 4);
  ctx.restore();
}
function icBulb(x, y, s, col = C.yellow) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.arc(0, -10, 34, 0, 7); ctx.fillStyle = col; ctx.fill();
  rr(-14, 22, 28, 20, 6); ctx.fillStyle = '#b9b128'; ctx.fill();
  ctx.strokeStyle = col; ctx.lineWidth = 6; ctx.lineCap = 'round';
  for (let i = 0; i < 8; i++) { const a = i * Math.PI / 4; ctx.beginPath(); ctx.moveTo(Math.cos(a) * 48, -10 + Math.sin(a) * 48); ctx.lineTo(Math.cos(a) * 60, -10 + Math.sin(a) * 60); ctx.stroke(); }
  ctx.restore();
}
function icDoc(x, y, s, col = C.blue) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-34, -46); ctx.lineTo(12, -46); ctx.lineTo(34, -24); ctx.lineTo(34, 46); ctx.lineTo(-34, 46); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.stroke();
  ctx.strokeStyle = '#c6cbdb'; ctx.lineWidth = 5; ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-20, -8 + i * 16); ctx.lineTo(20, -8 + i * 16); ctx.stroke(); }
  ctx.restore();
}
function icEnvelope(x, y, s, col = '#6b7688') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rr(-40, -28, 80, 56, 8); ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 4.5; rr(-40, -28, 80, 56, 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-40, -26); ctx.lineTo(0, 10); ctx.lineTo(40, -26); ctx.stroke();
  ctx.restore();
}
function chip(x, y, s, fg, bg, o = {}) {
  const { size = 34, alpha = 1 } = o;
  const w = tw_(s, size) + 44;
  ctx.save(); ctx.globalAlpha = alpha;
  rr(x - w / 2, y - 28, w, 56, 28); ctx.fillStyle = bg; ctx.fill();
  T(s, x, y + 2, { size, c: fg, rtl: /[\u0600-\u06ff]/.test(s) });
  ctx.restore(); return w;
}
function toast(x, y, s, col, o = {}) {
  const { size = 36, alpha = 1 } = o;
  const w = tw_(s, size) + 96;
  ctx.save(); ctx.globalAlpha = alpha;
  ctx.shadowColor = 'rgba(35,40,59,.15)'; ctx.shadowBlur = 20; ctx.shadowOffsetY = 6;
  rr(x - w / 2, y - 34, w, 68, 34); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.beginPath(); ctx.arc(x - w / 2 + 38, y, 15, 0, 7); ctx.fillStyle = col; ctx.fill();
  if (col === C.green) icCheck(x - w / 2 + 38, y, .4, '#fff'); else icX(x - w / 2 + 38, y, .4, '#fff');
  T(s, x + 26, y + 2, { size, c: C.ink });
  ctx.restore();
}
function cursor(x, y, o = {}) {
  const { down = false, alpha = 1 } = o;
  ctx.save(); ctx.globalAlpha = alpha; ctx.translate(x, y);
  if (down) { ctx.beginPath(); ctx.arc(6, 6, 30, 0, 7); ctx.strokeStyle = 'rgba(74,144,226,.6)'; ctx.lineWidth = 5; ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 52); ctx.lineTo(14, 40); ctx.lineTo(24, 62); ctx.lineTo(36, 57); ctx.lineTo(26, 36); ctx.lineTo(44, 35); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = C.ink; ctx.lineWidth = 4; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}
function sparkline(x, y, w, h, seed, col) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = 5; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath();
  const n = 16;
  for (let i = 0; i <= n; i++) { const v = .5 + .5 * Math.sin(i * 1.7 + seed) * Math.cos(i * .6 + seed * 2); const px = x + w * i / n, py = y + h * (1 - (0.25 + 0.6 * ((v + 1) / 2) * (0.4 + i / n))); i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.stroke(); ctx.restore();
}
function confettiClean(t0, t, cx, cy, n = 34) {
  const lt = t - t0; if (lt < 0 || lt > 2.8) return;
  const cols = [C.org, C.blue, C.green, C.purple, C.yellow, '#f45b9b'];
  for (let i = 0; i < n; i++) {
    const a = (i * 2.399) + .4, sp = 200 + (i % 7) * 90, k = E.out(clamp(lt / 1.1));
    const x = cx + Math.cos(a) * sp * k, y = cy + Math.sin(a) * sp * k * .75 + 300 * Math.max(0, lt - .7) ** 2;
    ctx.save(); ctx.globalAlpha = 1 - seg(lt, 2.0, 2.8); ctx.translate(x, y); ctx.rotate(lt * 3 + i);
    ctx.fillStyle = cols[i % 6]; rr(-9, -5, 18, 10, 3); ctx.fill(); ctx.restore();
  }
}
const starts = []; { let a = 0; for (const d of CFG.dur) { starts.push(a); a += d; } }
const TOTAL = CFG.dur.reduce((a, b) => a + b, 0);
async function init() {
  const cv = document.getElementById('c'); cv.width = W; cv.height = H; ctx = cv.getContext('2d');
  const fonts = [['Baloo', 'fonts/BalooBhaijaan2.ttf', '400 800'], ['Lalezar', 'fonts/Lalezar-Regular.ttf', '400'],
    // Faces added for the scene library: Inter makes the in-window UI mocks read as a real
    // product (email rows, pricing cards, tables), Kufi is a second Arabic headline face so
    // two reels never share one typographic voice. All local files, nothing fetched.
    ['Inter', 'fonts/Inter-Regular.otf', '400'], ['Inter', 'fonts/Inter-Medium.otf', '500'],
    ['Inter', 'fonts/Inter-SemiBold.otf', '600'], ['Inter', 'fonts/Inter-Bold.otf', '700'],
    ['Kufi', 'fonts/NotoKufiArabic-Bold.ttf', '700 800']];
  for (const [n, u, w] of fonts) { try { const f = new FontFace(n, `url(${u})`, { weight: w }); await f.load(); document.fonts.add(f); } catch (e) { console.warn('font skipped', n, u); } }
  for (const [k, u] of Object.entries(CFG.logos || {})) { IMG[k] = new Image(); await new Promise(r => { IMG[k].onload = r; IMG[k].onerror = r; IMG[k].src = u; }); }
  window.READY = true;
}
function bgDraw(t) {
  const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, C.bgTop); g.addColorStop(1, C.bgBot);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  // staticBg pins the pastel blobs: a drifting background makes every frame unique, which
  // defeats frame reuse in the renderer. The drift is sub-perceptual, so pinning it costs
  // nothing on screen and lets identical frames be copied instead of re-captured.
  const bt = CFG.staticBg ? 0 : t;
  const blobs = [[180, 300, 260, 'rgba(246,130,31,.10)'], [930, 700, 300, 'rgba(74,144,226,.10)'], [200, 1500, 280, 'rgba(139,92,246,.08)'], [900, 1720, 260, 'rgba(31,169,107,.08)']];
  blobs.forEach(([x, y, r, c], i) => {
    const yy = y + Math.sin(bt * .5 + i * 1.7) * 24;
    const rg = ctx.createRadialGradient(x, yy, 0, x, yy, r); rg.addColorStop(0, c); rg.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = rg; ctx.fillRect(x - r, yy - r, r * 2, r * 2);
  });
}
function sceneAt(t) { let i = 0; for (let k = 0; k < starts.length; k++) if (t >= starts[k]) i = k; return i; }
function render(t) {
  // scene-local time passed in
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  bgDraw(t);
  const i = sceneAt(t), lt = t - starts[i], D = CFG.dur[i];
  const zq = CFG.zoomSteps ? Math.round(E.io(seg(lt, 0, D)) * CFG.zoomSteps) / CFG.zoomSteps : E.io(seg(lt, 0, D));
  const z = 1.015 + .045 * zq;
  const TR = (fn) => { ctx.save(); ctx.translate(540, 900); ctx.scale(z, z); ctx.translate(-540, -900); fn(); ctx.restore(); };
  // Hard cut between scenes. A crossfade drew the previous scene underneath the new one for
  // .45 s, so two headlines, two cards and two caption stacks were visible at once (ghosted
  // double text) at every boundary. Each scene ends with >1 s of caption-free air, so a cut
  // lands on a clean frame; the per-element rise()/pop() animations carry the motion instead.
  // Overlap at the boundary: the outgoing beat lifts and softens over its last .16 s while
  // the incoming beat is already fully entered on its first frame (the PRE pre-roll inside
  // scenes.js puts every entrance at ~100% before t=0). So the next entrance begins before
  // this exit finishes, and no frame ever shows two headlines at once.
  const ex = E.io(seg(lt, D - .16, D));
  ctx.save();
  if (ex > 0) { ctx.translate(0, -26 * ex); ctx.globalAlpha *= 1 - .20 * ex; }
  TR(() => SCENES[i](lt, D));
  ctx.restore();
  caption(i, lt);
  // intro veil 0.15 s and outro 0.30 s: a fade can never leave a beat half-faded for
  // longer than the 0.15 s the brief allows, and the opener is the only beat it touches.
  const f0 = 1 - seg(t, 0, .15), f1 = seg(t, TOTAL - .30, TOTAL);
  if (f0 > 0 || f1 > 0) { ctx.save(); ctx.globalAlpha = Math.max(f0, f1); ctx.fillStyle = C.bgBot; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}
window.addEventListener('load', init);
// Cheap content signature of the frame just drawn: 36x64 thumbnail hashed with an
// integer mix. render.mjs compares it with the previous frame and copies the PNG
// instead of paying for a screenshot capture when nothing on screen changed.
window.canvasSig = function () {
  const s = document.createElement('canvas'); s.width = 36; s.height = 64;
  const c = s.getContext('2d'); c.drawImage(document.getElementById('c'), 0, 0, 36, 64);
  const d = c.getImageData(0, 0, 36, 64).data;
  let h = 5381;
  for (let i = 0; i < d.length; i += 4) h = ((h * 33) ^ (d[i] << 16 | d[i + 1] << 8 | d[i + 2])) | 0;
  return h;
};
