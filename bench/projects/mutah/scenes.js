// "معركة مُؤتة" — Arabic narrated, RTL, short cut (~3 s per beat).
// Self-contained: uses only the engine primitives in src/clean.js.
const SCENES = [];
const MUT = '#4b5563';
const INK = C.ink;

// ---------- text + layout ----------
function fitT(s, x, y, size, maxW, o = {}) {
  let z = size;
  while (z > 16 && tw_(s, z, o.font || 'Baloo', o.w || 700) > maxW) z -= 2;
  return T(s, x, y, Object.assign({}, o, { size: z }));
}
// right-aligned Arabic: x is the RIGHT edge, the row grows leftwards
function rt(s, x, y, size, o = {}) {
  return T(s, x, y, Object.assign({ align: 'right' }, o, { size }));
}
// label with a white halo so it stays readable on the map plate
function haloT(s, x, y, o = {}) {
  ctx.save();
  ctx.shadowColor = 'rgba(255,255,255,.95)'; ctx.shadowBlur = 14;
  const w = T(s, x, y, o);
  ctx.restore(); return w;
}
function headerText(s, t) {
  const k = rise(t, 0, .26);
  if (k <= 0 || !s) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 22);
  chip(540, 168, s, '#fff', INK, { size: 32 });
  ctx.restore();
}
function title(s, t, y = 300, size = 62) {
  const k = rise(t, 0, .30);
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 26);
  fitT(s, 540, y, size, 940, { c: INK, font: 'Baloo', w: 800 });
  ctx.restore();
}
function source(s, t, a = .85) {
  const k = rise(t, .2, .6);
  if (k <= 0 || !s) return;
  ctx.save(); ctx.globalAlpha *= k * a;
  fitT(s, 540, 1190, 26, 900, { c: '#9aa3b6', w: 600 });
  ctx.restore();
}
function footnote(s, t, y = 1246) {
  const k = rise(t, .25, .65);
  if (k <= 0 || !s) return;
  ctx.save(); ctx.globalAlpha *= k;
  fitT(s, 540, y, 27, 880, { c: '#8d96a9', w: 600 });
  ctx.restore();
}

// ---------- shared marks ----------
function arrow(x0, y0, x1, y1, col = '#c2c9d8', lw = 7, head = 16, dash = null) {
  ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash(dash);
  const g = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - Math.cos(g) * head * .7, y1 - Math.sin(g) * head * .7); ctx.stroke();
  ctx.setLineDash([]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - Math.cos(g - .42) * head, y1 - Math.sin(g - .42) * head);
  ctx.lineTo(x1 - Math.cos(g + .42) * head, y1 - Math.sin(g + .42) * head);
  ctx.closePath(); ctx.fill();
  ctx.restore();
}
// a single fighter drawn small: helmet + shoulders
function person(x, y, s, col, alpha = 1) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(0, -18, 13, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.moveTo(-22, 26); ctx.quadraticCurveTo(0, -6, 22, 26); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// a marker pin standing on a point, with a faint target ring under it
function pin(x, y, col = C.red, k = 1) {
  if (k <= 0) return;
  ctx.save(); ctx.translate(x, y); ctx.scale(k, k);
  ctx.strokeStyle = 'rgba(239,76,74,.35)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(0, 0, 26, 0, 7); ctx.stroke();
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -40); ctx.lineWidth = 4; ctx.strokeStyle = col; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, -54, 20, 0, 7); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.beginPath(); ctx.arc(0, -54, 8, 0, 7); ctx.fill();
  ctx.restore();
}
// a banner on a pole
function banner(x, y, s, col, alpha = 1) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = '#6b7280'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 90); ctx.lineTo(0, -70); ctx.stroke();
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(2, -70); ctx.quadraticCurveTo(40, -58, 74, -66);
  ctx.quadraticCurveTo(60, -30, 74, 4); ctx.quadraticCurveTo(40, -6, 2, 6); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// one blade: a slim tapered shape with a hilt
function blade(x, y, s, rot, col, alpha = 1) {
  if (alpha <= 0) return;
  ctx.save(); ctx.globalAlpha *= alpha; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.moveTo(0, -70); ctx.lineTo(7, -60); ctx.lineTo(7, 20); ctx.lineTo(0, 30); ctx.lineTo(-7, 20); ctx.lineTo(-7, -60); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a7256'; ctx.fillRect(-16, 30, 32, 7); ctx.fillRect(-4, 37, 8, 22);
  ctx.restore();
}
// a block of men, one dot per man; `prog` fills the block in
function dotBlock(x0, y0, cols, rows, pitch, col, prog = 1, r = 2) {
  const n = Math.round(cols * rows * prog);
  ctx.save(); ctx.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const c = i % cols, row = Math.floor(i / cols);
    ctx.beginPath(); ctx.arc(x0 + c * pitch, y0 + row * pitch, r, 0, 7); ctx.fill();
  }
  ctx.restore();
}
function axisBar(xr, y, w, h, frac, col, label, t, d) {
  const k = rise(t, d, d + .5);
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k;
  rr(xr - w, y, w, h, h / 2); ctx.fillStyle = '#eceef6'; ctx.fill();
  rr(xr - w, y, Math.max(h, w * frac * k), h, h / 2); ctx.fillStyle = col; ctx.fill();
  rt(label, xr, y - 30, 30, { c: INK, w: 700 });
  ctx.restore();
}

// ---------- geography: equirectangular window over the Karak / Dead Sea area ----------
// One degree of latitude and one of longitude cover the same number of pixels at 31.8°N,
// so the Dead Sea keeps its true long, narrow shape and every place sits at its real
// bearing from the others.
const MAP = { x0: 112, y0: 444, w: 856, h: 612, lon0: 34.92, lon1: 36.98, lat0: 30.94, lat1: 32.68 };
const gx = lon => MAP.x0 + (lon - MAP.lon0) / (MAP.lon1 - MAP.lon0) * MAP.w;
const gy = lat => MAP.y0 + (MAP.lat1 - lat) / (MAP.lat1 - MAP.lat0) * MAP.h;
// shoreline of the Dead Sea: north tip, down the east bank, back up the west
const DEAD_SEA = [
  [35.55, 31.78], [35.53, 31.70], [35.47, 31.60], [35.44, 31.48], [35.42, 31.38],
  [35.40, 31.26], [35.42, 31.13], [35.47, 31.04], [35.52, 31.10], [35.55, 31.21],
  [35.57, 31.33], [35.56, 31.46], [35.58, 31.58], [35.57, 31.70],
];
// the road the army would have taken, in plate pixels: in from the south-east corner
// (Medina lies off this window) and ending at Mu'tah
const ROAD = [[962, 1060], [880, 1046], [790, 1030], [690, 1021], [600, 1014], [520, 1009], [470, 1007]];
const PLACES = [
  ['القدس', 35.235, 31.78, 'w', .9], ['مادبا', 35.79, 31.716, 'e', .95],
  ['عمّان', 35.93, 31.95, 'e', 1], ['الكرك', 35.70, 31.185, 'w', 1],
  ['بصرى', 36.48, 32.52, 'e', .85],
];
function mapPlate(a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  card(90, 420, 900, 660, { r: 40, fill: '#fbfdff' });
  ctx.save(); rr(91, 421, 898, 658, 40); ctx.clip();
  ctx.fillStyle = '#f4f7ef'; ctx.fillRect(91, 421, 898, 658);
  ctx.beginPath();
  DEAD_SEA.forEach(([lo, la], i) => { const x = gx(lo), y = gy(la); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
  ctx.closePath(); ctx.fillStyle = '#cfe3f5'; ctx.fill();
  ctx.strokeStyle = '#9dc0e0'; ctx.lineWidth = 3; ctx.stroke();
  // the Jordan, running north out of the lake
  ctx.strokeStyle = '#a9cbe8'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(gx(35.56), gy(31.79)); ctx.lineTo(gx(35.58), gy(32.42)); ctx.stroke();
  ctx.restore();
  ctx.restore();
}
function roadAt(u) {
  if (u <= 0) return ROAD[0];
  const n = ROAD.length - 1, f = clamp(u) * n, i = Math.min(n - 1, Math.floor(f)), k = f - i;
  return [lerp(ROAD[i][0], ROAD[i + 1][0], k), lerp(ROAD[i][1], ROAD[i + 1][1], k)];
}
function road(prog = 1, col = '#c3cfdf', lw = 7, dash = null) {
  if (prog <= 0) return;
  const n = ROAD.length - 1, end = clamp(prog) * n;
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath(); ctx.moveTo(ROAD[0][0], ROAD[0][1]);
  for (let i = 1; i <= n; i++) {
    if (i <= end) ctx.lineTo(ROAD[i][0], ROAD[i][1]);
    else { const k = end - (i - 1); ctx.lineTo(lerp(ROAD[i - 1][0], ROAD[i][0], k), lerp(ROAD[i - 1][1], ROAD[i][1], k)); break; }
  }
  ctx.stroke(); ctx.setLineDash([]); ctx.restore();
}
// the fixed cast of the plate, so the geography beats read as one continuous map
function mapPlaces(a = 1, size = 25) {
  if (a <= 0) return;
  PLACES.forEach(([s, lo, la, side, w]) => {
    const x = gx(lo), y = gy(la);
    ctx.save(); ctx.globalAlpha *= a * w;
    ctx.beginPath(); ctx.arc(x, y, 7, 0, 7); ctx.fillStyle = '#3d4a63'; ctx.fill();
    haloT(s, x + (side === 'e' ? 16 : -16), y + 2, { size: size, c: '#5b6577', align: side === 'e' ? 'left' : 'right', w: 700 });
    ctx.restore();
  });
}

// ---------- 1. the army leaves Medina ----------
SCENES.push((t, D) => {
  headerText('الجيش', t);
  title('خرج الجيش من المدينة', t, 300, 62);
  mapPlate(rise(t, 0, .35));
  ctx.save(); rr(91, 421, 898, 658, 42); ctx.clip();
  mapPlaces(rise(t, .05, .45));
  road(E.out(seg(t, .15, 1.4)), '#c3cfdf', 7, [16, 12]);
  const prog = E.out(seg(t, .25, 1.7));
  for (let i = 0; i < 22; i++) {
    const u = prog - i * .028; if (u <= 0) continue;
    const [px, py] = roadAt(u);
    person(px, py + (i % 2 ? -12 : 12), .46, i < 2 ? C.org : '#7f8fa8', Math.min(1, .35 + prog) * (i < 2 ? 1 : .8));
  }
  pin(gx(35.75), gy(31.075), C.red, pop(t, .5, 1.0) * .9);
  haloT('مؤتة', gx(35.75) + 26, gy(31.075) - 34, { size: 27, c: '#3d4a63', align: 'left', w: 800 });
  arrow(905, 1012, 952, 1050, '#9aa8bd', 5, 14, [10, 8]);
  haloT('المدينة المنورة', 890, 988, { size: 24, c: '#6b7789', align: 'right', w: 700 });
  ctx.restore();
  source('ابن إسحاق · الواقدي', t);
});

// ---------- 2. the road to Balqa ----------
SCENES.push((t, D) => {
  headerText('البلقاء', t);
  title('نحو البلقاء', t, 300, 62);
  mapPlate(1);
  ctx.save(); rr(91, 421, 898, 658, 42); ctx.clip();
  mapPlaces(1);
  road(1, '#dde3ee', 9);
  const k = E.out(seg(t, .05, .9));
  road(k, C.org, 7, [18, 12]);
  const bx = gx(35.80), by = gy(32.02);
  if (k > .5) {
    ctx.save(); ctx.globalAlpha *= seg(k, .5, .9);
    ctx.beginPath(); ctx.arc(bx, by, 74 + 6 * Math.sin(t * 3.4), 0, 7);
    ctx.fillStyle = 'rgba(246,130,31,.10)'; ctx.fill();
    ctx.strokeStyle = 'rgba(246,130,31,.55)'; ctx.lineWidth = 4; ctx.stroke();
    haloT('البلقاء', bx, by + 2, { size: 30, c: C.orgD, w: 800 });
    ctx.restore();
  }
  ctx.restore();
  footnote('أرض البلقاء شرق الأردن', t, 1190);
});

// ---------- 3. Mu'tah, and the cursor clicks it ----------
SCENES.push((t, D) => {
  headerText('مؤتة', t);
  title('حتى مؤتة', t, 300, 62);
  mapPlate(1);
  ctx.save(); rr(91, 421, 898, 658, 42); ctx.clip();
  mapPlaces(1);
  road(1, '#dde3ee', 8, [14, 10]);
  const mx = gx(35.75), my = gy(31.075);
  const cp = E.io(seg(t, .1, 1.15));
  pin(mx, my, C.red, pop(t, .55, 1.05));
  haloT('مؤتة', mx + 20, my + 34, { size: 30, c: C.red, align: 'left', w: 800 });
  if (cp > .8) {
    ctx.save(); ctx.globalAlpha *= seg(cp, .8, 1);
    ctx.beginPath(); ctx.arc(mx, my, 30 + 10 * Math.sin(t * 5), 0, 7);
    ctx.strokeStyle = 'rgba(239,76,74,.45)'; ctx.lineWidth = 4; ctx.stroke();
    ctx.restore();
  }
  cursor(lerp(700, mx + 44, cp), lerp(560, my - 56, cp), { down: t > 1.15, alpha: seg(t, .1, .3) });
  ctx.restore();
  source('ابن إسحاق · الواقدي', t);
});

// ---------- 4. three thousand ----------
SCENES.push((t, D) => {
  headerText('الجيش', t);
  title('ثلاثة آلاف مقاتل', t, 300, 64);
  const p = E.out(seg(t, .1, 1.1));
  card(150, 470, 780, 600, { r: 34, fill: '#ffffff', alpha: rise(t, 0, .3) });
  dotBlock(210, 512, 60, 50, 10.2, C.org, p, 4.4);
  const k = rise(t, .9, 1.3);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    const w = tw_('٣٠٠٠ مقاتل', 34) + 60;
    rr(540 - w / 2, 1042, w, 64, 32); ctx.fillStyle = '#fff4e8'; ctx.fill();
    T('٣٠٠٠ مقاتل', 540, 1076, { size: 34, c: C.orgD, w: 800 });
    ctx.restore();
  }
  footnote('نقطة واحدة لكل رجل', t, 1160);
});

// ---------- 5. the Roman army, on the same dot scale ----------
SCENES.push((t, D) => {
  headerText('الميزان', t);
  title('أمامهم جيش الروم', t, 300, 62);
  const p = E.out(seg(t, .1, 1.2));
  card(150, 460, 780, 800, { r: 34, fill: '#ffffff', alpha: rise(t, 0, .3) });
  // same dot scale for both armies: reading the two blocks is the whole comparison
  dotBlock(190, 512, 100, 30, 5.0, C.org, p, 1.8);
  dotBlock(190, 700, 100, 100, 5.0, '#8d94a8', p, 1.8);
  const k = rise(t, .7, 1.1);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    rt('٣٠٠٠', 900, 620, 34, { c: C.orgD, w: 800 });
    rt('١٠٠٠٠', 900, 1000, 34, { c: '#5b6577', w: 800 });
    ctx.restore();
  }
  footnote('الروم: تقدير المحدثين، على المقياس نفسه', t, 1310);
});

// ---------- 6. it began with a messenger killed ----------
SCENES.push((t, D) => {
  headerText('السبب', t);
  title('بدأت بمبعوثٍ قُتل', t, 300, 64);
  card(150, 470, 780, 560, { r: 34, fill: '#ffffff', alpha: rise(t, 0, .3) });
  person(540, 690, 2.6, '#9aa3b6', pop(t, .1, .6));
  const mk = rise(t, .5, .9);
  if (mk > 0) {
    ctx.save(); ctx.globalAlpha *= mk;
    rr(400, 800, 280, 150, 12); ctx.fillStyle = '#eef2fb'; ctx.fill();
    ctx.strokeStyle = '#cfd6e6'; ctx.lineWidth = 3; rr(400, 800, 280, 150, 12); ctx.stroke();
    ctx.strokeStyle = C.red; ctx.lineWidth = 9; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(440, 830); ctx.lineTo(640, 920); ctx.moveTo(640, 830); ctx.lineTo(440, 920); ctx.stroke();
    ctx.restore();
  }
  footnote('مبعوث النبي صلى الله عليه وسلم إلى بصرى', t, 1010);
  source('ابن هشام، السيرة النبوية', t);
});

// ---------- 7. three commanders in order ----------
SCENES.push((t, D) => {
  headerText('القادة', t);
  title('قادهم ثلاثة بالترتيب', t, 300, 62);
  card(130, 470, 820, 520, { r: 34, fill: '#ffffff', alpha: rise(t, 0, .3) });
  const names = ['زيد بن حارثة', 'جعفر بن أبي طالب', 'عبد الله بن رواحة'];
  names.forEach((n, i) => {
    const k = pop(t, .12 + i * .18, .6 + i * .18);
    if (k <= 0) return;
    const y = 570 + i * 128;
    ctx.save(); ctx.globalAlpha *= Math.min(1, k); ctx.translate(0, (1 - k) * 14);
    rr(180, y - 48, 720, 96, 24); ctx.fillStyle = i === 0 ? '#fff4e8' : '#f5f7fc'; ctx.fill();
    ctx.beginPath(); ctx.arc(840, y, 22, 0, 7); ctx.fillStyle = i === 0 ? C.org : '#c3cadb'; ctx.fill();
    T(String(i + 1), 840, y + 2, { size: 28, c: '#fff', w: 800 });
    rt(n, 800, y + 2, 38, { c: INK, w: 700 });
    ctx.restore();
  });
  source('صحيح البخاري ٤٢٦١', t);
});

// ---------- 8. Zayd falls ----------
SCENES.push((t, D) => {
  headerText('الراية', t);
  title('زيد بن حارثة أولًا', t, 300, 62);
  card(150, 470, 780, 560, { r: 34, fill: '#ffffff', alpha: rise(t, 0, .3) });
  banner(360, 700, 1.5, C.org, pop(t, .1, .5));
  person(680, 760, 2.2, '#9aa3b6', pop(t, .2, .6));
  const fk = seg(t, .55, .95);
  if (fk > 0) {
    ctx.save(); ctx.globalAlpha *= fk;
    ctx.translate(700, 880); ctx.rotate(-.5 * fk);
    person(0, 0, 2.2, '#c9cfdc', 1);
    ctx.restore();
  }
  footnote('حمل الراية ثم قُتل', t, 1060);
  source('ابن إسحاق', t);
});

// ---------- 9. then Jafar, then Ibn Rawaha ----------
SCENES.push((t, D) => {
  headerText('الراية', t);
  title('ثم جعفر، ثم ابن رواحة', t, 300, 60);
  card(150, 470, 780, 560, { r: 34, fill: '#ffffff', alpha: rise(t, 0, .3) });
  [['جعفر بن أبي طالب', .1, '#d98c2b'], ['عبد الله بن رواحة', .55, '#e0a04f']].forEach(([n, d, col], i) => {
    const k = pop(t, d, d + .45);
    if (k <= 0) return;
    const y = 600 + i * 180;
    ctx.save(); ctx.globalAlpha *= Math.min(1, k);
    banner(320, y, 1.1, col, 1);
    person(700, y + 30, 2.0, '#9aa3b6', 1);
    rt(n, 800, y - 50, 36, { c: INK, w: 700 });
    ctx.restore();
    const xk = seg(t, d + .5, d + .85);
    if (xk > 0) {
      ctx.save(); ctx.globalAlpha *= xk;
      ctx.strokeStyle = C.red; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(650, y + 10); ctx.lineTo(770, y + 74); ctx.moveTo(770, y + 10); ctx.lineTo(650, y + 74); ctx.stroke();
      ctx.restore();
    }
  });
  source('ابن إسحاق', t);
});

// ---------- 10. Khalid takes the banner ----------
SCENES.push((t, D) => {
  headerText('الراية', t);
  title('ثم أخذ الراية خالد', t, 300, 62);
  card(150, 470, 780, 560, { r: 34, fill: '#ffffff', alpha: rise(t, 0, .3) });
  const k = E.out(seg(t, .1, 1.0));
  banner(lerp(760, 470, k), 700, 1.6, C.org, pop(t, .05, .45));
  person(lerp(820, 640, k), 840, 2.1, '#7f8fa8', pop(t, .05, .45));
  const cp = E.io(seg(t, .35, 1.2));
  cursor(lerp(300, 470, cp), lerp(560, 640, cp), { down: t > 1.2, alpha: seg(t, .3, .55) });
  footnote('خالد بن الوليد', t, 1060);
  source('صحيح البخاري ٤٢٦٢', t);
});

// ---------- 11. nine blades broke ----------
SCENES.push((t, D) => {
  headerText('تسعة سيوف', t);
  title('تكسّرت في يده تسعة', t, 300, 62);
  card(150, 470, 780, 560, { r: 34, fill: '#ffffff', alpha: rise(t, 0, .3) });
  for (let i = 0; i < 10; i++) {
    const col = i % 5, row = Math.floor(i / 5);
    const x = 250 + col * 150, y = 640 + row * 200;
    const d = .1 + i * .07, k = pop(t, d, d + .4);
    if (k <= 0) continue;
    const brk = i < 9 ? seg(t, d + .35, d + .7) : 0;
    ctx.save(); ctx.globalAlpha *= Math.min(1, k);
    if (brk > 0) {
      // the blade snaps in two and the halves fall away
      ctx.save(); ctx.translate(x, y); ctx.rotate(-brk * .55); ctx.translate(0, brk * 26);
      blade(0, 0, .95, 0, '#9aa3b6', 1); ctx.restore();
      ctx.save(); ctx.translate(x, y + brk * 34); ctx.rotate(brk * .8);
      blade(0, 0, .95, 0, '#b6bccb', 1 - brk); ctx.restore();
    } else {
      blade(x, y, .95, 0, i === 9 ? C.green : '#8d94a8', 1);
    }
    ctx.restore();
  }
  const k = rise(t, 1.0, 1.4);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    T('وبقي سيف واحد', 540, 1070, { size: 34, c: C.green, w: 800 });
    ctx.restore();
  }
  source('صحيح البخاري ٤٢٦٢', t);
});

// ---------- 12. the withdrawal, in order ----------
SCENES.push((t, D) => {
  headerText('الانسحاب', t);
  title('ثم انسحب بالجيش', t, 300, 62);
  mapPlate(1);
  ctx.save(); rr(91, 421, 898, 658, 42); ctx.clip();
  mapPlaces(1);
  road(1, '#dde3ee', 9);
  const mx = gx(35.75), my = gy(31.075);
  const k = E.out(seg(t, .1, 1.2));
  // the way back: the same road, walked in reverse, arrowhead leading
  const [ax, ay] = roadAt(1 - k * .96);
  arrow(mx, my, ax, ay, C.blue, 9, 26, [18, 12]);
  // the rearguard, still in ranks as it goes
  for (let i = 0; i < 12; i++) {
    const u = 1 - k + i * .03; if (u < 0 || u > 1) continue;
    const [px, py] = roadAt(u);
    person(px, py + (i % 2 ? -14 : 14), .5, '#5b6577', .35 + .5 * (1 - i / 12));
  }
  pin(mx, my, C.red, .9);
  ctx.restore();
  footnote('خالد يعيد الجيش منظمًا', t, 1190);
  source('الطبري', t);
});

// ---------- 13. the numbers ----------
SCENES.push((t, D) => {
  headerText('الأرقام', t);
  title('مئة ألف، أو عشرة آلاف؟', t, 300, 60);
  const p = E.out(seg(t, .1, 1.1));
  card(150, 470, 780, 620, { r: 34, fill: '#ffffff', alpha: rise(t, 0, .3) });
  // 1 dot = 100 men, both blocks on that one scale
  dotBlock(232, 540, 50, 20, 11, '#c7ccd8', p, 4.6);
  dotBlock(232, 840, 20, 5, 11, C.red, p, 4.6);
  const k = rise(t, .8, 1.2);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    rt('١٠٠٠٠٠ · الواقدي', 900, 700, 30, { c: '#6b7688', w: 700 });
    rt('١٠٠٠٠ · المحدثون', 900, 950, 30, { c: C.red, w: 800 });
    ctx.restore();
  }
  footnote('نقطة واحدة لكل مئة رجل', t, 1110);
  source('الواقدي (رواية متأخرة) · تقديرات المحدثين', t, 1);
});

// ---------- 14. the verdict ----------
SCENES.push((t, D) => {
  headerText('النتيجة', t);
  title('والنتيجة محل خلاف', t, 300, 62);
  card(150, 470, 780, 560, { r: 34, fill: '#ffffff', alpha: rise(t, 0, .3) });
  axisBar(880, 600, 700, 54, .72, '#8d94a8', 'المسلمون انسحبوا منظمين', t, .15);
  axisBar(880, 800, 700, 54, .55, C.org, 'الروم لم يتبعوهم', t, .45);
  const k = rise(t, .9, 1.3);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    T('لا حسم لأحد الطرفين', 540, 960, { size: 34, c: INK, w: 800 });
    ctx.restore();
  }
  source('ابن إسحاق · الطبري', t);
});
