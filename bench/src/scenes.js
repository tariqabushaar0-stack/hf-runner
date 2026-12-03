// «الثقبُ الذي أصلحناه» — ozone layer / Montreal Protocol, 25 beats.
// Script, fact table and sources: projects/ozone/SCRIPT.md.
// Rules kept: nothing drawn below y=1500; every text >= 26 px; every number is on a
// fetched page (SCRIPT.md); no two consecutive beats use the same component.
const SCENES = [];
const U = LIB.ui, M = LIB.motion;

const PAD = 80, CW = 920, CX = 540, NOTE_Y = 1428;
const AR = v => String(v).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);
const PRE = .18;
const ent = (t, d = 0) => .90 + .10 * E.out(clamp((t + PRE - d) / .18));

function fitT(s, x, y, size, maxW, o = {}) {
  let z = size;
  while (z > 26 && tw_(s, z, o.font || 'Baloo', o.w || 800) > maxW) z -= 2;
  return T(s, x, y, Object.assign({}, o, { size: z }));
}
function head(s, t) {
  const k = ent(t); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k;
  chip(CX, 150, s, '#fff', C.ink, { size: 32 });
  ctx.restore();
}
function title(s, t, y = 264, size = 80, o = {}) {
  const k = ent(t); if (k <= 0) return 0;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 10);
  const w = fitT(s, CX, y, size, 940, Object.assign({ c: C.ink, font: 'Kufi', w: 800 }, o));
  ctx.restore(); return w;
}
function note(s, t, y = NOTE_Y, size = 34, c = C.mut) {
  const k = ent(t, .06); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k;
  fitT(s, CX, y, size, 940, { c, font: 'Baloo', w: 700 });
  ctx.restore();
}
// the standard content card: y 340 → 1320, clear of the headline and the caption pill
function plate(y = 340, h = 980, fill = '#fff') {
  card(PAD, y, CW, h, { r: 34, fill });
  return [PAD, y, CW, h];
}
// a coin: cylinder with a top face, so the "two pennies = 3 mm" idea is a picture
function coinShape(cx, cy, rx, th, top, side) {
  const ry = rx * .30;
  ctx.save();
  ctx.fillStyle = side;
  ctx.fillRect(cx - rx, cy, rx * 2, th);
  ctx.beginPath(); ctx.ellipse(cx, cy + th, rx, ry, 0, 0, Math.PI); ctx.fill();
  ctx.beginPath(); ctx.ellipse(cx, cy, rx, ry, 0, 0, 7); ctx.fillStyle = top; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.ellipse(cx, cy, rx * .72, ry * .72, 0, 0, 7); ctx.stroke();
  ctx.restore();
}
function bracket(x, y0, y1, col = C.org, lw = 5) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, y1); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x - 22, y0); ctx.lineTo(x + 22, y0); ctx.moveTo(x - 22, y1); ctx.lineTo(x + 22, y1); ctx.stroke();
  ctx.restore();
}

// ============ 1. hook — three millimetres ============
SCENES.push((t) => {
  head('٠١ · الدرع', t);
  title('ثلاثةُ ملّيمترات', t, 264, 82);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968);
  // two pennies, the image NASA itself uses for 300 DU
  const c1 = pop(t, .10, .60), c2 = pop(t, .26, .76);
  ctx.save(); ctx.globalAlpha *= Math.min(1, c1);
  coinShape(470, 760, 190, 34, '#e8a45c', '#b9713a');
  ctx.restore();
  ctx.save(); ctx.globalAlpha *= Math.min(1, c2);
  coinShape(470, 720, 190, 34, '#f2b871', '#c98048');
  ctx.restore();
  const bk = rise(t, .55, 1.05);
  if (bk > 0) {
    ctx.save(); ctx.globalAlpha *= bk;
    bracket(742, 720, 788, C.org, 6);
    T('٣ ملم', 806, 754, { size: 46, c: C.orgD, font: 'Kufi', w: 800, align: 'left' });
    ctx.restore();
  }
  ctx.save(); ctx.globalAlpha *= ent(t, .60);
  T('٣ ملم', CX, 1060, { size: 168, c: C.org, font: 'Kufi', w: 800 });
  fitT('سُمكُ الأوزونِ لو ضُغطَ في طبقةٍ واحدة', CX, 1190, 42, 860, { c: C.ink, font: 'Baloo', w: 700 });
  ctx.restore();
  const ck = rise(t, 1.0, 1.4);
  if (ck > 0) U.badge(CX, 1278, '٣٠٠ دوبسون', '#fff', C.blue, ck, 34, 'Kufi');
  ctx.restore();
  note('ناسا: ٣٠٠ دوبسون = طبقةٌ سمكها ٣ ملم، قدرُ قطعتَي نقد', t);
});

// ============ 2. the hole is 100 DU ============
SCENES.push((t) => {
  head('٠٢ · المقياس', t);
  title('وفي الثقبِ مئة', t, 264, 82);
  U.statCards([PAD, 380, CW, 700], [
    { to: 300, fmt: v => AR(Math.round(v)), label: 'دوبسون', sub: 'سُمكُ الدرع', icon: 'globe', col: C.blue },
    { to: 100, fmt: v => AR(Math.round(v)), label: 'دوبسون', sub: 'داخلَ الثقب', icon: 'grid', col: C.red },
  ], t, { lang: 'ar', cols: 2, t0: .06, step: .18, valueSize: 118 });
  const k = rise(t, .8, 1.2);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    fitT('مئةُ دوبسون = ملّيمترٌ واحد', CX, 1180, 56, 860, { c: C.ink, font: 'Kufi', w: 800 });
    U.badge(CX, 1268, 'سُمكُ قطعةِ نقدٍ صغيرة', '#eff5ff', C.blue, k, 32, 'Kufi');
    ctx.restore();
  }
  note('ناسا: ٣٠٠ دوبسون فوقنا، و١٠٠ داخل الثقب — ملّيمترٌ واحد', t);
});

// ============ 3. ninety percent sits above 10 km ============
SCENES.push((t) => {
  head('٠٣ · المكان', t);
  title('تسعون بالمئةِ فوقنا', t, 264, 78);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968);
  const gx = 700, gw = 150, yTop = 420, yBot = 1230, H = yBot - yTop;
  const km = v => yBot - (v / 50) * H;
  // troposphere 0-10 km, stratosphere 10-50 km
  const st = rise(t, .10, .60);
  ctx.save(); ctx.globalAlpha *= st;
  ctx.fillStyle = '#eef1f8'; ctx.fillRect(gx, km(10), gw, yBot - km(10));
  ctx.fillStyle = 'rgba(246,130,31,.16)'; ctx.fillRect(gx, yTop, gw, km(10) - yTop);
  ctx.restore();
  // the 90 % band, drawn as the ozone sits
  ctx.save(); ctx.globalAlpha *= .95;
  for (let i = 0; i < 26; i++) {
    const yy = yTop + 26 + i * ((km(10) - yTop - 40) / 25);
    const a = .45 + .35 * Math.sin(i * 1.7);
    ctx.fillStyle = `rgba(246,130,31,${a.toFixed(2)})`;
    ctx.fillRect(gx + 8, yy, gw - 16, 9);
  }
  ctx.restore();
  // axis ticks
  ctx.save(); ctx.strokeStyle = '#c9d0e0'; ctx.lineWidth = 3;
  [0, 10, 30, 50].forEach(v => {
    ctx.beginPath(); ctx.moveTo(gx - 16, km(v)); ctx.lineTo(gx, km(v)); ctx.stroke();
    T(AR(v), gx - 30, km(v), { size: 30, c: C.mut, font: 'Inter', w: 700, align: 'right' });
  });
  T('كم', gx - 30, yTop - 34, { size: 30, c: C.mut, font: 'Baloo', w: 700, align: 'right' });
  ctx.restore();
  // labels
  const lk = rise(t, .5, .9);
  if (lk > 0) {
    ctx.save(); ctx.globalAlpha *= lk;
    fitT('الستراتوسفير', gx + gw / 2, yTop - 4, 34, gw + 90, { c: C.orgD, font: 'Baloo', w: 800 });
    fitT('التروبوسفير', gx + gw / 2, km(5), 30, gw + 40, { c: '#6b7280', font: 'Baloo', w: 700 });
    ctx.restore();
  }
  const nk = pop(t, .55, 1.05);
  if (nk > 0) {
    ctx.save(); ctx.globalAlpha *= Math.min(1, nk);
    T('٩٠٪', 330, 700, { size: 190, c: C.org, font: 'Kufi', w: 800 });
    fitT('من الأوزونِ هنا', 330, 830, 46, 420, { c: C.ink, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  ctx.restore();
  note('ناسا: تسعون بالمئة من الأوزون بين ١٠ و٥٠ كيلومترًا', t);
});

// ============ 4. without it the sun sterilises the surface ============
SCENES.push((t) => {
  head('٠٤ · الدور', t);
  title('بلا أوزون، لا سطح', t, 264, 78);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968);
  // sun
  ctx.save();
  const sk = pop(t, .06, .5); ctx.globalAlpha *= Math.min(1, sk);
  ctx.beginPath(); ctx.arc(830, 470, 74, 0, 7); ctx.fillStyle = C.yellow; ctx.fill();
  ctx.strokeStyle = 'rgba(255,197,49,.9)'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.beginPath();
    ctx.moveTo(830 + Math.cos(a) * 92, 470 + Math.sin(a) * 92);
    ctx.lineTo(830 + Math.cos(a) * 118, 470 + Math.sin(a) * 118);
    ctx.stroke();
  }
  ctx.restore();
  // the missing shield: dashed, crossed out
  const dk = rise(t, .35, .75);
  if (dk > 0) {
    ctx.save(); ctx.globalAlpha *= dk;
    ctx.setLineDash([18, 14]); ctx.strokeStyle = '#b9c2d6'; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(140, 760); ctx.quadraticCurveTo(CX, 700, 940, 760); ctx.stroke();
    ctx.setLineDash([]);
    T('الأوزون', CX, 700, { size: 34, c: '#9aa3b6', font: 'Kufi', w: 700 });
    icX(CX, 760, 1.1, C.red);
    ctx.restore();
  }
  // rays to the ground
  const rk = seg(t, .55, 1.4);
  for (let i = 0; i < 3; i++) {
    if (rk > i * .12) M.dashedArrow(760 - i * 190, 570, 700 - i * 190, 1180, t, { t0: .55 + i * .12, prog: 1, col: C.yellow, lw: 8, t0: .55 });
  }
  // ground
  ctx.save();
  ctx.fillStyle = '#e7ebf5'; ctx.fillRect(PAD + 20, 1180, CW - 40, 100);
  ctx.strokeStyle = '#c9d0e0'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(PAD + 20, 1180); ctx.lineTo(PAD + CW - 20, 1180); ctx.stroke();
  fitT('سطحُ الأرض', CX, 1240, 36, 700, { c: '#6b7280', font: 'Kufi', w: 700 });
  ctx.restore();
  const tk = rise(t, 1.0, 1.4);
  if (tk > 0) {
    ctx.save(); ctx.globalAlpha *= tk;
    U.badge(CX, 1060, 'أشعةٌ تُعقّمُ كلَّ شيء', '#fff', C.red, tk, 34, 'Kufi');
    ctx.restore();
  }
  ctx.restore();
  note('ناسا: لولا الأوزون لعقّمت أشعةُ الشمس سطحَ الأرض', t);
});

// ============ 5. it blocks the short, lethal part ============
SCENES.push((t) => {
  head('٠٥ · الحجب', t);
  title('يحجبُ القصيرَ القاتل', t, 264, 78);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968);
  const rows = [
    { lab: 'UV-C', frac: 1, txt: 'كلُّها', col: C.red },
    { lab: 'UV-B', frac: .85, txt: 'معظمُها', col: C.org },
  ];
  rows.forEach((r, i) => {
    const y = 500 + i * 300;
    const rk = rise(t, .12 + i * .2, .55 + i * .2);
    if (rk <= 0) return;
    ctx.save(); ctx.globalAlpha *= rk;
    // incoming bar
    rr(PAD + 60, y, CW - 120, 96, 48); ctx.fillStyle = '#fdeceb'; ctx.fill();
    // blocked part
    const w = (CW - 120) * r.frac;
    rr(PAD + 60, y, w, 96, 48); ctx.fillStyle = r.col; ctx.fill();
    ctx.save(); ctx.beginPath(); ctx.roundRect(PAD + 60, y, w, 96, 48); ctx.clip();
    ctx.globalAlpha *= .35; ctx.strokeStyle = '#fff'; ctx.lineWidth = 5;
    for (let x = -100; x < CW; x += 34) { ctx.beginPath(); ctx.moveTo(PAD + 60 + x, y + 96); ctx.lineTo(PAD + 60 + x + 96, y); ctx.stroke(); }
    ctx.restore();
    T(r.lab, CW - PAD + 10, y + 48, { size: 40, c: C.ink, font: 'Inter', w: 700, align: 'right' });
    fitT('محجوب: ' + r.txt, CX - 40, y + 48, 38, 560, { c: '#fff', font: 'Kufi', w: 800 });
    ctx.restore();
  });
  const tk = rise(t, .8, 1.2);
  if (tk > 0) {
    ctx.save(); ctx.globalAlpha *= tk;
    U.badge(CX, 1150, 'وما يمرّ يحرقُ الجلدَ والعين', '#fff4e8', C.orgD, tk, 34, 'Kufi');
    ctx.restore();
  }
  ctx.restore();
  note('ناسا ووكالة البيئة: يحجب كلَّ الحادّ ومعظمَ المتوسط', t);
});

// ============ 6. one chlorine atom, a hundred thousand molecules ============
SCENES.push((t) => {
  head('٠٦ · التكاثر', t);
  title('كلورٌ واحد، مئةُ ألف', t, 264, 78);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968);
  // the chlorine atom
  const ak = pop(t, .06, .46);
  ctx.save(); ctx.globalAlpha *= Math.min(1, ak);
  ctx.beginPath(); ctx.arc(190, 470, 56, 0, 7); ctx.fillStyle = C.red; ctx.fill();
  T('Cl', 190, 472, { size: 44, c: '#fff', font: 'Inter', w: 800 });
  fitT('ذرةُ كلور', 190, 560, 32, 260, { c: C.mut, font: 'Baloo', w: 700 });
  ctx.restore();
  // the ozone grid being eaten, dot by dot
  const cols = 14, rows = 11, pitch = 52, gx = 330, gy = 420;
  for (let i = 0; i < cols * rows; i++) {
    const a = .30 + i * .0026;
    const kk = 1 - E.out(seg(t, a, a + .28));
    if (kk <= 0.02) continue;
    const cx2 = gx + (i % cols) * pitch, cy2 = gy + Math.floor(i / cols) * pitch;
    ctx.save(); ctx.globalAlpha *= Math.min(1, kk);
    ctx.beginPath(); ctx.arc(cx2, cy2, 15, 0, 7); ctx.fillStyle = C.blue; ctx.fill();
    ctx.restore();
  }
  const ck = rise(t, .3, .7);
  if (ck > 0) {
    ctx.save(); ctx.globalAlpha *= ck;
    const n = M.countUp(0, 100000, t, { t0: .30, dur: 1.3, fmt: v => AR(Math.round(v).toLocaleString('en-US')) });
    T(n, CX, 1080, { size: 116, c: C.red, font: 'Inter', w: 800 });
    fitT('جزيءَ أوزونٍ قبل أن يزول', CX, 1185, 46, 880, { c: C.ink, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  ctx.restore();
  note('وكالة البيئة الأمريكية: ذرةُ كلورٍ تدّمّر أكثر من ١٠٠ ألف جزيء', t);
});

// ============ 7. where the chlorine came from ============
SCENES.push((t) => {
  head('٠٧ · المصدر', t);
  title('من بيتِك', t, 264, 82);
  U.progressiveCards([PAD, 360, CW, 900], [
    { n: 1, title: 'ثلاجاتٌ ومكيّفات', sub: 'غازُ التبريد', icon: 'chip' },
    { n: 2, title: 'بخّاخاتُ الرشّ', sub: 'دافعُ الضغط', icon: 'bars' },
    { n: 3, title: 'رغوةُ العزل', sub: 'نفخُ البلاستيك', icon: 'grid' },
  ], t, { lang: 'ar', at: [.06, .34, .62], size: 52, title: null });
  const k = rise(t, .9, 1.3);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    fitT('كلُّها تحملُ الكلورَ إلى السماء', CX, 1300, 40, 920, { c: C.orgD, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  note('وكالة البيئة الأمريكية: تبريدٌ، دفعّاتُ رشٍّ، ونفخُ رغوة', t);
});

// ============ 8. rain does not wash it out ============
SCENES.push((t) => {
  head('٠٨ · الصعود', t);
  title('المطرُ لا يغسله', t, 264, 78);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968);
  // layers
  ctx.fillStyle = 'rgba(246,130,31,.13)'; ctx.fillRect(PAD + 20, 420, CW - 40, 330);
  ctx.fillStyle = '#eef1f8'; ctx.fillRect(PAD + 20, 750, CW - 40, 400);
  ctx.fillStyle = '#e7ebf5'; ctx.fillRect(PAD + 20, 1150, CW - 40, 140);
  ctx.save();
  ctx.strokeStyle = 'rgba(120,140,180,.35)'; ctx.lineWidth = 3;
  [750, 1150].forEach(y => { ctx.beginPath(); ctx.moveTo(PAD + 20, y); ctx.lineTo(PAD + CW - 20, y); ctx.stroke(); });
  ctx.restore();
  T('الستراتوسفير', PAD + CW - 40, 452, { size: 32, c: C.orgD, font: 'Baloo', w: 700, align: 'right' });
  T('التروبوسفير', PAD + CW - 40, 786, { size: 32, c: '#6b7280', font: 'Baloo', w: 700, align: 'right' });
  T('الأرض', PAD + CW - 40, 1224, { size: 32, c: '#6b7280', font: 'Baloo', w: 700, align: 'right' });
  // rain, crossed out
  const rk = rise(t, .2, .6);
  if (rk > 0) {
    ctx.save(); ctx.globalAlpha *= rk;
    for (let i = 0; i < 7; i++) {
      const x = 210 + (i % 4) * 74, y = 900 + Math.floor(i / 4) * 110;
      ctx.strokeStyle = '#8fb8e8'; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x - 12, y + 40); ctx.stroke();
    }
    T('مطر', 300, 1120, { size: 34, c: '#6b7280', font: 'Baloo', w: 700 });
    icX(300, 990, .9, C.red);
    ctx.restore();
  }
  // the molecule climbs
  const pk = seg(t, .5, 1.3);
  if (pk > 0) {
    M.dashedArrow(660, 1180, 660, 520, t, { t0: .5, prog: pk, col: C.org, lw: 9 });
    const yy = lerp(1180, 520, E.io(clamp(pk)));
    ctx.save();
    ctx.beginPath(); ctx.arc(660, yy, 26, 0, 7); ctx.fillStyle = C.purple; ctx.fill();
    ctx.fillStyle = '#fff'; ctx.font = '700 26px Inter'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('O3', 660, yy + 1);
    ctx.restore();
  }
  const tk = rise(t, .9, 1.3);
  if (tk > 0) {
    ctx.save(); ctx.globalAlpha *= tk;
    U.badge(CX, 1300, 'ثابتةٌ في الهواء السفلي', '#fff4e8', C.orgD, tk, 34, 'Kufi');
    ctx.restore();
  }
  ctx.restore();
  note('وكالة البيئة الأمريكية: موادُّ ثابتة، لا يزيلها المطر', t);
});

// ============ 9. the hole appears over the pole ============
SCENES.push((t) => {
  head('٠٩ · الثقب', t);
  title('فوقَ القطبِ الجنوبي', t, 264, 78);
  U.mapCard([PAD, 360, CW, 880], {
    lang: 'ar', title: 'القطبُ الجنوبي',
    pins: [{ x: .52, y: .52, col: C.red }],
  }, t);
  const k = rise(t, .5, .9);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    ctx.setLineDash([16, 12]);
    ctx.strokeStyle = 'rgba(239,76,74,.8)'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.arc(PAD + CW * .52, 360 + 880 * .52, 210, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    fitT('هنا الثقب', PAD + CW * .52 + 240, 360 + 880 * .52, 40, 220, { c: C.red, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  const bk = rise(t, .85, 1.25);
  if (bk > 0) {
    ctx.save(); ctx.globalAlpha *= bk;
    fitT('منطقةٌ فيها أوزونٌ قليلٌ جدًّا', CX, 1300, 42, 900, { c: C.ink, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  note('وكالة البيئة الأمريكية: الثقبُ فوق القطبَ الجنوبي منذ الثمانينيات', t);
});

// ============ 10. it opens every polar spring ============
SCENES.push((t) => {
  head('١٠ · الربيع', t);
  title('كلَّ ربيعٍ قطبي', t, 264, 80);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968);
  const cx0 = CX, cy0 = 800, R = 250;
  const seasons = [
    { lab: 'الشتاء', a0: Math.PI * 1.0, a1: Math.PI * 1.5, col: '#cfe0f6' },
    { lab: 'الربيع', a0: Math.PI * 1.5, a1: Math.PI * 2.0, col: '#ffd9a8' },
    { lab: 'الصيف', a0: Math.PI * 0.0, a1: Math.PI * 0.5, col: '#d6f0e2' },
    { lab: 'الخريف', a0: Math.PI * 0.5, a1: Math.PI * 1.0, col: '#e9dff7' },
  ];
  const gk = rise(t, .08, .5);
  ctx.save(); ctx.globalAlpha *= gk;
  seasons.forEach((s, i) => {
    ctx.beginPath(); ctx.moveTo(cx0, cy0); ctx.arc(cx0, cy0, R, s.a0, s.a1); ctx.closePath();
    ctx.fillStyle = s.col; ctx.fill();
  });
  ctx.beginPath(); ctx.arc(cx0, cy0, 96, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.restore();
  seasons.forEach((s, i) => {
    const a = (s.a0 + s.a1) / 2, lx = cx0 + Math.cos(a) * (R + 78), ly = cy0 + Math.sin(a) * (R + 78);
    const lk = rise(t, .3 + i * .08, .6 + i * .08);
    if (lk <= 0) return;
    ctx.save(); ctx.globalAlpha *= lk;
    fitT(s.lab, lx, ly, 38, 200, { c: s.lab === 'الربيع' ? C.orgD : '#6b7280', font: 'Baloo', w: 800 });
    ctx.restore();
  });
  // the hole grows through winter into spring, then closes
  const g = seg(t, .5, 1.5);
  const rr2 = 30 + 110 * Math.sin(Math.PI * clamp(g * 1.0));
  ctx.save();
  ctx.beginPath(); ctx.arc(cx0 + 150, cy0 - 190, rr2, 0, 7);
  ctx.fillStyle = 'rgba(239,76,74,.22)'; ctx.fill();
  ctx.strokeStyle = 'rgba(239,76,74,.85)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.restore();
  fitT('الثقب', cx0 + 150, cy0 - 190, 34, 180, { c: C.red, font: 'Kufi', w: 800 });
  const tk = rise(t, .9, 1.3);
  if (tk > 0) {
    ctx.save(); ctx.globalAlpha *= tk;
    fitT('يتّسعُ ثم يُغلق — كلَّ عام', CX, 1250, 44, 880, { c: C.ink, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  ctx.restore();
  note('وكالة البيئة الأمريكية: الثقبُ يظهر في الربيع القطبي كلَّ سنة', t);
});

// ============ 11. 1987, twenty-four states ============
SCENES.push((t) => {
  head('١١ · ١٩٨٧', t);
  title('أربعٌ وعشرون دولة', t, 264, 78);
  U.timelineDots([PAD, 520, CW, 480], [
    { at: .16, label: '١٩٨٥', sub: 'اتفاقيةُ فيينا', col: C.blue },
    { at: .84, label: '١٩٨٧', sub: 'مونتريال', col: C.org },
  ], t, { lang: 'ar', t0: .08, step: .34, grow: .45 });
  const k = rise(t, .7, 1.1);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    fitT('بدأوا قليلين', CX, 980, 56, 860, { c: C.ink, font: 'Kufi', w: 800 });
    U.badge(CX, 1092, '٢٤ دولةً فقط', '#fff', C.org, k, 36, 'Kufi');
    fitT('والباقي لحقَ بعدها', CX, 1210, 44, 860, { c: C.mut, font: 'Baloo', w: 700 });
    ctx.restore();
  }
  note('الأمم المتحدة: ٢٤ دولةً وقّعت في أيلول ١٩٨٧', t);
});

// ============ 12. they signed a treaty ============
SCENES.push((t) => {
  head('١٢ · المعاهدة', t);
  title('بروتوكولُ مونتريال', t, 264, 76);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968, '#fbfbfd');
  // the paper
  const pk = rise(t, .08, .55);
  ctx.save(); ctx.globalAlpha *= pk; ctx.translate(CX, 830); ctx.rotate(-.035); ctx.translate(-CX, -830);
  ctx.shadowColor = 'rgba(35,40,59,.16)'; ctx.shadowBlur = 28; ctx.shadowOffsetY = 10;
  rr(190, 430, 700, 800, 12); ctx.fillStyle = '#fff'; ctx.fill();
  ctx.shadowColor = 'transparent'; ctx.shadowBlur = 0; ctx.shadowOffsetY = 0;
  ctx.strokeStyle = C.brd; ctx.lineWidth = 2; rr(190, 430, 700, 800, 12); ctx.stroke();
  // header band + title
  ctx.fillStyle = 'rgba(246,130,31,.10)'; ctx.fillRect(190, 430, 700, 132);
  T('بروتوكول مونتريال', CX, 470, { size: 44, c: C.ink, font: 'Kufi', w: 800 });
  T('Montreal Protocol on Substances', CX, 530, { size: 28, c: C.mut, font: 'Inter', w: 600, rtl: false });
  // fake body rules, no invented content
  ctx.strokeStyle = '#eef0f7'; ctx.lineWidth = 10; ctx.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const w = i % 3 === 2 ? 420 : 600;
    ctx.beginPath(); ctx.moveTo(CX - w / 2, 620 + i * 56); ctx.lineTo(CX + w / 2, 620 + i * 56); ctx.stroke();
  }
  // signature
  ctx.strokeStyle = '#3b4a67'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(300, 1140);
  ctx.bezierCurveTo(360, 1090, 400, 1190, 460, 1130);
  ctx.bezierCurveTo(500, 1090, 540, 1160, 590, 1120); ctx.stroke();
  ctx.restore();
  // the stamp
  const sk = pop(t, .7, 1.1);
  if (sk > 0) {
    // drawn in absolute coordinates on purpose: the textbox recorder reads raw fillText
    // args, so a translate/rotate here reports the stamp at x=0 and fails the edge check.
    ctx.save(); ctx.globalAlpha *= Math.min(1, sk);
    ctx.strokeStyle = C.red; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(720, 1074, 96, 0, 7); ctx.stroke();
    ctx.beginPath(); ctx.arc(720, 1074, 76, 0, 7); ctx.stroke();
    T('١٩٨٧', 720, 1076, { size: 54, c: C.red, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  ctx.restore();
  note('أمانةُ الأوزون: وُقّع ١٩٨٧، ونُفّذ ١٩٨٩', t);
});

// ============ 13. today every country is a party ============
SCENES.push((t) => {
  head('١٣ · الأطراف', t);
  title('كلُّ دولةٍ تقريبًا', t, 264, 78);
  U.dotArmy([PAD, 400, CW, 640], {
    count: 198, cols: 18, pitch: 46, r: 15, col: C.green, label: '198 / 198', t0: .06,
  }, t);
  const k = rise(t, .8, 1.15);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    T('١٩٨', CX, 1190, { size: 132, c: C.green, font: 'Inter', w: 800 });
    fitT('طرفًا — تصديقٌ عالميّ', CX, 1290, 44, 880, { c: C.ink, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  note('أمانةُ الأوزون: ١٩٨ طرفًا، تصديقٌ شامل', t);
});

// ============ 14. ninety-nine percent is gone ============
SCENES.push((t) => {
  head('١٤ · الخروج', t);
  title('تسعةٌ وتسعون خرجت', t, 264, 74);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968);
  const n = 100, cols = 10, tile = 76, gap = 12;
  const gx = CX - (cols * tile + (cols - 1) * gap) / 2, gy = 430;
  for (let i = 0; i < n; i++) {
    const px = gx + (i % cols) * (tile + gap), py = gy + Math.floor(i / cols) * (tile + gap);
    const kk = rise(t, .05 + i * .011, .30 + i * .011);
    const gone = i < 99;
    ctx.save(); ctx.globalAlpha *= Math.min(1, kk) * (gone ? .55 : 1);
    rr(px, py, tile, tile, 16);
    ctx.fillStyle = gone ? '#eef0f7' : C.org; ctx.fill();
    if (gone) { ctx.strokeStyle = '#cfd6e6'; ctx.lineWidth = 3; rr(px, py, tile, tile, 16); ctx.stroke(); }
    ctx.restore();
    if (gone && kk > .6) {
      ctx.save(); ctx.globalAlpha *= Math.min(1, (kk - .6) / .4) * .75;
      ctx.strokeStyle = C.red; ctx.lineWidth = 5; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(px + 18, py + 18); ctx.lineTo(px + tile - 18, py + tile - 18); ctx.stroke();
      ctx.restore();
    }
  }
  const tk = rise(t, 1.1, 1.5);
  if (tk > 0) {
    ctx.save(); ctx.globalAlpha *= tk;
    fitT('٩٩ من ١٠٠ — وما تبقّى يُسدّ', CX, 1300, 42, 900, { c: C.ink, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  ctx.restore();
  note('أمانةُ الأوزون: ٩٩٪ من المواد المستنفدة أُوقفت', t);
});

// ============ 15. 1.8 million ODP tonnes ============
SCENES.push((t) => {
  head('١٥ · الوزن', t);
  title('أكثرُ من مليونِ طن', t, 264, 76);
  U.statCards([PAD, 400, CW, 560], [
    { to: 1.8, fmt: v => AR(v.toFixed(1)), label: 'مليون طنّ', sub: 'بمقياسِ استنفادِ الأوزون', icon: 'globe', col: C.purple },
  ], t, { lang: 'ar', cols: 1, t0: .08, valueSize: 170 });
  const k = rise(t, .7, 1.1);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    const chips = ['تبريد', 'رغوة', 'رشّ', 'مذيبات'];
    let w = 0; const size = 34;
    chips.forEach(c => { w += tw_(c, size) + 44 + 16; });
    let x = CX - w / 2;
    chips.forEach(c => {
      const cw = tw_(c, size) + 44;
      rr(x, 1080, cw, 60, 30); ctx.fillStyle = '#f3f0fd'; ctx.fill();
      T(c, x + cw / 2, 1112, { size, c: C.purple, font: 'Baloo', w: 700 });
      x += cw + 16;
    });
    fitT('مقياسٌ يوحّد قوّةَ كلِّ غاز', CX, 1210, 42, 880, { c: C.ink, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  note('أمانةُ الأوزون: نحو ١٫٨ مليون طنٍّ بمقياس الاستنفاد', t);
});

// ============ 16. Nobel 1995 ============
SCENES.push((t) => {
  head('١٦ · نوبل', t);
  title('ثلاثةُ علماء', t, 264, 82);
  U.personChips([PAD, 360, CW, 900], [
    { name: 'بول كروتزن', role: 'كيمياء الغلاف الجوي', initials: 'PC', col: C.blue, chip: '١٩٩٥' },
    { name: 'ماريو مولينا', role: 'كيمياء الغلاف الجوي', initials: 'MM', col: C.green, chip: '١٩٩٥' },
    { name: 'شيروود رولاند', role: 'كيمياء الغلاف الجوي', initials: 'SR', col: C.org, chip: '١٩٩٥' },
  ], t, { lang: 'ar', t0: .06, step: .16 });
  const k = rise(t, .85, 1.25);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    fitT('شرحوا كيف يتكوّنُ الأوزونَ وكيف يُدمَّر', CX, 1300, 40, 920, { c: C.ink, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  note('نوبل الكيمياء ١٩٩٥: كروتزن ومولينا ورولاند', t);
});

// ============ 17. shrinking since 2000 ============
SCENES.push((t) => {
  head('١٧ · التحوّل', t);
  title('منذ ألفين، يضيق', t, 264, 78);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968);
  const grow = seg(t, .15, 1.25);
  // the hole as drawn size: big in 2000, smaller today (direction, not a data series)
  const r1 = 190, r2 = 190 - 92 * grow;
  ctx.save(); ctx.globalAlpha *= .95;
  ctx.beginPath(); ctx.arc(340, 720, r1, 0, 7);
  ctx.fillStyle = 'rgba(239,76,74,.10)'; ctx.fill();
  ctx.strokeStyle = 'rgba(239,76,74,.55)'; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(340, 720, r2, 0, 7);
  ctx.fillStyle = 'rgba(31,169,107,.16)'; ctx.fill();
  ctx.strokeStyle = C.green; ctx.lineWidth = 6; ctx.stroke();
  ctx.restore();
  T('٢٠٠٠', 340, 960, { size: 40, c: C.mut, font: 'Kufi', w: 800 });
  T('اليوم', 340, 1060, { size: 40, c: C.green, font: 'Kufi', w: 800 });
  // an arrow that only says "smaller"
  M.dashedArrow(640, 700, 900, 700, t, { t0: .4, col: C.green, lw: 10 });
  fitT('أصغر', 770, 640, 44, 260, { c: C.green, font: 'Kufi', w: 800 });
  fitT('وأقلُّ عمقًا', 770, 780, 40, 280, { c: C.ink, font: 'Kufi', w: 800 });
  ctx.restore();
  note('أمانةُ الأوزون: حجمُ الثقبِ وعمقُه يتراجعان منذ ٢٠٠٠', t);
});

// ============ 18. back to 1980 values: 2040 / 2045 / 2066 ============
SCENES.push((t) => {
  head('١٨ · العودة', t);
  title('عودةُ العالمِ ٢٠٤٠', t, 264, 74);
  U.statCards([PAD, 380, CW, 820], [
    { to: 2040, fmt: v => AR(Math.round(v)), label: 'العالم', sub: 'بين ٦٠ شمالًا و٦٠ جنوبًا', icon: 'globe', col: C.green },
    { to: 2045, fmt: v => AR(Math.round(v)), label: 'القطبُ الشمالي', sub: 'أبطأُ قليلًا', col: C.blue },
    { to: 2066, fmt: v => AR(Math.round(v)), label: 'القطبُ الجنوبي', sub: 'الأبطأُ جميعًا', col: C.red },
  ], t, { lang: 'ar', cols: 1, t0: .06, step: .16, valueSize: 82 });
  note('أمانةُ الأوزون: عودةٌ إلى قيم ١٩٨٠ حول ٢٠٤٠ و٢٠٤٥ و٢٠٦٦', t);
});

// ============ 19. the slowest one ============
SCENES.push((t) => {
  head('١٩ · الجنوب', t);
  title('ألفانِ وستةٌ وستون', t, 264, 78);
  fitT('موعدُ العودةِ يختلفُ حسبَ العرض', CX, 566, 40, 900, { c: C.mut, font: 'Baloo', w: 700 });
  U.timelineDots([PAD, 650, CW, 420], [
    { at: .12, label: '٢٠٤٠', col: C.green },
    { at: .5, label: '٢٠٤٥', col: C.blue },
    { at: .88, label: '٢٠٦٦', col: C.red },
  ], t, { lang: 'ar', t0: .08, step: .22, grow: .4, markAt: .5 });
  const k = rise(t, .75, 1.15);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    fitT('آخرُ ما يعود: ثقبُ الجنوب', CX, 1140, 52, 880, { c: C.ink, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  note('التقييم العلمي ٢٠٢٢: عودةٌ كاملةٌ جنوبًا حول ٢٠٦٦', t);
});

// ============ 20. half a degree to one degree ============
SCENES.push((t) => {
  head('٢٠ · الحرارة', t);
  title('نصفُ درجةٍ إلى درجة', t, 264, 76);
  U.statCards([PAD, 420, CW, 560], [
    { to: 0.5, fmt: v => AR(v.toFixed(1)), label: 'أقلُّها', icon: 'check', col: C.green },
    { to: 1.0, fmt: v => AR(v.toFixed(1)), label: 'أكثرُها', col: C.green },
  ], t, { lang: 'ar', cols: 2, t0: .08, step: .2, valueSize: 132 });
  const k = rise(t, .75, 1.15);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    fitT('درجةً مئوية', CX, 1004, 40, 880, { c: C.mut, font: 'Baloo', w: 700 });
    fitT('تجنّبناها بحلول منتصف القرن', CX, 1120, 44, 900, { c: C.ink, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  note('التقييم العلمي ٢٠٢٢: تجنّبُ ٠٫٥ إلى ١ درجة مئوية', t);
});

// ============ 21. 135 billion tonnes ============
SCENES.push((t) => {
  head('٢١ · الكربون', t);
  title('مئةٌ وخمسةٌ وثلاثون', t, 264, 72);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968);
  T('١٣٥', CX, 560, { size: 150, c: C.purple, font: 'Inter', w: 800 });
  fitT('مليارَ طنِّ كربونٍ مكافئ', CX, 680, 46, 860, { c: C.ink, font: 'Kufi', w: 800 });
  fitT('بين ١٩٩٠ و٢٠١٠ لم تُطلق', CX, 750, 36, 860, { c: C.mut, font: 'Baloo', w: 700 });
  // five blocks: one is a Kyoto-period target, the stack is five of them
  const bw = 160, gap = 20, n = 5;
  const x0 = CX - (n * bw + (n - 1) * gap) / 2;
  for (let i = 0; i < n; i++) {
    const bk = pop(t, .25 + i * .12, .65 + i * .12);
    if (bk <= 0) continue;
    const x = x0 + i * (bw + gap);
    ctx.save(); ctx.globalAlpha *= Math.min(1, bk);
    rr(x, 880, bw, 150, 22);
    ctx.fillStyle = i === 0 ? C.org : 'rgba(246,130,31,.28)'; ctx.fill();
    ctx.restore();
  }
  const bk2 = rise(t, .95, 1.3);
  if (bk2 > 0) {
    ctx.save(); ctx.globalAlpha *= bk2;
    fitT('هدفُ كيوتو', x0 + bw / 2, 1070, 32, 200, { c: C.orgD, font: 'Baloo', w: 700 });
    T('×٥', CX, 1130, { size: 64, c: C.orgD, font: 'Kufi', w: 800 });
    fitT('خمسةُ أضعافِ هدفِ الفترة الأولى', CX, 1250, 38, 880, { c: C.ink, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  ctx.restore();
  note('أمانةُ الأوزون: ١٣٥ مليار طن، خمسةُ أضعافِ هدف كيوتو', t);
});

// ============ 22. Kigali adds eighteen gases ============
SCENES.push((t) => {
  head('٢٢ · كيجالي', t);
  title('ثمانيةَ عشرَ غازًا', t, 264, 76);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968);
  const cols = 6, tile = 120, gap = 16, rows2 = 3;
  const gx = CX - (cols * tile + (cols - 1) * gap) / 2, gy = 470;
  for (let i = 0; i < 18; i++) {
    const px = gx + (i % cols) * (tile + gap), py = gy + Math.floor(i / cols) * (tile + gap);
    const kk = pop(t, .06 + i * .035, .36 + i * .035);
    if (kk <= 0) continue;
    ctx.save(); ctx.globalAlpha *= Math.min(1, kk);
    rr(px, py, tile, tile, 20); ctx.fillStyle = '#eef7f2'; ctx.fill();
    ctx.strokeStyle = '#d6ebe1'; ctx.lineWidth = 3; rr(px, py, tile, tile, 20); ctx.stroke();
    T('HFC', px + tile / 2, py + tile / 2, { size: 30, c: C.green, font: 'Inter', w: 700, rtl: false });
    ctx.restore();
  }
  T('١٨', CX, 1050, { size: 120, c: C.green, font: 'Inter', w: 800 });
  fitT('غازًا آخرَ أُضيف للمعاهدة سنة ٢٠١٦', CX, 1170, 42, 880, { c: C.ink, font: 'Kufi', w: 800 });
  fitT('لا يثقبُ الأوزونَ، لكنّه يُسخّنُ الكوكب', CX, 1250, 36, 900, { c: C.mut, font: 'Baloo', w: 700 });
  ctx.restore();
  note('أمانةُ الأوزون: تعديلُ كيجالي ٢٠١٦ أضاف ١٨ غازَ HFC', t);
});

// ============ 23. even the rogue gas was caught ============
SCENES.push((t) => {
  head('٢٣ · المهرب', t);
  title('حتى الغازُ المهرب', t, 264, 78);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968);
  const rows = [
    { n: '١', txt: 'انبعاثاتٌ غيرُ متوقّعة', tag: 'تحقيق', col: C.org, bg: '#fff4e8' },
    { n: '٢', txt: 'تحديدُ منطقةِ المصدر', tag: 'وُجدت', col: C.blue, bg: '#eef5ff' },
    { n: '٣', txt: 'انخفاضٌ كبيرٌ بعدها', tag: 'انقطع', col: C.green, bg: '#eefaf4' },
  ];
  rows.forEach((r, i) => {
    const rk = rise(t, .10 + i * .18, .45 + i * .18);
    if (rk <= 0) return;
    const y = 440 + i * 250;
    ctx.save(); ctx.globalAlpha *= rk; ctx.translate(0, (1 - rk) * 16);
    rr(PAD + 40, y, CW - 80, 200, 28); ctx.fillStyle = '#f8f9fd'; ctx.fill();
    ctx.beginPath(); ctx.arc(PAD + 130, y + 100, 42, 0, 7); ctx.fillStyle = C.ink; ctx.fill();
    T(r.n, PAD + 130, y + 102, { size: 40, c: '#fff', font: 'Inter', w: 800 });
    fitT(r.txt, CX + 20, y + 100, 44, 560, { c: C.ink, font: 'Kufi', w: 800 });
    const tw2 = tw_(r.tag, 34, 'Kufi', 700) + 48;
    rr(PAD + CW - 70 - tw2, y + 72, tw2, 56, 28); ctx.fillStyle = r.bg; ctx.fill();
    T(r.tag, PAD + CW - 70 - tw2 / 2, y + 101, { size: 34, c: r.col, font: 'Kufi', w: 700 });
    ctx.restore();
  });
  const tk = rise(t, .9, 1.3);
  if (tk > 0) {
    ctx.save(); ctx.globalAlpha *= tk;
    fitT('المعاهدةُ لا تنام', CX, 1230, 46, 880, { c: C.ink, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  ctx.restore();
  note('التقييم العلمي ٢٠٢٢: انبعاثاتٌ غيرُ متوقّعةٍ ظهرت ثمّ انقطعت', t);
});

// ============ 24. thin, but it is coming back ============
SCENES.push((t) => {
  head('٢٤ · العودة', t);
  title('رقيقٌ، لكنّه يعود', t, 264, 78);
  const k = ent(t, .03);
  ctx.save(); ctx.globalAlpha *= k;
  plate(352, 968);
  // the earth arc with the shield above it, seen from the ground.
  // The arc is clipped to the plate: unclipped, its ends ink the frame edge and the gate
  // (rightly) calls that a bleed.
  const arcY = 1300, R = 780;
  ctx.save();
  ctx.beginPath(); ctx.rect(PAD, 352, CW, 968); ctx.clip();
  ctx.beginPath(); ctx.arc(CX, arcY, R, Math.PI, Math.PI * 2); ctx.fillStyle = '#e7ebf5'; ctx.fill();
  ctx.strokeStyle = '#c9d0e0'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(CX, arcY, R, Math.PI, Math.PI * 2); ctx.stroke();
  // the target line: 1980 level
  ctx.save();
  ctx.setLineDash([18, 14]); ctx.strokeStyle = '#b9c2d6'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(CX, arcY, R + 104, Math.PI * 1.1, Math.PI * 1.9); ctx.stroke();
  ctx.setLineDash([]);
  // the shield, thick enough to see, filling up toward the target
  const grow = seg(t, .1, 1.4);
  const rad0 = R + 104 - 104 * grow;
  ctx.strokeStyle = C.org; ctx.lineWidth = 18; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(CX, arcY, rad0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  ctx.globalAlpha *= .35; ctx.strokeStyle = C.yellow; ctx.lineWidth = 30;
  ctx.beginPath(); ctx.arc(CX, arcY, rad0, Math.PI * 1.12, Math.PI * 1.88); ctx.stroke();
  ctx.restore();
  ctx.restore();
  T('مستوى ١٩٨٠', CX, 404, { size: 34, c: '#8b93a7', font: 'Kufi', w: 700 });
  fitT('الدرعُ يرتفعُ من جديد', CX, 660, 48, 880, { c: C.ink, font: 'Kufi', w: 800 });
  const tk = rise(t, .9, 1.3);
  if (tk > 0) {
    ctx.save(); ctx.globalAlpha *= tk;
    fitT('ثلاثةُ ملّيمترات، وعادت', CX, 900, 52, 880, { c: C.org, font: 'Kufi', w: 800 });
    fitT('عودةٌ إلى قيمِ ١٩٨٠ خلالَ العقودِ القادمة', CX, 1150, 42, 900, { c: C.mut, font: 'Baloo', w: 700 });
    ctx.restore();
  }
  ctx.restore();
  note('التقييم العلمي ٢٠٢٢: عودةٌ إلى قيم ١٩٨٠ خلال العقود القادمة', t);
});

// ============ 25. closing ============
SCENES.push((t) => {
  const k = ent(t, 0);
  ctx.save(); ctx.globalAlpha *= k;
  card(PAD - 16, 300, CW + 32, 1060, { r: 40, fill: C.dark, border: false });
  // the thin shield, one more time
  const sk = rise(t, .05, .5);
  if (sk > 0) {
    ctx.save(); ctx.globalAlpha *= sk;
    ctx.strokeStyle = C.org; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(CX - 300, 470); ctx.quadraticCurveTo(CX, 430, CX + 300, 470); ctx.stroke();
    T('٣ ملم', CX, 540, { size: 40, c: C.org, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  const tk = rise(t, .2, .6);
  if (tk > 0) {
    ctx.save(); ctx.globalAlpha *= tk;
    T('أصلحناه', CX, 800, { size: 168, c: '#fff', font: 'Kufi', w: 800 });
    fitT('قبلَ أن يفوتَ الوقت', CX, 950, 60, 860, { c: C.org, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  const lk = rise(t, .6, 1.0);
  if (lk > 0) {
    ctx.save(); ctx.globalAlpha *= lk;
    fitT('ناسا · وكالة البيئة الأمريكية · أمانةُ الأوزون · الأمم المتحدة', CX, 1130, 34, 880, { c: '#9aa3b6', font: 'Baloo', w: 700 });
    fitT('غلافٌ رقيقٌ جدًّا… ومعاهدةٌ أنقذته', CX, 1210, 38, 880, { c: '#c9d0e0', font: 'Baloo', w: 700 });
    ctx.restore();
  }
  ctx.restore();
  note('كلُّ رقمٍ في هذا الفيديو من مصدرٍ منشور — القائمة في الوصف', t);
});
