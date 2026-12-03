// "How a vaccine trains the immune system" — 14 short beats, ~3 s each.
// Self-contained: every mark is a canvas primitive from src/clean.js, no rasters,
// no clip art. Nothing here is scaled up from a small image.
const SCENES = [];
const MUT = '#8b93a7';
const TEAL = '#0f9488';
const TEALD = '#0f766e';
const VIR = '#8b5cf6';
const VIRD = '#6d3fc4';
const ORG = '#b45309';

// ---------- text ----------
function fitT(s, x, y, size, maxW, o = {}) {
  let z = size;
  while (z > 15 && tw_(s, z, o.font || 'Baloo', o.w || 700) > maxW) z -= 2;
  return T(s, x, y, Object.assign({}, o, { size: z }));
}
function headerText(s, t) {
  const k = rise(t, 0, .26);
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 20);
  chip(540, 168, s, '#fff', C.ink, { size: 32 });
  ctx.restore();
}
function title(s, t, y = 300, size = 56) {
  const k = rise(t, 0, .30);
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 24);
  fitT(s, 540, y, size, 940, { c: C.ink, font: 'Baloo', w: 800 });
  ctx.restore();
}
function label(s, x, y, col = MUT, size = 38) {
  const k = rise(y / 1000, 0, .001);
  fitT(s, x, y, size, 640, { c: col, w: 700, alpha: k });
}
function foot(s, t, a = .3, y = 1252) {
  const k = rise(t, a, a + .35);
  if (k <= 0 || !s) return;
  ctx.save(); ctx.globalAlpha *= k;
  fitT(s, 540, y, 27, 880, { c: '#98a1b4', w: 600 });
  ctx.restore();
}

// ---------- marks ----------
function arrow(x0, y0, x1, y1, col = '#e2661d', lw = 9, head = 24) {
  ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw;
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  const g = Math.atan2(y1 - y0, x1 - x0);
  ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1 - Math.cos(g) * head * .8, y1 - Math.sin(g) * head * .8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x1, y1);
  ctx.lineTo(x1 - Math.cos(g - .45) * head, y1 - Math.sin(g - .45) * head);
  ctx.lineTo(x1 - Math.cos(g + .45) * head, y1 - Math.sin(g + .45) * head);
  ctx.closePath(); ctx.fill(); ctx.restore();
}
// the virus: a body with spike proteins, drawn from arcs only
function virus(x, y, r, t, a = 1, fill = '#b794f6', stroke = '#9f7aea') {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(Math.sin(t * .6) * .06);
  ctx.strokeStyle = stroke; ctx.lineWidth = Math.max(3, r * .075); ctx.lineCap = 'round';
  for (let i = 0; i < 16; i++) {
    const g = i * Math.PI / 8;
    ctx.beginPath(); ctx.moveTo(Math.cos(g) * r * .96, Math.sin(g) * r * .96); ctx.lineTo(Math.cos(g) * r * 1.22, Math.sin(g) * r * 1.22); ctx.stroke();
    ctx.beginPath(); ctx.arc(Math.cos(g) * r * 1.22, Math.sin(g) * r * 1.22, r * .085, 0, 7); ctx.fillStyle = stroke; ctx.fill();
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = fill; ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.45)';
  [[-.35, -.3, .2], [.32, .1, .14], [-.1, .42, .12]].forEach(([dx, dy, rr2]) => {
    ctx.beginPath(); ctx.arc(dx * r, dy * r, rr2 * r, 0, 7); ctx.fill();
  });
  ctx.restore();
}
// the antigen: one piece of the pathogen, a notched shard
function antigen(x, y, s, rot, a = 1, col = '#f0a24a') {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, -56); ctx.lineTo(30, -34); ctx.lineTo(24, -6); ctx.lineTo(38, 22);
  ctx.lineTo(10, 46); ctx.lineTo(-16, 34); ctx.lineTo(-32, 46); ctx.lineTo(-28, 6);
  ctx.lineTo(-38, -22); ctx.lineTo(-16, -40); ctx.closePath();
  ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = '#c2410c'; ctx.lineWidth = 3; ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.4)';
  ctx.beginPath(); ctx.arc(-8, -16, 9, 0, 7); ctx.fill();
  ctx.restore();
}
// the antibody: a Y built to grab one antigen
function antibody(x, y, s, rot, a = 1, col = TEAL) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.strokeStyle = col; ctx.lineWidth = 11; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, 46); ctx.lineTo(0, 0); ctx.lineTo(-30, -40); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(30, -40); ctx.stroke();
  ctx.fillStyle = col;
  ctx.beginPath(); ctx.arc(-30, -40, 9, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(30, -40, 9, 0, 7); ctx.fill();
  ctx.restore();
}
// a dendritic cell: a body with tentacles reaching out
function dendritic(x, y, r, t, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.strokeStyle = '#8fb6d8'; ctx.lineWidth = 9; ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const g = i * Math.PI / 6 + Math.sin(t * .8 + i) * .06;
    ctx.beginPath(); ctx.moveTo(Math.cos(g) * r * .85, Math.sin(g) * r * .85);
    ctx.quadraticCurveTo(Math.cos(g + .3) * r * 1.25, Math.sin(g + .3) * r * 1.25,
      Math.cos(g) * r * 1.5, Math.sin(g) * r * 1.5);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = '#d8ecff'; ctx.fill();
  ctx.strokeStyle = '#6aa6dd'; ctx.lineWidth = 7; ctx.stroke();
  ctx.restore();
}
// a lymph node: a bean shape
function bean(x, y, w, h, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(-.16);
  ctx.beginPath();
  ctx.moveTo(-w / 2, 0);
  ctx.bezierCurveTo(-w / 2, -h / 2, w / 2, -h / 2, w / 2, -h * .06);
  ctx.bezierCurveTo(w / 2, h * .52, -w / 2, h * .52, -w / 2, 0);
  ctx.closePath();
  ctx.fillStyle = '#f1f6fd'; ctx.fill();
  ctx.strokeStyle = '#b9cde4'; ctx.lineWidth = 7; ctx.stroke();
  ctx.restore();
}
function bCell(x, y, r, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = '#e6f6f4'; ctx.fill();
  ctx.strokeStyle = TEAL; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = 'rgba(15,148,136,.45)';
  [[-.3, -.24], [.28, -.18], [.02, .3]].forEach(([dx, dy]) => {
    ctx.beginPath(); ctx.arc(dx * r, dy * r, r * .2, 0, 7); ctx.fill();
  });
  ctx.restore();
}
function tCell(x, y, r, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = '#fff4e8'; ctx.fill();
  ctx.strokeStyle = '#e2661d'; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = 'rgba(226,102,29,.5)';
  for (let i = 0; i < 5; i++) {
    const g = i * Math.PI * 2 / 5;
    ctx.beginPath(); ctx.arc(Math.cos(g) * r * .34, Math.sin(g) * r * .34, r * .13, 0, 7); ctx.fill();
  }
  ctx.restore();
}
function memCell(x, y, r, a = 1, ghost = false) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7);
  ctx.fillStyle = ghost ? 'rgba(15,118,110,.06)' : '#e6f6f4'; ctx.fill();
  ctx.strokeStyle = ghost ? 'rgba(15,118,110,.35)' : TEAL;
  ctx.lineWidth = ghost ? 4 : 6;
  if (ghost) ctx.setLineDash([10, 10]);
  ctx.stroke(); ctx.setLineDash([]);
  if (!ghost) {
    ctx.strokeStyle = TEALD; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.arc(0, 0, r * .48, .5, 5.4); ctx.stroke();
  }
  ctx.restore();
}
function bgCard(t, y = 430, h = 880) {
  card(150, y, 780, h, { r: 40, alpha: rise(t, 0, .28) });
}

// ---------- 1. the immune system has to learn a virus ----------
SCENES.push((t, D) => {
  headerText('Vaccines', t);
  title('Your body has to learn the virus', t, 300, 52);
  bgCard(t);
  const k = pop(t, .05, .5);
  ctx.save(); ctx.translate(540, 760); ctx.scale(k, k); ctx.translate(-540, -760);
  virus(540, 740, 150, t, 1);
  ctx.restore();
  const lk = rise(t, .45, .8);
  if (lk > 0) { ctx.save(); ctx.globalAlpha *= lk; fitT('a virus it has never met', 540, 990, 40, 620, { c: VIRD, w: 800 }); ctx.restore(); }
  foot('day one, before any vaccine', t, .6);
});

// ---------- 2. a vaccine is that lesson: a harmless piece ----------
SCENES.push((t, D) => {
  headerText('The lesson', t);
  title('The lesson is a harmless piece', t, 300, 52);
  bgCard(t);
  const vk = rise(t, .03, .4);
  ctx.save(); ctx.globalAlpha *= vk;
  rr(300, 600, 130, 300, 26); ctx.fillStyle = '#eaf3fc'; ctx.fill();
  ctx.strokeStyle = '#9dc0e0'; ctx.lineWidth = 6; rr(300, 600, 130, 300, 26); ctx.stroke();
  rr(290, 560, 150, 56, 16); ctx.fillStyle = '#c8dcef'; ctx.fill();
  ctx.fillStyle = '#bcd4ea'; ctx.fillRect(296, 700, 138, 190);
  ctx.restore();
  const u = E.out(seg(t, .35, 1.05));
  if (u > 0) {
    antigen(lerp(560, 660, u), 740, 3.0, .3 + t * .2, u);
    arrow(450, 740, 596, 740, '#c8d3e2', 7, 20);
  }
  const lk = rise(t, .8, 1.15);
  if (lk > 0) { ctx.save(); ctx.globalAlpha *= lk; fitT('one piece, not the whole pathogen', 660, 940, 34, 520, { c: ORG, w: 800 }); ctx.restore(); }
  foot('the rest of the pathogen is not in the vial', t, 1.0);
});

// ---------- 3. that piece is called an antigen ----------
SCENES.push((t, D) => {
  headerText('The antigen', t);
  title('The piece has a name', t, 300, 54);
  bgCard(t);
  const k = pop(t, .05, .5);
  ctx.save(); ctx.translate(540, 720); ctx.scale(k, k); ctx.translate(-540, -720);
  antigen(540, 720, 3.4, .3 + t * .18, 1);
  ctx.restore();
  const lk = rise(t, .4, .75);
  if (lk > 0) {
    ctx.save(); ctx.globalAlpha *= lk;
    fitT('antigen', 540, 900, 56, 460, { c: ORG, w: 800 });
    fitT('the part the immune system learns to recognise', 540, 975, 32, 660, { c: MUT, w: 600 });
    ctx.restore();
  }
  foot('a protein fragment on the surface of the pathogen', t, .7);
});

// ---------- 4. it cannot cause the disease ----------
SCENES.push((t, D) => {
  headerText('Safe by design', t);
  title('It cannot cause the disease', t, 300, 52);
  bgCard(t);
  const rk = seg(t, .05, .45);
  ctx.save(); ctx.globalAlpha *= rk;
  ctx.beginPath(); ctx.arc(540, 740, 158, 0, 7);
  ctx.fillStyle = '#e8f7ee'; ctx.fill();
  ctx.strokeStyle = C.green; ctx.lineWidth = 9; ctx.stroke();
  ctx.restore();
  antigen(540, 740, 2.4, .3, rk);
  const xk = seg(t, .6, 1.05);
  if (xk > 0) {
    ctx.save(); ctx.globalAlpha *= xk;
    virus(790, 1000, 46, t, .5, '#f0c9c4', '#d9a29b');
    ctx.strokeStyle = C.red; ctx.lineWidth = 12; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(742, 952); ctx.lineTo(838, 1048); ctx.stroke();
    fitT('the disease', 790, 1090, 28, 300, { c: '#a2544f', w: 700, alpha: xk });
    ctx.restore();
  }
  const lk = rise(t, .35, .7);
  if (lk > 0) { ctx.save(); ctx.globalAlpha *= lk; fitT('a fragment, not an infection', 540, 975, 38, 620, { c: C.green, w: 800 }); ctx.restore(); }
  foot('the immune system still learns the shape', t, .9, 1252);
});

// ---------- 5. immune cells pick it up ----------
SCENES.push((t, D) => {
  headerText('Step 2', t);
  title('An immune cell picks it up', t, 300, 52);
  bgCard(t);
  dendritic(540, 720, 150, t, seg(t, .03, .4));
  for (let i = 0; i < 4; i++) {
    const u = E.out(seg(t, .25 + i * .16, 1.0 + i * .16));
    if (u <= 0) continue;
    const g = -.5 + i * .5;
    antigen(540 + Math.cos(g) * lerp(340, 152, u), 720 + Math.sin(g) * lerp(320, 132, u), 1.3, .4 + i, u);
  }
  const lk = rise(t, .5, .85);
  if (lk > 0) { ctx.save(); ctx.globalAlpha *= lk; fitT('it swallows the antigen', 540, 990, 38, 640, { c: '#2f6f9e', w: 800 }); ctx.restore(); }
  foot('the cell that starts the whole response', t, .7);
});

// ---------- 6. and carries it to a lymph node ----------
SCENES.push((t, D) => {
  headerText('The lymph node', t);
  title('Carried to a lymph node', t, 300, 52);
  bgCard(t);
  const vk = seg(t, .03, .4);
  ctx.save(); ctx.globalAlpha *= vk;
  ctx.strokeStyle = '#cfe0f2'; ctx.lineWidth = 56; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(230, 640); ctx.quadraticCurveTo(380, 700, 470, 786); ctx.stroke();
  ctx.strokeStyle = '#eaf3fc'; ctx.lineWidth = 38;
  ctx.beginPath(); ctx.moveTo(230, 640); ctx.quadraticCurveTo(380, 700, 470, 786); ctx.stroke();
  ctx.restore();
  bean(700, 760, 430, 300, seg(t, .2, .7));
  const u = E.out(seg(t, .25, 1.5));
  const px = lerp(250, 520, u), py = lerp(654, 792, u) - Math.sin(u * Math.PI) * 24;
  ctx.save();
  ctx.beginPath(); ctx.arc(px, py, 42, 0, 7); ctx.fillStyle = '#d8ecff'; ctx.fill();
  ctx.strokeStyle = '#6aa6dd'; ctx.lineWidth = 6; ctx.stroke();
  antigen(px + 2, py - 4, .85, t, 1);
  ctx.restore();
  const lk = rise(t, .8, 1.15);
  if (lk > 0) { ctx.save(); ctx.globalAlpha *= lk; fitT('where the response is organised', 540, 1010, 34, 640, { c: MUT, w: 700 }); ctx.restore(); }
  foot('lymph nodes sit along the vessels', t, 1.0);
});

// ---------- 7. B cells and T cells are already waiting ----------
SCENES.push((t, D) => {
  headerText('Waiting there', t);
  title('The node is never empty', t, 300, 52);
  bgCard(t);
  bean(540, 720, 760, 400, seg(t, .03, .4));
  [[400, 680], [680, 672], [730, 764], [470, 748]].forEach(([x, y], i) => {
    const a = seg(t, .25 + i * .1, .6 + i * .1); if (a <= 0) return;
    bCell(x, y + Math.sin(t * 1.8 + x) * 4, 50, a);
  });
  [[590, 660], [560, 790]].forEach(([x, y], i) => {
    const a = seg(t, .55 + i * .12, .9 + i * .12); if (a <= 0) return;
    tCell(x, y + Math.sin(t * 1.6 + y) * 4, 42, a);
  });
  const lk = rise(t, .95, 1.3);
  if (lk > 0) {
    ctx.save(); ctx.globalAlpha *= lk;
    bCell(300, 1010, 34, 1); fitT('B cell', 356, 1016, 34, 200, { c: TEALD, w: 800, align: 'left' });
    tCell(660, 1010, 30, 1); fitT('T cell', 712, 1016, 34, 200, { c: '#a8460c', w: 800, align: 'left' });
    ctx.restore();
  }
  foot('both were there before the vaccine', t, 1.2);
});

// ---------- 8. B cells make antibodies ----------
SCENES.push((t, D) => {
  headerText('Step 3', t);
  title('B cells make antibodies', t, 300, 52);
  bgCard(t);
  bCell(330, 740, 96, seg(t, .03, .35));
  fitT('B cell', 330, 880, 36, 300, { c: TEALD, w: 800, alpha: seg(t, .1, .4) });
  for (let i = 0; i < 3; i++) {
    const d = .3 + i * .2, a = seg(t, d, d + .4);
    if (a <= 0) continue;
    const u = E.out(seg(t, d, d + .7));
    antibody(lerp(470, 660, u), 700 + i * 70 - 70, 1.35, -Math.PI / 2 + (i - 1) * .22, a, TEAL);
  }
  const lk = rise(t, .9, 1.25);
  if (lk > 0) {
    ctx.save(); ctx.globalAlpha *= lk;
    fitT('each one is a shape', 700, 900, 32, 380, { c: TEALD, w: 700 });
    fitT('built to grab one antigen', 700, 946, 30, 380, { c: MUT, w: 600 });
    ctx.restore();
  }
  foot('not a poison, not a chemical attack', t, 1.0);
});

// ---------- 9. that lock onto that antigen ----------
SCENES.push((t, D) => {
  headerText('Step 3', t);
  title('Antibodies lock on', t, 300, 54);
  bgCard(t);
  const cx = 540, cy = 760, r = 250;
  const gk = seg(t, .03, .4);
  ctx.save(); ctx.globalAlpha *= gk;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fillStyle = '#f8fbff'; ctx.fill();
  ctx.strokeStyle = '#dbe3ee'; ctx.lineWidth = 6; ctx.stroke();
  ctx.restore();
  const ap = seg(t, .15, .55);
  antigen(cx - 100, cy, 3.6, .3, ap);
  const cl = E.out(seg(t, .4, 1.0));
  antibody(cx + lerp(160, 96, cl), cy + 6, 1.9, -Math.PI / 2, ap, TEAL);
  const lk = rise(t, .85, 1.2);
  if (lk > 0) {
    ctx.save(); ctx.globalAlpha *= lk;
    fitT('antigen', cx - 100, cy - r + 46, 32, 220, { c: ORG, w: 800 });
    fitT('antibody', cx + 104, cy - r + 46, 32, 240, { c: TEALD, w: 800 });
    fitT('a shape match, like a key in a lock', cx, cy + r - 30, 30, 420, { c: MUT, w: 600 });
    ctx.restore();
  }
  foot('the antibody fits the antigen and holds it', t, .9);
});

// ---------- 10. T cells destroy the infected cell ----------
SCENES.push((t, D) => {
  headerText('Killers', t);
  title('T cells destroy the infected cell', t, 300, 50);
  bgCard(t);
  tCell(300, 720, 96, seg(t, .03, .4));
  fitT('killer T cell', 300, 872, 32, 340, { c: '#a8460c', w: 800, alpha: seg(t, .1, .4) });
  const ak = seg(t, .3, .7);
  if (ak > 0) { ctx.save(); ctx.globalAlpha *= ak; arrow(430, 720, 600, 720, '#e2661d', 10, 26); ctx.restore(); }
  const ix = 790, iy = 720, ir = 104;
  ctx.save(); ctx.globalAlpha *= seg(t, .25, .65);
  ctx.beginPath(); ctx.arc(ix, iy, ir, 0, 7); ctx.fillStyle = '#f3ecff'; ctx.fill();
  ctx.strokeStyle = '#9b7ae0'; ctx.lineWidth = 7; ctx.stroke();
  ctx.fillStyle = 'rgba(139,92,246,.45)';
  [[-32, -22], [20, -36], [34, 24], [-20, 36]].forEach(([dx, dy]) => {
    ctx.beginPath(); ctx.arc(ix + dx, iy + dy, 13, 0, 7); ctx.fill();
  });
  virus(ix, iy, 32, t, .8, '#b794f6', '#9f7aea');
  ctx.restore();
  fitT('infected cell', ix, iy + ir + 34, 32, 340, { c: MUT, w: 700, alpha: seg(t, .4, .8) });
  foot('antibodies cannot reach inside a cell', t, .8);
});

// ---------- 11. some of them stay as memory cells ----------
SCENES.push((t, D) => {
  headerText('Memory', t);
  title('Some of them stay behind', t, 300, 52);
  bgCard(t);
  const pos = [[-160, -60], [160, -60], [0, 96]];
  pos.forEach(([dx, dy], i) => memCell(540 + dx + 40, 740 + dy - 30, 62, seg(t, .45 + i * .1, .8 + i * .1) * .45, true));
  pos.forEach(([dx, dy], i) => memCell(540 + dx, 740 + dy, 62, seg(t, .05 + i * .13, .45 + i * .13), false));
  const lk = rise(t, .75, 1.1);
  if (lk > 0) { ctx.save(); ctx.globalAlpha *= lk; fitT('they remember the shape', 540, 1010, 38, 640, { c: TEALD, w: 800 }); ctx.restore(); }
  foot('for years, without seeing the virus again', t, 1.0);
});

// ---------- 12. if the real virus arrives ----------
SCENES.push((t, D) => {
  headerText('Second exposure', t);
  title('If the real virus arrives', t, 300, 52);
  bgCard(t);
  const g = E.out(seg(t, .03, .8));
  const vx = lerp(240, 500, g), vy = 740;
  ctx.save(); ctx.globalAlpha *= seg(t, .05, .4) * .55;
  ctx.strokeStyle = '#c9b8f2'; ctx.lineWidth = 7; ctx.setLineDash([14, 16]); ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(190, vy); ctx.lineTo(vx - 140, vy); ctx.stroke();
  ctx.restore();
  virus(vx, vy, 120, t, seg(t, .03, .3));
  fitT('the real virus', 500, 930, 36, 400, { c: VIRD, w: 800, alpha: seg(t, .3, .7) });
  foot('no lesson needed this time', t, .9);
});

// ---------- 13. antibodies are already waiting ----------
SCENES.push((t, D) => {
  headerText('Second exposure', t);
  title('Antibodies are already waiting', t, 300, 50);
  bgCard(t);
  const vx = 430, vy = 730;
  virus(vx, vy, 112, t, seg(t, .02, .28));
  [[-2.4, 0], [-1.57, .1], [-.75, .2], [-.2, .3]].forEach(([ang, dl]) => {
    const a2 = seg(t, .12 + dl, .5 + dl);
    if (a2 <= 0) return;
    const d = lerp(400, 178, a2);
    antibody(vx + Math.cos(ang) * d, vy + Math.sin(ang) * d, 1.1, Math.atan2(-Math.cos(ang), Math.sin(ang)), a2, TEAL);
  });
  const rk = rise(t, .5, .85);
  if (rk > 0) {
    ctx.save(); ctx.globalAlpha *= rk;
    chip(540, 950, 'ready before you feel sick', TEALD, '#e6f6f4', { size: 40 });
    ctx.restore();
  }
  foot('the second response is much faster', t, .8, 1040);
});

// ---------- 14. so the second time, you do not get sick ----------
SCENES.push((t, D) => {
  headerText('Why it works', t);
  title('The second response is faster', t, 300, 50);
  bgCard(t);
  const X0 = 250, X1 = 900, Y0 = 1060, Y1 = 560, UD = .46;
  const px = u => X0 + u * (X1 - X0);
  const primary = u => 52 * (1 - Math.exp(-u * 13)) * Math.exp(-u * 1.55);
  const base = primary(UD);
  const sh = x => (1 - Math.exp(-x * 14)) * Math.exp(-x * 2.2);
  let shMax = 0; for (let i = 0; i <= 200; i++) shMax = Math.max(shMax, sh(i / 200));
  const boost = u => base + (100 - base) * sh(Math.max(0, u - UD)) / shMax;
  const Y = v => Y0 - (v / 100) * (Y0 - Y1);
  ctx.save(); ctx.globalAlpha *= seg(t, .02, .28);
  ctx.strokeStyle = '#aab5c8'; ctx.lineWidth = 4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1 + 26, Y0); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0, Y1 - 16); ctx.stroke();
  fitT('time', X1 + 20, Y0 + 40, 30, 160, { align: 'right', c: '#5d6b82', w: 700 });
  fitT('antibody level', X0 + 6, Y1 - 42, 30, 420, { align: 'left', c: '#5d6b82', w: 700 });
  ctx.restore();
  ctx.save(); ctx.globalAlpha *= .55; ctx.beginPath();
  for (let i = 0; i <= 60; i++) { const u = i / 60, x = px(u), y = Y(primary(u)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
  ctx.lineWidth = 10; ctx.strokeStyle = '#8fa6c4'; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.globalAlpha *= .8;
  fitT('first exposure', px(.14), Y(primary(.14)) - 36, 30, 340, { align: 'left', c: '#57657c', w: 800 });
  ctx.restore();
  const gb = seg(t, .2, 1.15);
  if (gb > 0) {
    ctx.save(); ctx.beginPath();
    for (let i = 0; i <= 60; i++) { const u = UD + (1 - UD) * i / 60; if (i / 60 > gb) break; const x = px(u), y = Y(boost(u)); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.lineWidth = 10; ctx.strokeStyle = C.org; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.stroke();
    ctx.restore();
    ctx.save(); ctx.globalAlpha *= seg(t, .5, .8);
    fitT('after the vaccine', X1 + 16, Y(boost(.70)) - 50, 32, 340, { align: 'right', c: C.orgD, w: 800 });
    ctx.restore();
  }
  foot('schematic, not to scale: the shape of a memory response', t, .9, 1136);
  foot('Sources: CDC, Understanding How Vaccines Work · NCBI Bookshelf, Immunobiology', t, 1.05, 1184);
});
