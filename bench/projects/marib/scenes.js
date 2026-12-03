// «سد مأرب» — 14 beats, script and fact table in SCRIPT.md.
// Raster: assets/marib-wide.png — a real OpenStreetMap render captured in headless Chrome
// (URL + bbox in SCRIPT.md § (e)). Everything else is canvas.
const SCENES = [];
const INK = C.ink, MUT2 = '#5b6478', ORG = '#f6821f', BLU = '#2f6fed', TEA = '#0f9488', RED = '#e0483c';
const SND = '#b08a52', SND2 = '#8d6c3c';          // the dam's earth and stone
const RK = '#b3ae9f', RK2 = '#6f6a5c';            // the abutment rock: cold grey, faceted
const ERT = '#c9a468', ERT2 = '#8d6c3c';          // the embankment: warm sand, compacted
// ---- layout grid (1080 x 1920 canvas) -----------------------------------------------
// 80 px clear edge, 920 px card (60 px side margins inside it), headline >= 80,
// key number >= 150, no type below 34. The caption pill's top edge is y = 1514,
// so the note line lives at 1432 — a 62 px gap, never touching the pill.
const PAD = 80, CW = 920, CX = 540, NOTE_Y = 1432;
// Entrance pre-roll: the first frame of a beat is already its +0.18 s frame and starts at
// 90% opacity, so no beat ever opens on an empty or half-faded card.
const PRE = .18;
const ent = (t, d = 0) => .90 + .10 * E.out(clamp((t + PRE - d) / .18));
const AR = v => String(v).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);
// measured, not guessed: the dam sits at this pixel of the 2160x2400 raster (SCRIPT.md § (e))
const DAM = [566, 1395], RES = [410, 1584];

// ---------- type ----------
function fitT(s, x, y, size, maxW, o = {}) {
  let z = size;
  while (z > 30 && tw_(s, z, o.font || 'Baloo', o.w || 800) > maxW) z -= 2;
  return T(s, x, y, Object.assign({}, o, { size: z }));
}
function head(s, t) {
  const k = ent(t); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k;
  chip(CX, 150, s, '#fff', INK, { size: 34 }); ctx.restore();
}
function title(s, t, y = 262, size = 84, o = {}) {
  const k = ent(t); if (k <= 0) return 0;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 8);
  const w = fitT(s, CX, y, size, 900, Object.assign({ c: INK, font: 'Baloo', w: 800 }, o));
  ctx.restore(); return w;
}
function note(s, t, y = NOTE_Y, size = 36, c = MUT2, o = {}) {
  const k = ent(t, .06); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k;
  fitT(s, CX, y, size, 860, Object.assign({ c, w: 700 }, o)); ctx.restore();
}
// one row of RTL text, right-aligned at the card's inner right edge
function rowR(s, xr, y, size, c = INK, w = 700) {
  T(s, xr, y, { size, c, w, align: 'right' });
}
function divider(x0, x1, y, c = '#e3e7f2', lw = 3) {
  ctx.save(); ctx.strokeStyle = c; ctx.lineWidth = lw; ctx.beginPath();
  ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.restore();
}
// ---------- marks ----------
function arrow(x0, y0, x1, y1, c = ORG, lw = 8, hs = 20, alpha = 1) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.strokeStyle = c; ctx.fillStyle = c;
  ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
  const a = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - Math.cos(a - .42) * hs, y1 - Math.sin(a - .42) * hs);
  ctx.lineTo(x1 - Math.cos(a + .42) * hs, y1 - Math.sin(a + .42) * hs);
  ctx.closePath(); ctx.fill(); ctx.restore();
}
function dot(x, y, r, c, a = 1) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = c; ctx.fill(); ctx.restore(); }
function ring(x, y, r, c, lw = 4, a = 1, dash = null) {
  if (a <= 0 || r <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = c; ctx.lineWidth = lw;
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke(); ctx.restore();
}
function shot(rect, img, s, fx, fy, cx, cy, alpha = 1) {
  if (!img || !img.width) return;
  ctx.save();
  rr(rect[0], rect[1], rect[2], rect[3], rect[4] === undefined ? 22 : rect[4]);
  ctx.clip(); ctx.globalAlpha *= alpha;
  ctx.drawImage(img, cx - fx * s, cy - fy * s, img.width * s, img.height * s);
  ctx.restore();
}
function attribution(x, y, a = 1) {
  ctx.save(); ctx.globalAlpha *= a;
  const s = '© OpenStreetMap contributors';
  const w = tw_(s, 34, 'Baloo', 600) + 30;
  rr(x - w, y - 22, w, 44, 10); ctx.fillStyle = 'rgba(255,255,255,.9)'; ctx.fill();
  T(s, x - w / 2, y, { size: 34, c: '#4b5563', w: 600, rtl: false }); ctx.restore();
}
// A camera over the raster that ALWAYS covers the window: the scale is raised to the
// minimum that fills the card on both axes, and the camera is clamped into the range where
// the image still reaches every edge. Without this the tile slides off the card and leaves a
// white gutter on one side and a hard crop on the other.
function mapcam(body, wantS, camX, camY) {
  const [x, y, w, h] = body, IW = IMG.dam.width, IH = IMG.dam.height;
  const s = Math.max(w / IW, h / IH, wantS);
  const halfW = (w / 2) / s, halfH = (h / 2) / s;
  return {
    s,
    fx: Math.min(Math.max(camX, halfW), IW - halfW),
    fy: Math.min(Math.max(camY, halfH), IH - halfH),
    cx: x + w / 2, cy: y + h / 2,
  };
}
// where a raster pixel lands on screen for a given camera
const m2s = (c, px, py) => [c.cx + (px - c.fx) * c.s, c.cy + (py - c.fy) * c.s];
function pin(x, y, s = 1, a = 1, c = BLU) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(0, 0);
  ctx.bezierCurveTo(-4, -34, -30, -44, -30, -66);
  ctx.arc(0, -66, 30, Math.PI, 0);
  ctx.bezierCurveTo(30, -44, 4, -34, 0, 0);
  ctx.closePath();
  ctx.shadowColor = 'rgba(20,30,60,.35)'; ctx.shadowBlur = 14; ctx.shadowOffsetY = 5;
  ctx.fillStyle = c; ctx.fill(); ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.beginPath(); ctx.arc(0, -66, 11, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.restore();
}
// a stone intake block: masonry courses, drawn, never clip art
function stone(x, y, w, h, a = 1, c = ERT2) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  rr(x, y, w, h, 8); ctx.fillStyle = '#e7dcc8'; ctx.fill();
  ctx.strokeStyle = c; ctx.lineWidth = 4; rr(x, y, w, h, 8); ctx.stroke();
  ctx.strokeStyle = 'rgba(141,108,60,.45)'; ctx.lineWidth = 2;
  const rows = Math.max(2, Math.round(h / 70));
  for (let i = 1; i < rows; i++) {
    ctx.beginPath(); ctx.moveTo(x + 3, y + (h / rows) * i); ctx.lineTo(x + w - 3, y + (h / rows) * i); ctx.stroke();
  }
  for (let i = 1; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(x + (w / 3) * i, y + 3); ctx.lineTo(x + (w / 3) * i, y + h - 3); ctx.stroke();
  }
  ctx.restore();
}
// jagged rock face: a filled mass with angular facets, cold grey so it never reads as earth.
// The top edge is the jagged one; both vertical edges run to the valley floor, so the mass
// meets the embankment and the water without leaving a white sliver of card between them.
function rockMass(xa, xb, top, base, a) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  const n = 9, span = (xb - xa) / n;
  ctx.beginPath(); ctx.moveTo(xa, base);
  for (let i = 0; i <= n; i++) ctx.lineTo(xa + i * span, top - ((i % 2) ? 44 : 8) - ((i * 17) % 12));
  ctx.lineTo(xb, base); ctx.closePath();
  ctx.fillStyle = RK; ctx.fill();
  ctx.strokeStyle = RK2; ctx.lineWidth = 5; ctx.stroke();
  // facet lines: straight, irregular, nothing like the horizontal compaction of an embankment
  ctx.save(); ctx.clip();
  ctx.strokeStyle = 'rgba(111,106,92,.42)'; ctx.lineWidth = 3;
  for (let i = 0; i < 7; i++) {
    const xx = xa + 12 + i * span;
    ctx.beginPath(); ctx.moveTo(xx, top - 60); ctx.lineTo(xx + 30, base - 16); ctx.stroke();
  }
  ctx.restore(); ctx.restore();
}

// ============ 1. browser-window UI — the place ============
SCENES.push((t, D) => {
  head('٠١ · الموقع', t);
  title('سدٌّ في قلب الصحراء', t, 262, 84);
  const k = ent(t);
  ctx.save(); ctx.globalAlpha *= k;
  const x = PAD, y = 390, w = CW, h = 960;
  win(x, y, w, h, 'openstreetmap.org');
  const body = [x, y + 76, w, h - 76];
  const cam = mapcam(body, 0, 700, 1240);
  cam.s *= 1 + .06 * E.io(seg(t, .3, D));
  shot(body, IMG.dam, cam.s, cam.fx, cam.fy, cam.cx, cam.cy);
  const [px, py] = m2s(cam, DAM[0], DAM[1]);
  const pu = .5 + .5 * Math.sin(t * 6);
  ring(px, py, 30 + pu * 22, 'rgba(47,111,237,.55)', 4, 1);
  ring(px, py, 62 + pu * 34, 'rgba(47,111,237,.26)', 3, 1);
  pin(px, py, 1.1, 1);
  attribution(x + w - 26, y + h - 34);
  ctx.restore();
  note('على الخريطة: الخزان والسدّ عند مخرجه', t);
});

// ============ 2. real map + route — where it sits ============
SCENES.push((t, D) => {
  head('٠٢ · على الخريطة', t);
  title('سبعة كيلومترات قبل مأرب', t, 262, 80);
  const x = PAD, y = 380, w = CW, h = 900;
  ctx.save(); ctx.globalAlpha *= ent(t);
  win(x, y, w, h, 'openstreetmap.org');
  ctx.restore();
  ctx.save(); ctx.globalAlpha *= ent(t);
  const body = [x, y + 76, w, h - 76];
  const cam = mapcam(body, .86, DAM[0], DAM[1]);
  // a real camera move, not a nudge: 0.86 → 0.99 over the beat, eased in and out, so the
  // tile keeps travelling while the leader line and the labels settle over it
  cam.s *= 1 + .15 * E.io(seg(t, 0, D));
  shot(body, IMG.dam, cam.s, cam.fx, cam.fy, cam.cx, cam.cy);
  const [dx, dy] = m2s(cam, DAM[0], DAM[1]);
  // ripple at the pin: two rings leaving the point, so the eye lands there before the leader
  for (let i = 0; i < 2; i++) {
    const rp = ((t / 1.5) + i * .5) % 1;
    ctx.save(); ctx.globalAlpha *= ent(t) * (1 - rp) * .45;
    ctx.beginPath(); ctx.arc(dx, dy, 12 + 46 * rp, 0, Math.PI * 2);
    ctx.strokeStyle = BLU; ctx.lineWidth = 5; ctx.stroke(); ctx.restore();
  }
  pin(dx, dy, .95, 1);
  // scale bar, measured off this tile: the OSM bbox is 0.1200° of longitude at lat 15.41°
  // = 12.878 km across the 2160 px raster → 5.94 m per raster px (0.1285° of latitude
  // gives 5.92 m/px, so 5.94 is the honest figure). 1 km on screen = 1000·cam.s/5.94 px.
  const M_PER_PX = 5.94, bar = 1000 * cam.s / M_PER_PX;
  if (ent(t) > .5) {
    const bx = x + 44, by = y + h - 52;
    ctx.save(); ctx.globalAlpha *= .95;
    ctx.fillStyle = 'rgba(255,255,255,.92)'; rr(bx - 18, by - 44, bar + 132, 62, 12); ctx.fill();
    ctx.strokeStyle = INK; ctx.lineWidth = 5; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + bar, by);
    ctx.moveTo(bx, by - 9); ctx.lineTo(bx, by); ctx.moveTo(bx + bar, by - 9); ctx.lineTo(bx + bar, by);
    ctx.stroke();
    T('١ كم', bx + bar + 16, by - 12, { size: 34, c: INK, w: 700, align: 'left' });
    ctx.restore();
  }
  // the old city is 7 km up-valley, off this tile: a dashed leader to a chevron at the map's edge
  const g = E.io(seg(t, .6, 1.5));
  const ex = Math.min(x + w - 90, dx + 300), ey = Math.max(y + 140, dy - 250);
  const lx = dx + (ex - dx) * g, ly = dy + (ey - dy) * g;
  if (g > .02) {
    ctx.save(); ctx.strokeStyle = ORG; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.setLineDash([16, 12]); ctx.globalAlpha *= .95;
    ctx.beginPath(); ctx.moveTo(dx, dy); ctx.lineTo(lx, ly); ctx.stroke();
    ctx.restore();
    if (g > .93) {
      const a = Math.atan2(ey - dy, ex - dx);
      arrow(ex - Math.cos(a) * 26, ey - Math.sin(a) * 26, ex, ey, ORG, 6, 18, 1);
    }
  }
  // label sits up and left of the arrowhead, clear of it
  const kl = ent(t, 1.05);
  if (kl > 0) {
    ctx.save(); ctx.globalAlpha *= kl;
    const lcx = Math.min(ex - 160, x + w - 160);
    rr(lcx - 140, ey - 106, 280, 64, 14); ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.fill();
    T('٧ كم إلى المدينة', lcx, ey - 72, { size: 34, c: INK, w: 700 });
    ctx.restore();
  }
  attribution(x + w - 26, y + h - 34);
  ctx.restore();
  note('السدّ يقف على وادي ذنة، شمال شرق مأرب', t);
});

// ============ 3. formation / units — what it is made of ============
// An elevation from downstream, drawn to fill the card: the reservoir is a tall water body
// with a live wave line and a depth gradient, the two abutments are cold faceted rock, the
// body between them is warm compacted earth, and the two stone intakes stand proud of the crest.
SCENES.push((t, D) => {
  head('٠٣ · البناء', t);
  title('جسر ترابي بين مدخلين', t, 262, 82);
  const B = 1296;                                    // valley floor (ground line)
  const CR = 762;                                   // crest height
  const TOP = 470;                                   // top of the water body
  ctx.save(); ctx.globalAlpha *= ent(t);
  card(PAD, 372, CW, 1010, { r: 26, fill: '#f8fafd' });
  ctx.restore();
  ctx.save(); rr(PAD, 372, CW, 1010, 26); ctx.clip();

  // --- the reservoir: a real water body, 292 px tall, gradient + animated wave line ---
  const kw = ent(t);
  if (kw > 0) {
    ctx.save(); ctx.globalAlpha *= kw;
    const wg = ctx.createLinearGradient(0, TOP, 0, CR);
    wg.addColorStop(0, 'rgba(47,111,237,.46)'); wg.addColorStop(1, 'rgba(47,111,237,.20)');
    ctx.beginPath(); ctx.moveTo(232, TOP);
    for (let xx = 232; xx <= 848; xx += 8) ctx.lineTo(xx, TOP + Math.sin(xx / 46 + t * 3.2) * 5);
    ctx.lineTo(848, CR); ctx.lineTo(232, CR); ctx.closePath();
    ctx.fillStyle = wg; ctx.fill();
    ctx.strokeStyle = 'rgba(47,111,237,.75)'; ctx.lineWidth = 5; ctx.stroke();
    // a second, slower wave line just under the surface so the water reads as moving
    ctx.strokeStyle = 'rgba(47,111,237,.35)'; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let xx = 250; xx <= 830; xx += 8) ctx.lineTo(xx, 545 + Math.sin(xx / 60 - t * 2.4) * 4);
    ctx.stroke();
    ctx.restore();
  }

  // --- the two abutments: cold, faceted, clearly not earth ---
  rockMass(80, 254, 700, B, ent(t, .04));
  rockMass(826, 1000, 700, B, ent(t, .06));

  // --- the earth body: warm sand, compacted courses, dead level at the crest ---
  const k1 = ent(t, .1);
  if (k1 > 0) {
    const yTop = CR + (B - CR) * (1 - E.out(seg(t, .28, 1.0)) * .0);   // already at crest on frame 1
    ctx.save(); ctx.globalAlpha *= k1;
    const shape = () => {
      ctx.beginPath();
      ctx.moveTo(250, B); ctx.lineTo(360, yTop); ctx.lineTo(720, yTop); ctx.lineTo(830, B); ctx.closePath();
    };
    const eg = ctx.createLinearGradient(0, yTop, 0, B);
    eg.addColorStop(0, '#d8b479'); eg.addColorStop(1, '#b98f52');
    shape(); ctx.fillStyle = eg; ctx.fill();
    ctx.save(); ctx.clip();
    ctx.strokeStyle = 'rgba(141,108,60,.34)'; ctx.lineWidth = 3;
    for (let y = B - 26; y > yTop; y -= 26) { ctx.beginPath(); ctx.moveTo(240, y); ctx.lineTo(840, y); ctx.stroke(); }
    ctx.restore();
    shape(); ctx.strokeStyle = ERT2; ctx.lineWidth = 5; ctx.stroke();
    // the crest: a dark compacted cap, and the water behind it stops here
    ctx.beginPath(); ctx.moveTo(360, yTop); ctx.lineTo(720, yTop);
    ctx.strokeStyle = '#6f5b3c'; ctx.lineWidth = 16; ctx.lineCap = 'butt'; ctx.stroke();
    ctx.restore();
  }

  // --- the two stone intakes: cut into the rock, proud of the crest, gates at the foot ---
  [0, 1].forEach(i => {
    const k = ent(t, .34 + i * .06);
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha *= k;
    const x0 = i ? 690 : 314;
    stone(x0, 640, 76, B - 640, 1);
    // the head of the tower, standing clear of the crest
    rr(x0 - 10, 606, 96, 46, 8); ctx.fillStyle = '#efe6d4'; ctx.fill();
    ctx.strokeStyle = ERT2; ctx.lineWidth = 4; rr(x0 - 10, 606, 96, 46, 8); ctx.stroke();
    // the gate at the foot of the tower, water discharging through it
    rr(x0 + 12, B - 108, 52, 100, 4); ctx.fillStyle = 'rgba(47,111,237,.62)'; ctx.fill();
    ctx.strokeStyle = 'rgba(47,111,237,.85)'; ctx.lineWidth = 4; rr(x0 + 12, B - 108, 52, 100, 4); ctx.stroke();
    for (let j = 0; j < 3; j++) { rr(x0 + 14, B - 100 + j * 32, 48, 9, 3); ctx.fillStyle = ORG; ctx.fill(); }
    ctx.restore();
  });

  // --- labels and the ground line, all >= 34 px ---
  divider(96, 984, B + 6, '#b9c0d0', 4);
  T('صخر', 150, B + 56, { size: 36, c: RK2, w: 800 });
  T('تراب مدكوك', 540, B + 56, { size: 36, c: ERT2, w: 800 });
  T('صخر', 930, B + 56, { size: 36, c: RK2, w: 800 });
  ctx.save(); ctx.globalAlpha *= ent(t, .2);
  T('الخزان', 756, TOP + 62, { size: 36, c: BLU, w: 800 });
  ctx.restore();
  note('الجسر محصور بين مدخلي ماء منحوتين في الصخر', t);
  ctx.restore();
});

// ============ 4. big number counter — the size ============
SCENES.push((t, D) => {
  head('٠٤ · الحجم', t);
  title('نصف كيلومتر من الطين', t, 262, 84);
  ctx.save(); ctx.globalAlpha *= ent(t);
  card(PAD, 380, CW, 900, { r: 34 });
  const g = .55 + .45 * E.out(seg(t, .05, 1.1));
  T(AR(Math.round(650 * g)), 596, 540, { size: 168, c: INK, w: 800 });
  T('م', 772, 540, { size: 84, c: MUT2, w: 700 });
  T('طول الجسر', CX, 646, { size: 40, c: MUT2, w: 700 });
  divider(180, 900, 716);
  ctx.restore();
  // one cross-section, one scale: 100 m base against 15 m height is genuinely this flat
  const k = ent(t, .22);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    const bx = 176, bw = 728, by = 1120;
    const hgt = 15 * (bw / 100);                 // same px-per-metre both ways
    const shape = () => {
      ctx.beginPath(); ctx.moveTo(bx, by); ctx.lineTo(bx + 118, by - hgt);
      ctx.lineTo(bx + bw - 118, by - hgt); ctx.lineTo(bx + bw, by); ctx.closePath();
    };
    shape(); ctx.fillStyle = 'rgba(201,164,104,.55)'; ctx.fill();
    ctx.save(); shape(); ctx.clip();
    ctx.strokeStyle = 'rgba(141,108,60,.32)'; ctx.lineWidth = 2;
    for (let y = by - 8; y > by - hgt; y -= 13) { ctx.beginPath(); ctx.moveTo(bx, y); ctx.lineTo(bx + bw, y); ctx.stroke(); }
    ctx.restore();
    shape(); ctx.strokeStyle = ERT2; ctx.lineWidth = 5; ctx.stroke();
    arrow(bx - 34, by, bx - 34, by - hgt, TEA, 5, 0);
    arrow(bx - 34, by - hgt, bx - 34, by, TEA, 5, 0);
    T('١٥ م', bx - 34, by - hgt - 34, { size: 40, c: TEA, w: 800 });   // above the measure: 84 px clear of the card edge
    arrow(bx + 40, by + 66, bx + bw - 40, by + 66, BLU, 5, 0);
    arrow(bx + bw - 40, by + 66, bx + 40, by + 66, BLU, 5, 0);
    T('١٠٠ م عرض القاعدة', CX, by + 118, { size: 38, c: BLU, w: 700 });
    ctx.restore();
  }
  note('مقطع عرضي بمقياس واحد للمتر على المحورين', t);
});

// ============ 5. diagram / mechanism — the machine ============
// "Not a wall but a gate": both openings are drawn large — five spillway channels through the
// crest, and the two stone sluice gates at the foot with water running out into the canals.
SCENES.push((t, D) => {
  head('٠٥ · الآلة', t);
  title('ليست جدارًا، بل بوابة', t, 262, 84);
  ctx.save(); ctx.globalAlpha *= ent(t);
  card(PAD, 372, CW, 1010, { r: 26, fill: '#f8fafd' });
  ctx.restore();
  ctx.save(); rr(PAD, 372, CW, 1010, 26); ctx.clip();

  // the wadi: a tall water body on the upstream side, right of the dam
  ctx.save(); ctx.globalAlpha *= ent(t);
  const wg = ctx.createLinearGradient(0, 430, 0, 1300);
  wg.addColorStop(0, 'rgba(47,111,237,.44)'); wg.addColorStop(1, 'rgba(47,111,237,.18)');
  ctx.beginPath(); ctx.moveTo(660, 470);
  for (let xx = 660; xx <= 1000; xx += 8) ctx.lineTo(xx, 470 + Math.sin(xx / 52 + t * 3) * 5);
  ctx.lineTo(1000, 1300); ctx.lineTo(660, 1300); ctx.closePath();
  ctx.fillStyle = wg; ctx.fill();
  ctx.strokeStyle = 'rgba(47,111,237,.7)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
  T('وادي ذنة', 830, 540, { size: 38, c: '#fff', w: 800 });

  // the dam: a wall across the wadi, crest at the top
  ctx.save(); ctx.globalAlpha *= ent(t, .04);
  const dg = ctx.createLinearGradient(0, 400, 0, 1320);
  dg.addColorStop(0, '#d8b479'); dg.addColorStop(1, '#b98f52');
  rr(560, 400, 84, 920, 6); ctx.fillStyle = dg; ctx.fill();
  ctx.strokeStyle = ERT2; ctx.lineWidth = 5; rr(560, 400, 84, 920, 6); ctx.stroke();
  ctx.strokeStyle = 'rgba(111,91,60,.45)'; ctx.lineWidth = 2;
  for (let y = 424; y < 1310; y += 28) { ctx.beginPath(); ctx.moveTo(562, y); ctx.lineTo(642, y); ctx.stroke(); }
  ctx.beginPath(); ctx.moveTo(560, 400); ctx.lineTo(644, 400);
  ctx.strokeStyle = '#6f5b3c'; ctx.lineWidth = 12; ctx.stroke();
  ctx.restore();

  // five spillway channels through the crest, each with water running in it
  for (let i = 0; i < 5; i++) {
    const k = ent(t, .12 + i * .05);
    if (k <= 0) continue;
    ctx.save(); ctx.globalAlpha *= k;
    const y = 448 + i * 168;
    rr(566, y, 72, 96, 8); ctx.fillStyle = '#fff'; ctx.fill();
    ctx.strokeStyle = BLU; ctx.lineWidth = 4; rr(566, y, 72, 96, 8); ctx.stroke();
    // the water inside, dashes running down the channel
    ctx.save(); rr(570, y + 4, 64, 88, 6); ctx.clip();
    ctx.fillStyle = 'rgba(47,111,237,.42)'; ctx.fillRect(570, y + 4, 64, 88);
    ctx.strokeStyle = 'rgba(47,111,237,.95)'; ctx.lineWidth = 5;
    ctx.setLineDash([14, 12]); ctx.lineDashOffset = -t * 120;
    ctx.beginPath(); ctx.moveTo(602, y - 10); ctx.lineTo(602, y + 110); ctx.stroke();
    ctx.restore();
    T(AR(i + 1), 700, y + 48, { size: 34, c: BLU, w: 800 });
    ctx.restore();
  }

  // the two sluice gates at the foot, large, with water flowing out through them
  [0, 1].forEach(i => {
    const k = ent(t, .26 + i * .08);
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha *= k;
    const gx = i ? 452 : 372, gy = 1076 + i * 0;
    // stone jamb around the gate
    stone(gx - 14, gy - 18, 108, 168, 1);
    rr(gx, gy, 80, 132, 6); ctx.fillStyle = ORG; ctx.fill();
    ctx.strokeStyle = '#c05f10'; ctx.lineWidth = 4; rr(gx, gy, 80, 132, 6); ctx.stroke();
    for (let j = 1; j < 4; j++) {
      ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(gx + 4, gy + (132 / 4) * j); ctx.lineTo(gx + 76, gy + (132 / 4) * j); ctx.stroke();
    }
    // the jet leaving the gate, dashes flowing
    ctx.save();
    ctx.strokeStyle = 'rgba(47,111,237,.9)'; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.setLineDash([18, 14]); ctx.lineDashOffset = -t * 150;
    ctx.beginPath(); ctx.moveTo(gx - 4, gy + 74); ctx.lineTo(196, gy + 74); ctx.stroke();
    ctx.restore();
    arrow(246, gy + 74, 200, gy + 74, 'rgba(47,111,237,.95)', 6, 16);
    ctx.restore();
  });
  T('قناة الشمال', 300, 1024, { size: 36, c: ORG, w: 800 });
  T('قناة الجنوب', 300, 1262, { size: 36, c: ORG, w: 800 });
  note('خمسة مصارف للفيضان تمنع الطغيان', t);
  ctx.restore();
});

// ============ 6. icon grid — the parts ============
SCENES.push((t, D) => {
  head('٠٦ · الأجزاء', t);
  title('قناة كيلومتر إلى الخزان', t, 262, 80);
  const tiles = ['جسر ترابي', 'مدخل حجري', 'بوابة', 'مصرف فيضان', 'قناة', 'خزان توزيع'];
  tiles.forEach((lab, i) => {
    const col = i % 3, row = (i / 3) | 0;
    const x = PAD + col * 317, y = 390 + row * 432, w = 286, h = 400;
    const k = ent(t, i * .04);
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 10);
    card(x, y, w, h, { r: 28, fill: C.card });
    const cx = x + w / 2, cy = y + 156;
    if (i === 0) {
      const eg = ctx.createLinearGradient(0, cy - 44, 0, cy + 52);
      eg.addColorStop(0, '#d8b479'); eg.addColorStop(1, '#b98f52');
      ctx.beginPath(); ctx.moveTo(cx - 84, cy + 54); ctx.lineTo(cx - 34, cy - 46); ctx.lineTo(cx + 34, cy - 46); ctx.lineTo(cx + 84, cy + 54); ctx.closePath();
      ctx.fillStyle = eg; ctx.fill(); ctx.strokeStyle = ERT2; ctx.lineWidth = 4; ctx.stroke();
    }
    if (i === 1) { stone(cx - 46, cy - 58, 92, 116, 1); }
    if (i === 2) { rr(cx - 44, cy - 54, 88, 108, 8); ctx.fillStyle = ORG; ctx.fill(); T('٢', cx, cy + 2, { size: 58, c: '#fff', w: 800 }); }
    if (i === 3) { for (let j = 0; j < 3; j++) { rr(cx - 62 + j * 44, cy - 34, 32, 74, 6); ctx.fillStyle = '#dfeafc'; ctx.fill(); ctx.strokeStyle = BLU; ctx.lineWidth = 3; rr(cx - 62 + j * 44, cy - 34, 32, 74, 6); ctx.stroke(); } }
    if (i === 4) { ctx.strokeStyle = TEA; ctx.lineWidth = 10; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - 68, cy + 34); ctx.bezierCurveTo(cx - 22, cy - 66, cx + 22, cy + 66, cx + 68, cy - 34); ctx.stroke(); }
    if (i === 5) { rr(cx - 58, cy - 26, 116, 84, 8); ctx.fillStyle = 'rgba(47,111,237,.20)'; ctx.fill(); ctx.strokeStyle = BLU; ctx.lineWidth = 4; rr(cx - 58, cy - 26, 116, 84, 8); ctx.stroke(); T('١٠٠٠ م', cx, cy + 16, { size: 34, c: BLU, w: 800 }); }
    rowR(lab, x + w - 24, y + 320, 38, MUT2);
    ctx.restore();
  });
  note('قناة بطول ألف متر، وقناة الخزان آخر الطريق', t);
});

// ============ 7. big number counter — the fields ============
SCENES.push((t, D) => {
  head('٠٧ · الواحة', t);
  title('تسعة آلاف هكتار', t, 262, 84);
  ctx.save(); ctx.globalAlpha *= ent(t);
  card(PAD, 380, CW, 580, { r: 34 });
  const g = .55 + .45 * E.out(seg(t, .05, 1.1));
  T(AR(Math.round(9600 * g)), 512, 528, { size: 156, c: INK, w: 800 });
  T('هكتار', 800, 556, { size: 56, c: MUT2, w: 700 });
  T('تحت الريّ', CX, 646, { size: 40, c: MUT2, w: 700 });
  ctx.restore();
  // the fields fill in behind it, one tile per ~240 ha
  const nx = 8, ny = 5;
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const k = seg(t, .25 + (j * nx + i) * .014, .55 + (j * nx + i) * .014);
    if (k <= 0) continue;
    const x = 168 + i * 96, y = 1030 + j * 56;
    ctx.save(); ctx.globalAlpha *= .22 + .68 * k;
    rr(x, y, 80, 44, 8); ctx.fillStyle = (i + j) % 3 ? 'rgba(15,148,136,.55)' : 'rgba(201,164,104,.55)'; ctx.fill();
    ctx.restore();
  }
  note('مساحة الريّ المقدّرة للواحة في ذروتها', t);
});

// ============ 8. before / after — the silt ============
SCENES.push((t, D) => {
  head('٠٨ · الطمي', t);
  title('الخزان يمتلئ طينًا', t, 262, 84);
  ctx.save(); ctx.globalAlpha *= ent(t);
  card(PAD, 380, CW, 980, { r: 34 });
  const L = PAD + 46, R = PAD + CW - 46;
  // panel A: the reservoir in use
  T('قبل', L + 46, 456, { size: 40, c: MUT2, w: 700 });
  const by = 900;
  const wg = ctx.createLinearGradient(0, by - 320, 0, by);
  wg.addColorStop(0, 'rgba(47,111,237,.42)'); wg.addColorStop(1, 'rgba(47,111,237,.24)');
  ctx.fillStyle = wg; ctx.fillRect(L, by - 320, R - L, 320);
  ctx.strokeStyle = 'rgba(47,111,237,.8)'; ctx.lineWidth = 4;
  ctx.beginPath();
  for (let xx = L; xx <= R; xx += 8) ctx.lineTo(xx, by - 320 + Math.sin(xx / 60 + t * 2.6) * 5);
  ctx.stroke();
  divider(L, R, by, ERT2, 6);
  T('ماء', CX, by - 150, { size: 44, c: BLU, w: 800 });
  ctx.restore();
  // panel B: 33 m of silt under a shallow pool
  const k2 = ent(t, .18);
  if (k2 > 0) {
    ctx.save(); ctx.globalAlpha *= k2;
    divider(L, R, 960, '#e3e7f2', 3);
    T('بعد', L + 46, 1030, { size: 40, c: MUT2, w: 700 });
    const gy = 1330, full = 300;
    const progress = E.io(seg(t, .06, D * .70));
    const sh = 92 + (full - 92) * progress;
    const sg = ctx.createLinearGradient(0, gy - sh, 0, gy);
    sg.addColorStop(0, '#d3b184'); sg.addColorStop(1, '#a8814c');
    ctx.fillStyle = sg; ctx.fillRect(L, gy - sh, R - L, sh);
    for (let i = 0; i < 70; i++) {
      const px = L + ((i * 47) % 100) / 100 * (R - L);
      const py = gy - sh + ((i * 61) % 100) / 100 * (sh - 20);
      dot(px, py, 3.4, 'rgba(141,108,60,.5)', .8);
    }
    ctx.fillStyle = 'rgba(47,111,237,.36)'; ctx.fillRect(L, gy - sh - 44, R - L, 44);
    ctx.strokeStyle = 'rgba(47,111,237,.8)'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(L, gy - sh - 44); ctx.lineTo(R, gy - sh - 44); ctx.stroke();
    divider(L, R, gy, ERT2, 6);
    // the measurement
    arrow(R - 44, gy - sh, R - 44, gy, SND2, 5, 14);
    arrow(R - 44, gy, R - 44, gy - sh, SND2, 5, 14);
    rr(R - 300, gy - sh - 108, 236, 92, 18); ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.fill();
    T('٣٣ م طمي', R - 182, gy - sh - 74, { size: 44, c: SND2, w: 800 });
    T('متراكم', R - 182, gy - sh - 34, { size: 34, c: ERT2, w: 700 });
    ctx.restore();
  }
  note('الرواسب رفعت القاع، فقلّ ما يحمله الخزان', t);
});

// ============ 9. timeline — the breaches ============
SCENES.push((t, D) => {
  head('٠٩ · الصدوع', t);
  title('أربعة تصدّعات في قرن', t, 262, 82);
  const x0 = 130, x1 = 950, y = 1010;
  const yr = v => x0 + (v - 400) / 200 * (x1 - x0);
  ctx.save(); ctx.globalAlpha *= ent(t);
  ctx.strokeStyle = '#cfd6e6'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  for (let v = 400; v <= 600; v += 25) {
    ctx.strokeStyle = '#e0e5f0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(yr(v), y - 14); ctx.lineTo(yr(v), y + 14); ctx.stroke();
  }
  ctx.restore();
  const ticks = [
    { v: 449.5, up: 1, num: '٤٤٩–٤٥٠', lab: 'تصدّعان', at: .04, c: RED },
    { v: 542, up: 1, num: '٥٤٢', lab: 'تصدّع', at: .16, c: RED },
    { v: 548, up: -1, num: '٥٤٨', lab: 'تصدّع', at: .28, c: RED },
    { v: 575, up: -1, num: '٥٧٥', lab: 'الانكسار', at: .40, c: INK },
  ];
  ticks.forEach(tk => {
    const k = ent(t, tk.at); if (k <= 0) return;
    const X = yr(tk.v), up = tk.up, stem = 96;
    ctx.save(); ctx.globalAlpha *= k;
    ctx.strokeStyle = tk.c; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(X, y); ctx.lineTo(X, y - up * stem); ctx.stroke();
    ctx.beginPath(); ctx.arc(X, y, 12, 0, 7); ctx.fillStyle = tk.c; ctx.fill();
    T(tk.num, X, y - up * (stem + 56), { size: 48, c: INK, w: 800 });
    T(tk.lab, X, y - up * (stem + 106), { size: 34, c: tk.c, w: 700 });
    ctx.restore();
  });
  const X = lerp(yr(405), yr(598), E.io(seg(t, .1, D - .35)));
  ring(X, y, 26, 'rgba(246,130,31,.85)', 6, 1);
  dot(X, y, 9, ORG, 1);
  note('التواريخ الميلادية على المحور', t);
});

// ============ 10. quote / document card — the verse ============
SCENES.push((t, D) => {
  head('١٠ · الاسم', t);
  title('سيل العرم', t, 262, 90);
  ctx.save(); ctx.globalAlpha *= ent(t);
  card(PAD, 400, CW, 900, { r: 20, fill: '#fffdf7' });
  // a faint water band behind the paper, so the card is not empty white
  ctx.save(); ctx.globalAlpha *= .12;
  ctx.fillStyle = BLU; ctx.fillRect(PAD + 40, 1140, CW - 80, 120);
  ctx.restore();
  ctx.restore();
  const lines = ['﴿ فَأَعْرَضُوا فَأَرْسَلْنَا', 'عَلَيْهِمْ سَيْلَ الْعَرِمِ ﴾'];
  lines.forEach((ln, i) => {
    const kk = ent(t, .05 + i * .06); if (kk <= 0) return;
    ctx.save(); ctx.globalAlpha *= kk;
    fitT(ln, CX, 660 + i * 112, 76, 820, { c: INK, w: 700 });
    ctx.restore();
  });
  divider(PAD + 80, PAD + CW - 80, 960, '#efe8d8', 3);
  ctx.save(); ctx.globalAlpha *= ent(t, .14);
  T('سورة سبأ — الآية ١٦', CX, 1030, { size: 38, c: MUT2, w: 700 });
  T('وفي الاسم نفسه: «العرم» هو السدّ', CX, 1106, { size: 36, c: TEA, w: 700 });
  ctx.restore();
  note('الآية تسمّي السدّ، لا الفيضان وحده', t);
});

// ============ 11. comparison two-up — old against new ============
SCENES.push((t, D) => {
  head('١١ · القديم والجديد', t);
  title('١٥ م مقابل ٣٨ م', t, 262, 86);
  const panels = [
    { x: PAD, w: 450, h: 15, col: ERT2, lab: 'القديم', sub: 'سنة ٥٥٠ م' },
    { x: PAD + 470, w: 450, h: 38, col: BLU, lab: 'الجديد', sub: 'سنة ١٩٨٦' },
  ];
  const PX = 11;                                  // px per metre, both panels
  panels.forEach((p, i) => {
    const k = ent(t, i * .05);
    ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 12);
    card(p.x, 390, p.w, 900, { r: 32 });
    const base = 1180, cx = p.x + p.w / 2;
    divider(p.x + 30, p.x + p.w - 30, base, '#dfe4f0', 4);
    const H = p.h * PX, kk = E.out(seg(t, .25 + i * .1, 1.1 + i * .1));
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - 160, base);
    ctx.lineTo(cx - 64, base - H * kk);
    ctx.lineTo(cx + 64, base - H * kk);
    ctx.lineTo(cx + 160, base);
    ctx.closePath();
    ctx.fillStyle = p.col + '55'; ctx.fill();
    ctx.strokeStyle = p.col; ctx.lineWidth = 5; ctx.stroke();
    ctx.restore();
    T(p.lab, cx, 476, { size: 48, c: p.col, w: 800 });
    T(p.sub, cx, 534, { size: 34, c: '#8b93a7', w: 700 });
    T(AR(p.h) + ' م', cx, base - H - 54, { size: 110, c: p.col, w: 800 });
    ctx.restore();
  });
  note('ارتفاع السدّ، بمقياس واحد في اللوحتين', t);
});

// ============ 12. big number counter — the new dam ============
SCENES.push((t, D) => {
  head('١٢ · إعادة البناء', t);
  title('عادوا فبنوه', t, 262, 94);
  ctx.save(); ctx.globalAlpha *= ent(t);
  card(PAD, 380, CW, 820, { r: 34 });
  T(AR(1986), CX, 540, { size: 150, c: INK, w: 800 });
  T('سنة الافتتاح', CX, 634, { size: 40, c: MUT2, w: 700 });
  divider(180, 900, 706);
  ctx.restore();
  const rows = [
    { v: AR(398) + ' مليون', u: 'متر مكعب سعة الخزان', c: BLU },
    { v: AR(763) + ' م', u: 'طول السدّ الجديد', c: TEA },
  ];
  rows.forEach((r, i) => {
    const k = ent(t, .16 + i * .08); if (k <= 0) return;
    ctx.save(); ctx.globalAlpha *= k;
    rowR(r.v, 910, 800 + i * 160, 72, r.c, 800);
    rowR(r.u, 910, 864 + i * 160, 36, MUT2, 600);
    ctx.restore();
  });
  note('بتمويل الشيخ زايد بن سلطان آل نهيان', t);
});

// ============ 13. diagram / mechanism — what leaks ============
// The thinnest beat, rebuilt: the embankment in section, the alluvium it stands on, the water
// table in it, flowing seepage arrows under the toe, and a depth marker for the alluvium.
SCENES.push((t, D) => {
  head('١٣ · التسريب', t);
  title('الماء يمرّ من تحت', t, 262, 84);
  ctx.save(); ctx.globalAlpha *= ent(t);
  card(PAD, 372, CW, 1000, { r: 26, fill: '#f8fafd' });
  ctx.restore();
  ctx.save(); rr(PAD, 372, CW, 1000, 26); ctx.clip();
  const left = PAD + 40, right = PAD + CW - 40;

  // 1. the alluvium the whole dam stands on: sand and gravel, banded
  ctx.save(); ctx.globalAlpha *= ent(t);
  const ag = ctx.createLinearGradient(0, 1150, 0, 1330);
  ag.addColorStop(0, '#d9c09a'); ag.addColorStop(1, '#b99a6d');
  ctx.fillStyle = ag; ctx.fillRect(left, 1150, right - left, 180);
  for (let i = 0; i < 120; i++) {
    const px = left + ((i * 37) % 100) / 100 * (right - left);
    const py = 1160 + ((i * 53) % 100) / 100 * 158;
    dot(px, py, 4.2, i % 4 ? 'rgba(141,108,60,.5)' : 'rgba(111,106,92,.55)', .85);
  }
  divider(left, right, 1150, '#9aa3b4', 4);
  ctx.restore();

  // 2. the embankment in section, sitting on it
  ctx.save(); ctx.globalAlpha *= ent(t, .04);
  const dg = ctx.createLinearGradient(0, 430, 0, 1150);
  dg.addColorStop(0, '#d8b479'); dg.addColorStop(1, '#b98f52');
  ctx.beginPath();
  ctx.moveTo(430, 1150); ctx.lineTo(496, 430); ctx.lineTo(624, 430); ctx.lineTo(690, 1150); ctx.closePath();
  ctx.fillStyle = dg; ctx.fill();
  ctx.strokeStyle = ERT2; ctx.lineWidth = 5; ctx.stroke();
  ctx.save(); ctx.clip();
  ctx.strokeStyle = 'rgba(141,108,60,.32)'; ctx.lineWidth = 2;
  for (let y = 1130; y > 430; y -= 26) { ctx.beginPath(); ctx.moveTo(420, y); ctx.lineTo(700, y); ctx.stroke(); }
  ctx.restore();
  ctx.beginPath(); ctx.moveTo(496, 430); ctx.lineTo(624, 430);
  ctx.strokeStyle = '#6f5b3c'; ctx.lineWidth = 14; ctx.stroke();
  ctx.restore();

  // 3. the reservoir against its upstream face, held, then leaking under it
  ctx.save(); ctx.globalAlpha *= ent(t, .08);
  const wg2 = ctx.createLinearGradient(0, 620, 0, 1150);
  wg2.addColorStop(0, 'rgba(47,111,237,.44)'); wg2.addColorStop(1, 'rgba(47,111,237,.24)');
  ctx.fillStyle = wg2; ctx.fillRect(left, 620, 430 - left, 530);
  ctx.strokeStyle = 'rgba(47,111,237,.8)'; ctx.lineWidth = 4;
  ctx.beginPath();
  for (let xx = left; xx <= 430; xx += 8) ctx.lineTo(xx, 620 + Math.sin(xx / 56 + t * 2.8) * 5);
  ctx.stroke();
  ctx.restore();
  T('الخزان', 250, 700, { size: 38, c: BLU, w: 800 });

  // 4. seepage: two dashed paths under the dam, flowing, with arrowheads at the toe
  [0, 1].forEach(i => {
    const u = ent(t, .12 + i * .06);
    if (u <= 0) return;
    ctx.save(); ctx.globalAlpha *= u;
    ctx.strokeStyle = 'rgba(47,111,237,.85)'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.setLineDash([16, 14]); ctx.lineDashOffset = -t * 110 - i * 20;
    ctx.beginPath();
    ctx.moveTo(404, 1000 + i * 60);
    ctx.bezierCurveTo(480, 1170 + i * 40, 660, 1190 + i * 40, 760, 1104 + i * 20);
    ctx.stroke();
    ctx.restore();
    arrow(790, 1090 + i * 20, 850, 1050 + i * 20, 'rgba(47,111,237,.9)', 6, 16);
    // the spring that comes out at the toe
    ring(864, 1032 + i * 20, 14 + 8 * Math.sin(t * 6 + i), 'rgba(47,111,237,.55)', 4, .9);
  });
  dot(864, 1032, 9, BLU, .95);
  dot(864, 1052, 9, BLU, .95);

  // 5. the depth marker on the alluvium: 30–50 m
  ctx.save(); ctx.globalAlpha *= ent(t, .2);
  arrow(right - 30, 1154, right - 30, 1326, SND2, 5, 14);
  arrow(right - 30, 1326, right - 30, 1154, SND2, 5, 14);
  rr(right - 268, 1198, 214, 84, 16); ctx.fillStyle = 'rgba(255,255,255,.96)'; ctx.fill();
  T('٣٠–٥٠ م', right - 161, 1228, { size: 40, c: SND2, w: 800 });
  T('طمي', right - 161, 1264, { size: 34, c: ERT2, w: 700 });
  ctx.restore();
  T('رمل وحصى', 190, 1246, { size: 34, c: ERT2, w: 700 });
  note('رمل وحصى في قاع الوادي، والماء يفلت منه', t);
  ctx.restore();
});

// ============ 14. quote / document card — the listing ============
SCENES.push((t, D) => {
  head('١٤ · التراث', t);
  title('٢٠٢٣', t, 262, 100);
  ctx.save(); ctx.globalAlpha *= ent(t);
  card(PAD, 400, CW, 900, { r: 20, fill: '#fffdf7' });
  ctx.restore();
  // a drawn badge, not a copied logo
  ctx.save(); ctx.globalAlpha *= ent(t, .04);
  ring(CX, 620, 88, 'rgba(15,148,136,.9)', 6, 1);
  ring(CX, 620, 72, 'rgba(15,148,136,.45)', 3, 1);
  fitT('تراث', CX, 606, 42, 120, { c: TEA, w: 800 });
  fitT('عالمي', CX, 650, 34, 120, { c: TEA, w: 700 });
  ctx.restore();
  const lines = ['معالم مملكة سبأ القديمة', 'في محافظة مأرب'];
  lines.forEach((ln, i) => {
    const kk = ent(t, .08 + i * .06); if (kk <= 0) return;
    ctx.save(); ctx.globalAlpha *= kk;
    fitT(ln, CX, 810 + i * 82, 60, 820, { c: INK, w: 700 });
    ctx.restore();
  });
  divider(PAD + 80, PAD + CW - 80, 1000, '#efe8d8', 3);
  ctx.save(); ctx.globalAlpha *= ent(t, .18);
  T('قائمة التراث العالمي — اليونسكو', CX, 1062, { size: 36, c: MUT2, w: 700 });
  T('ومنها السدّ نفسه', CX, 1132, { size: 36, c: TEA, w: 800 });
  ctx.restore();
  note('تسجيل ٢٠٢٣، والسدّ داخل الموقع المسجَّل', t);
});
