// Generic scene types driven by spec.json (CFG.scenes). Each scene: {type, header, ...}. Types: cards, counter, steps, logo.
// For anything custom, write your own scenes.js (see examples/) and use index.html's custom switch (README).
const SCENES = [];
const PAL = [C.blue, '#f6821f', C.purple, C.green, C.red, C.teal];
CFG.scenes.forEach(sp => SCENES.push((t, D) => {
  if (sp.header) { const k = rise(t, .1, .5); if (k > 0) { ctx.save(); ctx.globalAlpha *= k; chip(540, 250, sp.header, '#fff', C.ink, { size: 38 }); ctx.restore(); } }
  const items = sp.items || [];
  if (sp.type === 'cards') {
    const n = items.length, gap = 30, h = Math.min(270, (1100 - gap * (n - 1)) / n), y0 = 360;
    items.forEach((it, i) => {
      const a = (it.at ?? (.3 + i * 1.2)), k = pop(t, a, a + .55); if (k <= 0) return;
      const y = y0 + i * (h + gap); ctx.save(); ctx.translate(540, y + h / 2); ctx.scale(k, k); ctx.translate(-540, -(y + h / 2));
      card(100, y, 880, h, { r: 30 });
      const col = PAL[i % PAL.length]; ctx.beginPath(); ctx.arc(200, y + h / 2, 52, 0, 7); ctx.fillStyle = col; ctx.fill();
      T(it.badge || String(i + 1), 200, y + h / 2 + 4, { size: 64, font: 'Lalezar', c: '#fff', rtl: false });
      if (it.sub) T(it.sub, 620, y + h / 2 - 40, { size: 36, c: C.mut });
      T(it.title, 620, y + h / 2 + (it.sub ? 24 : 0), { size: 54, font: 'Lalezar' });
      if (it.chip && t > (it.chipAt ?? a + 1)) { const c = pop(t, it.chipAt ?? a + 1, (it.chipAt ?? a + 1) + .5); ctx.save(); ctx.translate(620, y + h - 34); ctx.scale(c, c); ctx.translate(-620, -(y + h - 34)); chip(620, y + h - 34, it.chip, '#fff', col, { size: 28 }); ctx.restore(); }
      ctx.restore();
    });
  } else if (sp.type === 'counter') {
    const k = pop(t, .2, .8); ctx.save(); ctx.translate(540, 800); ctx.scale(k, k); ctx.translate(-540, -800);
    card(100, 420, 880, 760, { r: 36 });
    if (sp.label) T(sp.label, 540, 520, { size: 46, c: C.mut });
    const v = Math.round(sp.value * E.out(seg(t, sp.countFrom ?? .6, sp.countTo ?? 2.6)));
    T(v.toLocaleString('en-US') + (sp.suffix || ''), 540, 760, { size: 200, font: 'Lalezar', c: C.org, rtl: false });
    if (sp.unit) T(sp.unit, 540, 920, { size: 64, font: 'Lalezar' });
    if (sp.logo && IMG[sp.logo]) { const im = IMG[sp.logo], h = 110, w = h * im.width / im.height; ctx.drawImage(im, 540 - w / 2, 1010, w, h); }
    ctx.restore();
  } else if (sp.type === 'steps') {
    items.forEach((it, i) => {
      const a = it.at ?? (.3 + i * 1.3), k = rise(t, a, a + .5); if (k <= 0) return;
      const y = 400 + i * 270; ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 30);
      card(100, y, 880, 200, { r: 28 }); T(it.title, 600, y + 100, { size: 52, font: 'Lalezar' });
      ctx.beginPath(); ctx.arc(200, y + 100, 44, 0, 7); ctx.fillStyle = PAL[i % PAL.length]; ctx.fill(); T(String(i + 1), 200, y + 104, { size: 56, font: 'Lalezar', c: '#fff', rtl: false });
      if (i < items.length - 1) { ctx.strokeStyle = C.mut; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(540, y + 210); ctx.lineTo(540, y + 260); ctx.stroke(); }
      ctx.restore();
    });
  } else if (sp.type === 'logo') {
    const k = pop(t, .2, .9); ctx.save(); ctx.translate(540, 800); ctx.scale(k, k); ctx.translate(-540, -800);
    card(120, 520, 840, 560, { r: 40 });
    const im = IMG[sp.logo]; if (im) { const w = 560, h = w * im.height / im.width; ctx.drawImage(im, 540 - w / 2, 800 - h / 2 - 30, w, h); }
    if (sp.title) T(sp.title, 540, 980, { size: 54, font: 'Lalezar' });
    ctx.restore();
  }
}));
