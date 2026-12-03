// "How vaccines train the immune system" — every mark is a canvas primitive:
// no rasters, no clip art, nothing scaled up from a small image.
const SCENES = [];

// ---------- primitives ----------
function fitT(s, x, y, size, maxW, o = {}) {
  let z = size;
  while (z > 18 && tw_(s, z, o.font || 'Baloo', o.w || 700) > maxW) z -= 2;
  return T(s, x, y, Object.assign({}, o, { size: z }));
}
function header(sc, t) {
  const k = rise(t, 0, .26);
  if (k <= 0 || !sc.header) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 24);
  chip(540, 168, sc.header, '#fff', C.ink, { size: 32 });
  ctx.restore();
}
function title(s, t, y, size, o = {}) {
  const k = rise(t, 0, .30);
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 30);
  fitT(s, 540, y, size, 900, Object.assign({ c: C.ink, font: 'Baloo', w: 800 }, o));
  ctx.restore();
}
function chipRow(items, y) {
  const ws = items.map(t => tw_(t, 32) + 44), total = ws.reduce((a, b) => a + b, 0) + 18 * (items.length - 1);
  let x = 540 - total / 2;
  items.forEach((t, i) => { chip(x + ws[i] / 2, y, t, C.ink, 'rgba(255,255,255,.92)', { size: 32 }); x += ws[i] + 18; });
}
// a virus particle: core + spikes with knobs on the tips
function virus(x, y, r, t, a = 1, core = '#8b5cf6', spike = '#6d3fc4', knobs = true) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(t * .12);
  ctx.strokeStyle = spike; ctx.lineWidth = Math.max(4, r * .07); ctx.lineCap = 'round';
  for (let i = 0; i < 12; i++) {
    const g = i * Math.PI / 6, c = Math.cos(g), s = Math.sin(g);
    ctx.beginPath(); ctx.moveTo(c * r * .92, s * r * .92); ctx.lineTo(c * r * 1.28, s * r * 1.28); ctx.stroke();
    if (knobs) { ctx.beginPath(); ctx.arc(c * r * 1.34, s * r * 1.34, r * .12, 0, 7); ctx.fillStyle = spike; ctx.fill(); }
  }
  const g1 = ctx.createRadialGradient(-r * .3, -r * .3, r * .15, 0, 0, r);
  g1.addColorStop(0, '#b79cf7'); g1.addColorStop(1, core);
  ctx.beginPath(); ctx.arc(0, 0, r, 0, 7); ctx.fillStyle = g1; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = Math.max(3, r * .05); ctx.stroke();
  ctx.fillStyle = 'rgba(255,255,255,.5)';
  [[-.34, -.1, .12], [.18, -.28, .1], [.22, .22, .13], [-.1, .3, .09]].forEach(([dx, dy, rr2]) => {
    ctx.beginPath(); ctx.arc(dx * r, dy * r, r * rr2, 0, 7); ctx.fill();
  });
  ctx.restore();
}
// an antibody: Y shape, two arms with tips that click onto a spike
function antibody(x, y, s, rot, a = 1, col = '#14b8a6') {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.strokeStyle = col; ctx.lineWidth = 15; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(0, 62); ctx.lineTo(0, 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 6); ctx.lineTo(-46, -52); ctx.moveTo(0, 6); ctx.lineTo(46, -52); ctx.stroke();
  ctx.fillStyle = col;
  [[-46, -52], [46, -52]].forEach(([px, py]) => { ctx.beginPath(); ctx.arc(px, py, 15, 0, 7); ctx.fill(); });
  ctx.restore();
}
// an antigen: a small faceted shard (the piece the immune system learns)
function antigen(x, y, s, rot, a = 1, col = '#f6821f') {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.rotate(rot); ctx.scale(s, s);
  ctx.beginPath();
  for (let i = 0; i < 6; i++) { const g = i * Math.PI / 3 - Math.PI / 6; const px = Math.cos(g) * 22, py = Math.sin(g) * 22; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.closePath(); ctx.fillStyle = col; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.75)'; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
}
function bCell(x, y, r, a = 1, label = 'B') {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#dbeafe'; ctx.fill();
  ctx.strokeStyle = C.blue; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.arc(x, y, r * .52, 0, 7); ctx.fillStyle = C.blue; ctx.fill();
  T(label, x, y + 2, { size: r * .62, c: '#fff', w: 800, rtl: false });
  ctx.restore();
}
function tCell(x, y, r, a = 1, label = 'T') {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = '#ffe8d1'; ctx.fill();
  ctx.strokeStyle = C.org; ctx.lineWidth = 6; ctx.stroke();
  ctx.fillStyle = C.org;
  for (let i = 0; i < 6; i++) { const g = i * Math.PI / 3 + .3; ctx.beginPath(); ctx.arc(x + Math.cos(g) * r * .5, y + Math.sin(g) * r * .5, r * .14, 0, 7); ctx.fill(); }
  T(label, x, y + 1, { size: r * .6, c: C.orgD, w: 800, rtl: false });
  ctx.restore();
}
function nodeShape(cx, cy, w, h, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.beginPath();
  ctx.moveTo(cx - w / 2, cy);
  ctx.bezierCurveTo(cx - w / 2, cy - h / 2, cx + w / 2, cy - h / 2, cx + w / 2, cy);
  ctx.bezierCurveTo(cx + w / 2, cy + h / 2, cx - w / 2, cy + h / 2, cx - w / 2, cy);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, cy - h / 2, 0, cy + h / 2);
  g.addColorStop(0, '#eef6ff'); g.addColorStop(1, '#dceafa');
  ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = '#a9c6e6'; ctx.lineWidth = 7; ctx.stroke();
  ctx.restore();
}

// ---------- 1. hook: the immune system has to see it first ----------
SCENES.push((t, D) => {
  header({ header: 'Vaccines' }, t);
  title('How vaccines train', t, 268, 62);
  title('your immune system', t, 344, 62, { c: C.org });
  const k = pop(t, 0, .34);
  if (k > 0) {
    ctx.save(); ctx.translate(540, 820); ctx.scale(k, k); ctx.translate(-540, -820);
    card(70, 430, 940, 860, { r: 40 });
    // the threat on the left, the defence that has never met it on the right
    virus(300, 760, 105, t, seg(t, .2, .8));
    fitT('virus', 300, 960, 32, 300, { c: C.mut, w: 700, alpha: seg(t, .6, 1.0) });
    // shield that does not know the shape yet
    const sk = seg(t, .9, 1.5);
    if (sk > 0) {
      ctx.save(); ctx.globalAlpha *= sk;
      ctx.beginPath(); ctx.moveTo(760, 640); ctx.lineTo(880, 686); ctx.lineTo(880, 800);
      ctx.quadraticCurveTo(880, 890, 760, 930); ctx.quadraticCurveTo(640, 890, 640, 800);
      ctx.lineTo(640, 686); ctx.closePath();
      ctx.fillStyle = '#f1f3fa'; ctx.fill(); ctx.strokeStyle = '#c3cade'; ctx.lineWidth = 7; ctx.stroke();
      fitT('?', 760, 790, 96, 200, { c: '#aab2c8', w: 800 });
      fitT('immune system', 760, 960, 30, 300, { c: C.mut, w: 700 });
      ctx.restore();
    }
    // the gap between them: what has not been taught
    const ak = seg(t, 2.0, 2.6);
    if (ak > 0) {
      ctx.save(); ctx.globalAlpha *= ak;
      ctx.setLineDash([16, 14]); ctx.strokeStyle = '#b9c2d8'; ctx.lineWidth = 6; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(452, 760); ctx.lineTo(604, 760); ctx.stroke(); ctx.setLineDash([]);
      chip(528, 690, 'no memory yet', C.red, 'rgba(255,255,255,.95)', { size: 32 });
      ctx.restore();
    }
    ctx.restore();
  }
  chipRow(['blind without training', 'a vaccine is the lesson'], 1352);
});

// ---------- 2. the antigen: harmless piece ----------
SCENES.push((t, D) => {
  header({ header: 'Step 1' }, t);
  title('A harmless piece', t, 290, 60);
  const k = pop(t, 0, .34);
  if (k > 0) {
    ctx.save(); ctx.translate(540, 840); ctx.scale(k, k); ctx.translate(-540, -840);
    card(70, 430, 940, 860, { r: 40 });
    // syringe, top left, pushing antigens across
    const sk = seg(t, .2, .7);
    if (sk > 0) {
      ctx.save(); ctx.globalAlpha *= sk; ctx.translate(0, (1 - sk) * 20);
      ctx.strokeStyle = '#9aa8c2'; ctx.lineWidth = 5; ctx.lineJoin = 'round';
      rr(150, 520, 210, 96, 16); ctx.fillStyle = '#eef2f9'; ctx.fill(); ctx.stroke();
      rr(360, 552, 62, 32, 8); ctx.fillStyle = '#9aa8c2'; ctx.fill();
      ctx.beginPath(); ctx.moveTo(150, 568); ctx.lineTo(96, 568); ctx.stroke();
      rr(96, 520, 54, 96, 12); ctx.fillStyle = C.org; ctx.fill();
      fitT('vaccine', 255, 700, 34, 300, { c: C.mut, w: 700 });
      ctx.restore();
    }
    // the antigen: one labelled shard, then a few of them drifting to the cell
    const ak = seg(t, .8, 1.3);
    if (ak > 0) {
      antigen(520, 640, 1.7, .3, ak);
      ctx.strokeStyle = '#c8cfe2'; ctx.lineWidth = 4; ctx.setLineDash([10, 10]);
      ctx.beginPath(); ctx.moveTo(560, 616); ctx.lineTo(640, 566); ctx.stroke(); ctx.setLineDash([]);
      fitT('antigen', 700, 550, 34, 320, { c: C.orgD, w: 800, alpha: ak });
    }
    for (let i = 0; i < 5; i++) {
      const u = clamp((t - 1.1 - i * .12) / 1.0);
      if (u <= 0) continue;
      antigen(lerp(520, 700, u) + i * 26, lerp(700, 860, u) + (i % 2) * 40, 1.0, .3 + i, seg(t, 1.1 + i * .12, 1.4 + i * .12) * .9);
    }
    // the antigen-presenting cell: a body with dendrites
    const ck = seg(t, 1.6, 2.2);
    if (ck > 0) {
      ctx.save(); ctx.globalAlpha *= ck;
      const cx = 540, cy = 1010;
      ctx.strokeStyle = '#7fb3e8'; ctx.lineWidth = 12; ctx.lineCap = 'round';
      for (let i = 0; i < 9; i++) {
        const g = i * Math.PI * 2 / 9 + .2;
        ctx.beginPath(); ctx.moveTo(cx + Math.cos(g) * 70, cy + Math.sin(g) * 70);
        ctx.quadraticCurveTo(cx + Math.cos(g) * 108, cy + Math.sin(g) * 108, cx + Math.cos(g) * 140, cy + Math.sin(g) * 150);
        ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(cx, cy, 74, 0, 7); ctx.fillStyle = '#d8ecff'; ctx.fill();
      ctx.strokeStyle = '#7fb3e8'; ctx.lineWidth = 8; ctx.stroke();
      // antigen held up on the surface
      antigen(cx + 6, cy - 8, 1.0, .8, ck, '#f6821f');
      fitT('dendritic cell', 540, 1200, 32, 420, { c: '#2f5d80', w: 700 });
      chip(540, 1150 - 34, 'cannot cause the disease', C.green, 'rgba(255,255,255,.95)', { size: 30 });
      ctx.restore();
    }
    ctx.restore();
  }
  chipRow(['a piece, not the whole virus', 'the body still learns the shape'], 1352);
});

// ---------- 3. the lymph node where B and T cells wait ----------
SCENES.push((t, D) => {
  header({ header: 'Step 2' }, t);
  title('Carried to a lymph node', t, 290, 56);
  const k = pop(t, 0, .34);
  if (k > 0) {
    ctx.save(); ctx.translate(540, 840); ctx.scale(k, k); ctx.translate(-540, -840);
    card(70, 430, 940, 880, { r: 40 });
    // the travelling cell, with the antigen on its back
    const tk = seg(t, .2, .6);
    if (tk > 0) {
      const u = E.out(seg(t, .35, 2.3));
      const px = lerp(170, 400, u), py = lerp(560, 690, u);
      ctx.save(); ctx.globalAlpha *= tk;
      ctx.strokeStyle = '#7fb3e8'; ctx.lineWidth = 9; ctx.lineCap = 'round';
      for (let i = 0; i < 7; i++) { const g = i * Math.PI * 2 / 7; ctx.beginPath(); ctx.moveTo(px + Math.cos(g) * 34, py + Math.sin(g) * 34); ctx.lineTo(px + Math.cos(g) * 58, py + Math.sin(g) * 60); ctx.stroke(); }
      ctx.beginPath(); ctx.arc(px, py, 38, 0, 7); ctx.fillStyle = '#d8ecff'; ctx.fill(); ctx.strokeStyle = '#7fb3e8'; ctx.stroke();
      antigen(px, py - 6, .8, t, 1);
      ctx.restore();
    }
    // the node itself
    const nk = seg(t, 1.2, 1.8);
    if (nk > 0) {
      nodeShape(620, 830, 620, 420, nk);
      fitT('lymph node', 620, 560, 32, 400, { c: '#2f5d80', w: 700, alpha: nk });
      // B cells and T cells waiting inside
      const cells = [[500, 760, 'B', 0.0], [590, 720, 'T', .12], [700, 760, 'B', .24], [560, 880, 'T', .36], [680, 880, 'B', .48], [620, 960, 'T', .60]];
      cells.forEach(([x, y, kind, dl], i) => {
        const a = seg(t, 1.8 + dl, 2.2 + dl);
        const bob = Math.sin(t * 1.6 + i) * 5;
        if (kind === 'B') bCell(x, y + bob, 44, a); else tCell(x, y + bob, 44, a);
      });
      // the match: the arriving cell meets one of each
      const mk = seg(t, 2.8, 3.3);
      if (mk > 0) {
        ctx.save(); ctx.globalAlpha *= mk;
        ctx.setLineDash([12, 12]); ctx.strokeStyle = C.org; ctx.lineWidth = 5;
        ctx.beginPath(); ctx.moveTo(452, 700); ctx.lineTo(478, 742); ctx.stroke(); ctx.setLineDash([]);
        chip(620, 1120, 'B and T cells are matched to it', C.ink, 'rgba(255,255,255,.95)', { size: 30 });
        ctx.restore();
      }
    }
    ctx.restore();
  }
  chipRow(['where immune cells meet', 'and get matched'], 1352);
});

// ---------- 4. antibodies lock on; T cells kill infected cells ----------
SCENES.push((t, D) => {
  header({ header: 'Step 3' }, t);
  title('Antibodies, then killers', t, 266, 54);
  const k = pop(t, 0, .34);
  if (k > 0) {
    ctx.save(); ctx.translate(540, 850); ctx.scale(k, k); ctx.translate(-540, -850);
    card(70, 420, 940, 900, { r: 40 });
    // panel A: B cells make antibodies that lock onto the antigen
    const ak = seg(t, .2, .7);
    if (ak > 0) {
      ctx.save(); ctx.globalAlpha *= ak;
      virus(300, 640, 86, t, 1);
      // antibodies fly in and dock
      for (let i = 0; i < 3; i++) {
        const u = E.out(seg(t, .6 + i * .35, 1.5 + i * .35));
        const g = -0.9 + i * .9;
        const dockX = 300 + Math.cos(g) * 108, dockY = 640 + Math.sin(g) * 108;
        const sx = lerp(760, dockX + Math.cos(g) * 46, u), sy = lerp(400 + i * 60, dockY + Math.sin(g) * 46, u);
        antibody(sx, sy, 1.0, Math.atan2(dockY - sy, dockX - sx) + Math.PI / 2, 1, C.teal);
      }
      fitT('antibody', 700, 700, 32, 300, { c: '#0f766e', w: 800, alpha: seg(t, .8, 1.2) });
      fitT('B cell output', 700, 760, 28, 300, { c: C.mut, w: 700, alpha: seg(t, 1.0, 1.4) });
      ctx.restore();
    }
    // divider
    ctx.strokeStyle = '#e7e9f4'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(120, 860); ctx.lineTo(960, 860); ctx.stroke();
    // panel B: T cells help and kill infected cells
    const tk = seg(t, 3.0, 3.5);
    if (tk > 0) {
      ctx.save(); ctx.globalAlpha *= tk;
      // infected cell
      ctx.beginPath(); ctx.arc(700, 1050, 78, 0, 7); ctx.fillStyle = '#f3e8ff'; ctx.fill();
      ctx.strokeStyle = '#b794f6'; ctx.lineWidth = 8; ctx.stroke();
      virus(700, 1050, 34, t, .9, '#b794f6', '#9f7aea', false);
      fitT('infected cell', 700, 1170, 28, 340, { c: C.mut, w: 700 });
      // killer T cell reaching it
      tCell(380, 1050, 62, 1);
      const pu = E.out(seg(t, 3.2, 4.0));
      ctx.strokeStyle = C.org; ctx.lineWidth = 8; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(380 + 66, 1050); ctx.lineTo(lerp(452, 616, pu), 1050); ctx.stroke();
      fitT('killer T cell', 380, 1170, 28, 360, { c: C.orgD, w: 700 });
      if (pu > .8) { icX(700, 1050, .9, 'rgba(239,76,74,.85)'); }
      ctx.restore();
    }
    ctx.restore();
  }
  chipRow(['antibodies block the virus', 'T cells clear infected cells'], 1352);
});

// ---------- 5. memory: the second response ----------
SCENES.push((t, D) => {
  header({ header: 'Memory' }, t);
  title('The second time is different', t, 266, 52);
  const k = pop(t, 0, .34);
  if (k > 0) {
    ctx.save(); ctx.translate(540, 850); ctx.scale(k, k); ctx.translate(-540, -850);
    card(70, 420, 940, 900, { r: 40 });
    const X0 = 150, X1 = 930, Y0 = 1010, Y1 = 560;   // plot box
    // axes
    ctx.strokeStyle = '#d5d9e6'; ctx.lineWidth = 4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X1 + 16, Y0); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X1 + 2, Y0 - 11); ctx.lineTo(X1 + 18, Y0); ctx.lineTo(X1 + 2, Y0 + 11); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(X0, Y0); ctx.lineTo(X0, Y1 - 16); ctx.stroke();
    fitT('antibody level', X0 + 12, Y1 - 44, 28, 360, { align: 'left', c: '#6b7285', w: 700 });
    fitT('time', X1 - 30, Y0 + 40, 28, 160, { align: 'right', c: '#6b7285', w: 700 });
    // primary response: slow and small
    const g1 = E.out(seg(t, .5, 1.9));
    if (g1 > 0) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(X0, Y0);
      const a0 = X0 + 30, a1 = X0 + 300;
      for (let i = 0; i <= 30; i++) {
        const u = i / 30 * g1;
        const y = Y0 - 90 * Math.sin(Math.min(1, u) * Math.PI) * (0.6 + 0.4 * u);
        ctx.lineTo(a0 + (a1 - a0) * u, y);
      }
      ctx.strokeStyle = '#9fb4cf'; ctx.lineWidth = 10; ctx.stroke();
      ctx.restore();
      fitT('first exposure', a0 + 40, Y0 - 150, 28, 300, { align: 'left', c: '#6b7285', w: 700, alpha: g1 });
    }
    // second exposure: the curve that matters
    const mk = seg(t, 1.8, 2.2);
    if (mk > 0) {
      ctx.save(); ctx.globalAlpha *= mk; ctx.setLineDash([12, 12]); ctx.strokeStyle = C.org; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(X0 + 380, Y0); ctx.lineTo(X0 + 380, Y1 + 20); ctx.stroke(); ctx.setLineDash([]);
      fitT('second exposure', X0 + 396, Y1 + 6, 28, 300, { align: 'left', c: C.orgD, w: 800 });
      ctx.restore();
    }
    const g2 = E.out(seg(t, 2.2, 3.4));
    if (g2 > 0) {
      ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(X0 + 380, Y0);
      const b1 = X1 - 20;
      for (let i = 0; i <= 40; i++) {
        const u = i / 40 * g2;
        const y = Y0 - 420 * Math.sin(Math.min(1, u * 1.15) * Math.PI * .92);
        ctx.lineTo(X0 + 380 + (b1 - X0 - 380) * u, y);
      }
      ctx.strokeStyle = C.org; ctx.lineWidth = 12; ctx.stroke();
      if (g2 > .9) {
        ctx.lineTo(b1, Y0); ctx.lineTo(X0 + 380, Y0); ctx.closePath();
        const ag = ctx.createLinearGradient(0, Y1, 0, Y0); ag.addColorStop(0, 'rgba(246,130,31,.30)'); ag.addColorStop(1, 'rgba(246,130,31,0)');
        ctx.fillStyle = ag; ctx.fill();
      }
      ctx.restore();
      fitT('memory response', X1 - 40, Y1 + 60, 30, 380, { align: 'right', c: C.orgD, w: 800, alpha: seg(t, 2.9, 3.4) });
    }
    // the sourced number, stated as a rate not a promise
    const sk = seg(t, 3.6, 4.1);
    if (sk > 0) {
      ctx.save(); ctx.globalAlpha *= sk;
      const w = 760;
      rr(540 - w / 2, 1090, w, 96, 48); ctx.fillStyle = '#fff4e4'; ctx.fill();
      ctx.strokeStyle = C.org; ctx.lineWidth = 4; rr(540 - w / 2, 1090, w, 96, 48); ctx.stroke();
      fitT('2 doses of measles vaccine ≈ 97% effective', 540, 1138, 36, 700, { c: C.orgD, w: 800 });
      fitT('CDC, Measles Vaccination', 540, 1216, 28, 700, { c: '#5f6675', w: 600 });
      ctx.restore();
    }
    ctx.restore();
  }
  const ck = seg(t, 3.9, 4.4);
  if (ck > 0) fitT('Sources: CDC · WHO — how vaccines work', 540, 1352, 30, 900, { c: '#5f6675', w: 700, alpha: ck });
});
