// «مربّع صغير» — QR code, 13 beats. Script + sources in SCRIPT.md.
// Every mock is Arabic and right-to-left (lang:'ar' switches the component), and every
// card is sized to fill the band between the headline (y≈340) and the caption pill (y=1514).
const SCENES = [];
const U = LIB.ui, M = LIB.motion;

const PAD = 80, CW = 920, CX = 540, NOTE_Y = 1428;
const AR = v => String(v).replace(/[0-9]/g, d => '٠١٢٣٤٥٦٧٨٩'[+d]);
const ARn = v => AR(Math.round(v).toLocaleString('en-US'));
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
function title(s, t, y = 268, size = 78, o = {}) {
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
function prng(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
// one position-detection pattern: 7x7 modules, dark 1 / light 1 / dark 3 / light 1 / dark 1
function finder(x, y, u, k = 1, col = '#23283b') {
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= Math.min(1, k);
  ctx.fillStyle = col;
  for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
    const ring = Math.max(Math.abs(i - 3), Math.abs(j - 3));
    if (ring === 0 || ring === 2) ctx.fillRect(x + i * u, y + j * u, u, u);
  }
  ctx.restore();
}

// ============ 1. hook — a barcode holds about twenty characters ============
SCENES.push((t) => {
  head('٠١ · الحدّ', t);
  title('باركودٌ واحد، وحدٌّ صغير', t, 262, 78);
  const k = ent(t, .04);
  ctx.save(); ctx.globalAlpha *= k;
  card(PAD, 372, CW, 1000, { r: 32, fill: '#fff' });
  ctx.restore();
  const bars = [3, 1, 2, 1, 4, 1, 1, 3, 2, 1, 1, 4, 2, 1, 3, 1, 2, 2, 1, 4, 1, 3, 1, 1, 2, 4, 1, 2, 1, 3];
  const unit = 10.8, total = bars.reduce((a, b) => a + b, 0) * unit, bx = CX - total / 2;
  let px = bx;
  bars.forEach((b, i) => {
    const kk = M.stagger(i, t, { t0: .10, step: .011, dur: .3 });
    ctx.save(); ctx.globalAlpha *= kk; ctx.fillStyle = i % 7 === 6 ? '#6b7280' : C.ink;
    ctx.fillRect(px, 440 + (1 - kk) * 40, b * unit, 320);
    ctx.restore();
    px += b * unit;
  });
  const n = M.countUp(0, 20, t, { t0: .50, dur: 1.1, fmt: v => AR(Math.round(v)) });
  ctx.save(); ctx.globalAlpha *= ent(t, .46);
  T(n, CX, 985, { size: 190, c: C.red, font: 'Inter', w: 800 });
  fitT('حرفًا فقط', CX, 1110, 54, 700, { c: C.ink, font: 'Kufi', w: 800 });
  ctx.restore();
  const ck = rise(t, 1.05, 1.45);
  if (ck > 0) U.badge(CX, 1255, 'حدُّ السعة', '#fff', C.red, ck, 32, 'Kufi');
  note('دنسو ويف: الباركود يحمل نحو عشرين حرفًا أبجديًّا', t);
});

// ============ 2. every part carries a code — the list ============
SCENES.push((t) => {
  head('٠٢ · خطّ الإنتاج', t);
  title('لكلِّ قطعةٍ باركود', t, 262, 78);
  U.uiList([PAD, 372, CW, 1000], [
    { name: 'قطعة ٤٤٧١-أ', subj: 'دعامة الهيكل', time: '٠٩:٤١', col: C.blue, badge: { text: 'مُسحت', fg: '#fff', bg: C.red } },
    { name: 'قطعة ٤٤٧١-ب', subj: 'قاعدة المحمل', time: '٠٩:٤٢', col: '#8b5cf6', badge: { text: 'مُسحت', fg: '#fff', bg: C.red } },
    { name: 'قطعة ٤٤٧٢', subj: 'صفيحة الغطاء', time: '٠٩:٤٤', col: C.green, badge: { text: 'مُسحت', fg: '#fff', bg: C.red } },
    { name: 'قطعة ٤٤٧٣', subj: 'مشبك الحسّاس', time: '٠٩:٤٧', col: C.org, badge: { text: 'مُسحت', fg: '#fff', bg: C.red } },
    { name: 'قطعة ٤٤٧٤', subj: 'حلقة التثبيت', time: '٠٩:٥٠', col: '#0ea5a3', badge: { text: 'مُسحت', fg: '#fff', bg: C.red } },
    { name: 'قطعة ٤٤٧٥', subj: 'غلاف الكابل', time: '٠٩:٥٢', col: '#e05d8a', mute: true },
  ], t, { lang: 'ar', url: 'khat-intaj.denso.local/tracking', title: 'خطّ الإنتاج ٢', subtitle: '٤ من ٤٠', t0: .10, step: .16 });
  note('سعة الباركود تُعوَّض بأكثر من باركود في الوقت نفسه', t);
});

// ============ 3. about a thousand scans a day — dots ============
SCENES.push((t) => {
  head('٠٣ · اليوم', t);
  title('ألف مسحة في اليوم', t, 262, 78);
  U.dotArmy([PAD, 410, CW, 690], {
    count: 1000, maxCount: 1000, cols: 40, pitch: 23, r: 7.2, col: C.org,
    label: '1,000 / day', t0: .08,
  }, t);
  const k = rise(t, .95, 1.35);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    fitT('لكلّ عامل، كلّ يوم', CX, 1220, 50, 860, { c: C.ink, font: 'Kufi', w: 800 });
    ctx.restore();
  }
  note('نحو ألف باركود يمسحها العامل في اليوم الواحد', t);
});

// ============ 4. two engineers ============
SCENES.push((t) => {
  head('٠٤ · الطلب', t);
  title('١٩٩٢: طلبوا حلًّا', t, 262, 78);
  const ck = ent(t, .04);
  ctx.save(); ctx.globalAlpha *= ck;
  chip(CX, 340, 'سبب المشروع', '#6b7280', '#eef2fb', { size: 30 });
  ctx.restore();
  U.personChips([PAD, 372, CW, 1000], [
    { name: 'ماساهيرو هارا', role: 'دنسو — ماسحات الباركود', initials: 'MH', col: C.org, chip: '١٩٩٢' },
    { name: 'مهندس آخر', role: 'الفريق كلّه: عضوان فقط', initials: '+١', col: C.blue, chip: 'عضوان' },
    { name: 'دنسو ويف', role: 'الشركة: قطع غيار السيارات', initials: 'DW', col: '#0ea5a3', chip: 'الشركة' },
  ], t, { lang: 'ar', t0: .04, step: .12 });
  note('هارا وفريق من عضوين فقط، سنة ١٩٩٢', t);
});

// ============ 5. ONE card: the goals accumulate (part 1) ============
SCENES.push((t) => {
  head('٠٥ · الأهداف', t);
  title('ثلاثة أهداف', t, 262, 78);
  U.progressiveCards([PAD, 372, CW, 1000], [
    { n: 1, title: 'قراءة أسرع', sub: 'الماسح يجد الكود في لحظة', icon: 'bars' },
    { n: 2, title: 'سعة أكبر', sub: 'عشرون حرفًا لم تكن كافية', icon: 'grid' },
  ], t, { lang: 'ar', at: [.04, .40], rowH: 280, title: 'أهداف التطوير', size: 46 });
  // slot three is reserved, not empty: the card is full and the next beat has somewhere to grow
  const pk = rise(t, .62, 1.0);
  if (pk > 0) {
    const ry = 372 + 120 + 2 * 280 + 140;
    ctx.save(); ctx.globalAlpha *= pk * .95;
    ctx.setLineDash([14, 12]); ctx.strokeStyle = '#cfd6e6'; ctx.lineWidth = 3;
    rr(PAD + 26, ry - 280 / 2 + 26, CW - 52, 280 - 52, 22); ctx.stroke(); ctx.setLineDash([]);
    T('هدف ثالث…', PAD + CW - 140, ry, { size: 32, c: '#b9bfcd', font: 'Kufi', w: 700, align: 'right' });
    ctx.restore();
  }
  note('أهداف التطوير كما وردت عن دنسو ويف', t);
});

// ============ 6. the same card: third goal, then every row changes state ============
SCENES.push((t) => {
  head('٠٦ · اكتمل', t);
  title('وهدفٌ ثالث: أصغر', t, 262, 78);
  U.progressiveCards([PAD, 372, CW, 1000], [
    { n: 1, title: 'قراءة أسرع', sub: 'الماسح يجد الكود في لحظة', icon: 'bars' },
    { n: 2, title: 'سعة أكبر', sub: 'عشرون حرفًا لم تكن كافية', icon: 'grid' },
    { n: 3, title: 'مساحة أصغر', sub: 'القطع صارت أصغر', icon: 'chip' },
  ], t, {
    lang: 'ar', at: [-1, -1, .22], rowH: 280, title: 'أهداف التطوير', size: 46,
    stateAt: .95, stateOf: () => ({ text: 'تحقّق · ١٩٩٤', fg: C.green, bg: '#e8f8ee' }),
  });
  note('سنة ونصف من بداية المشروع حتى اكتمل', t);
});

// ============ 7. one direction vs two directions ============
SCENES.push((t) => {
  head('٠٧ · الفكرة', t);
  title('اقرأه في اتجاهين', t, 262, 78);
  const L = [PAD, 372, 400, 900], R = [600, 372, 400, 900];
  [L, R].forEach((b, i) => {
    const k = ent(t, .04 + i * .09);
    ctx.save(); ctx.globalAlpha *= k;
    card(b[0], b[1], b[2], b[3], { r: 26, fill: '#fff' });
    ctx.restore();
  });
  // left: stripes, read along one axis only
  for (let i = 0; i < 16; i++) {
    const k1 = M.stagger(i, t, { t0: .16, step: .016, dur: .3 });
    if (k1 <= 0) continue;
    ctx.save(); ctx.globalAlpha *= k1;
    ctx.fillStyle = i % 3 === 0 ? C.ink : '#6b7280';
    ctx.fillRect(L[0] + 52 + i * 19, L[1] + 150, i % 3 === 0 ? 12 : 7, 380);
    ctx.restore();
  }
  // right: a grid, readable on both axes
  const k2 = ent(t, .3);
  ctx.save(); ctx.globalAlpha *= k2; ctx.fillStyle = C.ink;
  for (let i = 0; i < 11; i++) for (let j = 0; j < 11; j++) {
    if ((i * 7 + j * 3) % 5 < 2) ctx.fillRect(R[0] + 96 + i * 19, R[1] + 150 + j * 19, 15, 15);
  }
  ctx.restore();
  M.dashedArrow(L[0] + 44, L[1] + 640, L[0] + 356, L[1] + 640, t, { t0: .55, prog: seg(t, .55, 1.1), col: C.mut, lw: 8 });
  M.dashedArrow(R[0] + 72, R[1] + 640, R[0] + 330, R[1] + 640, t, { t0: .85, prog: seg(t, .85, 1.4), col: C.org, lw: 8 });
  M.dashedArrow(R[0] + 72, R[1] + 120, R[0] + 72, R[1] + 590, t, { t0: 1.0, prog: seg(t, 1.0, 1.5), col: C.org, lw: 8 });
  const kl = ent(t, .6);
  ctx.save(); ctx.globalAlpha *= kl;
  fitT('اتجاه واحد', L[0] + L[2] / 2, 1336, 46, 350, { c: C.mut, font: 'Kufi', w: 700 });
  fitT('اتجاهان', R[0] + R[2] / 2, 1336, 46, 350, { c: C.orgD, font: 'Kufi', w: 800 });
  ctx.restore();
  note('الباركود في بُعد واحد، وكود المصفوفة في بُعدين', t);
});

// ============ 8. three finder patterns in the corners ============
SCENES.push((t) => {
  head('٠٨ · التحديد', t);
  title('ثلاثة مربّعات للزوايا', t, 262, 78);
  const k = ent(t, .04);
  ctx.save(); ctx.globalAlpha *= k;
  card(PAD, 372, CW, 1000, { r: 32, fill: '#fff' });
  ctx.restore();
  const u = 40, gap = 76, w = 7 * u * 2 + gap, ox = CX - w / 2, oy = 440;
  [[0, 0], [7 * u + gap, 0], [0, 7 * u + gap]].forEach(([dx, dy], idx) => {
    const kk = pop(t, .12 + idx * .14, .6 + idx * .14);
    finder(ox + dx, oy + dy, u, kk, C.ink);
  });
  const gk = rise(t, .5, .9);
  ctx.save(); ctx.globalAlpha *= gk * .5; ctx.strokeStyle = '#c3cadb'; ctx.lineWidth = 3;
  ctx.setLineDash([12, 10]); ctx.strokeRect(ox - 14, oy - 14, w + 28, 7 * u * 2 + gap + 28); ctx.setLineDash([]);
  ctx.restore();
  const rk = ent(t, .7);
  ctx.save(); ctx.globalAlpha *= rk;
  T('1 : 1 : 3 : 1 : 1', CX, 1140, { size: 68, c: C.orgD, font: 'Inter', w: 800 });
  ctx.restore();
  if (rk > 0) M.underline(CX - 190, 1180, 380, t, { t0: .85, dur: .45, col: C.org, lw: 9 });
  fitT('نمط تحديد الموضع، ثلاث زوايا فقط', CX, 1272, 44, 860, { c: C.ink, font: 'Kufi', w: 700 });
  note('ثلاثة مربّعات تخبر الماسح أين الكود', t);
});

// ============ 9. 7089 numeric characters ============
SCENES.push((t) => {
  head('٠٩ · السعة', t);
  title('٧٠٨٩ حرفًا رقميًّا', t, 262, 78);
  U.statCards([PAD, 372, CW, 780], [
    { to: 7089, fmt: ARn, label: 'حرفًا رقميًّا', sub: 'الإصدار ٤٠، تصحيح الأخطاء L', icon: 'grid', col: C.org },
  ], t, { lang: 'ar', t0: .10, valueSize: 104 });
  const k = rise(t, 1.1, 1.5);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    fitT('في الكود الواحد', CX, 1220, 56, 860, { c: C.ink, font: 'Kufi', w: 800 });
    fitT('مقابل عشرين في الباركود', CX, 1305, 42, 860, { c: C.mut, font: 'Baloo', w: 700 });
    ctx.restore();
  }
  note('الإصدار الأربعون، المستوى L — سبعة آلاف وثمانية وتسعون', t);
});

// ============ 10. Denso's speed design goal + level-H codeword recovery — two stat cards ============
// Wording is source-bound (C1, C2): the speed figure is DENSO WAVE's own design goal for the
// development project ("could also be read more than 10 times faster than other codes"), not a
// universal guarantee; 30 % is the share of CODEWORDS restorable at level H, not of the symbol.
SCENES.push((t) => {
  head('١٠ · السرعة والصلابة', t);
  title('أسرع، وأصلب', t, 262, 78);
  U.statCards([PAD, 372, CW, 1000], [
    { to: 10, fmt: v => Math.round(v) + '×', label: 'هدف دنسو التصميمي', sub: 'قراءة أسرع من الأكواد الأخرى', icon: 'bars', col: C.org },
    { to: 30, fmt: v => Math.round(v) + '%', label: 'من كلمات الكود تُستعاد', sub: 'تصحيح الأخطاء، المستوى H', icon: 'check', col: C.green },
  ], t, { lang: 'ar', t0: .10, step: .16, cols: 1, valueSize: 150 });
  note('هدف تصميمي معلن، وليس ضمانًا عامًّا', t);
});

// ============ 11. 1992 -> 1994 -> 1997 on a rule ============
SCENES.push((t) => {
  head('١١ · الزمن', t);
  title('من الطلب إلى المعيار', t, 262, 78);
  const tk = ent(t, .02);
  ctx.save(); ctx.globalAlpha *= tk; card(PAD, 372, CW, 1000, { r: 32, fill: '#fff' }); ctx.restore();
  U.timelineDots([PAD, 372, CW, 1000], [
    { at: .04, label: '١٩٩٢', sub: 'الطلب من الخطّ' },
    { at: .45, label: '١٩٩٤', sub: 'الكود', col: C.org },
    { at: .88, label: '١٩٩٧', sub: 'معيار AIM', up: false, col: C.blue },
  ], t, { lang: 'ar', t0: .10, step: .28, markAt: 1.05 });
  note('١٩٩٢ الطلب، ١٩٩٤ الكود، ١٩٩٧ معيار AIM', t);
});

// ============ 12. a standard — cursor picks it, bar fills ============
SCENES.push((t) => {
  head('١٢ · المعيار', t);
  title('معيارٌ عالميّ', t, 262, 78);
  U.planPicker([PAD, 372, CW, 1000], [
    { name: 'AIM', price: '1997', per: 'معيار صناعيّ', feats: ['مواصفة الرمز', 'مصنّعو الماسحات'] },
    { name: 'ISO / IEC', price: '18004', per: 'معيار دوليّ', feats: ['مواصفة عالمية', 'كلّ قارئ'], best: true },
  ], t, { lang: 'ar', url: 'moayasat.denso.local/qr', clickAt: 1.15, doneAt: 1.5, barLabel: 'اعتُمد عالميًّا' });
  note('AIM سنة ١٩٩٧، ثم ISO/IEC 18004', t);
});

// ============ 13. the square draws itself ============
SCENES.push((t) => {
  head('١٣ · اليوم', t);
  title('مربّع صغير، قرأه العالم', t, 262, 74);
  const N = 21, u = 32, ox = CX - N * u / 2, oy = 440;
  const rnd = prng(1994);
  for (let i = 0; i < N; i++) for (let j = 0; j < N; j++) {
    const inFinder = (i < 7 && j < 7) || (i > N - 8 && j < 7) || (i < 7 && j > N - 8);
    if (inFinder || rnd() <= .48) continue;
    const k = M.stagger(i + j, t, { t0: .08, step: .022, dur: .3 });
    if (k <= 0) continue;
    ctx.save(); ctx.globalAlpha = Math.min(1, k); ctx.fillStyle = C.ink;
    ctx.fillRect(ox + i * u, oy + j * u, u - 1, u - 1);
    ctx.restore();
  }
  [[0, 0], [N - 7, 0], [0, N - 7]].forEach(([i, j], idx) => finder(ox + i * u, oy + j * u, u, pop(t, .08 + idx * .1, .5 + idx * .1), C.ink));
  if (t > .85) {
    const sy = oy + (N * u) * E.io(seg(t, .85, 2.0));
    ctx.save();
    const g = ctx.createLinearGradient(0, sy - 60, 0, sy + 8);
    g.addColorStop(0, 'rgba(246,130,31,0)'); g.addColorStop(1, 'rgba(246,130,31,.45)');
    ctx.fillStyle = g; ctx.fillRect(ox, sy - 60, N * u, 64);
    ctx.strokeStyle = C.org; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(ox - 18, sy); ctx.lineTo(ox + N * u + 18, sy); ctx.stroke();
    ctx.restore();
  }
  const k = rise(t, 1.3, 1.7);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    fitT('وُلد لوسم قطع السيارات', CX, 1210, 48, 860, { c: C.mut, font: 'Baloo', w: 700 });
    ctx.restore();
  }
  note('دنسو ويف — ١٩٩٤، لوسم قطع السيارات', t);
});
