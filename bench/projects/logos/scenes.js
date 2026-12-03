// "Four real logos" — every mark is a downloaded PNG from Wikimedia Commons, drawn
// through canvas Image(); nothing on screen is type standing in for a logo.
// The licence wording lives in one place (LIC1 + LIC2) and is the only claim made about
// these files: where the file came from, whose mark it is, and that it is shown for
// identification. No licence is ever asserted for a brand logo.
const SCENES = [];
const MUT = '#4b5563';
const INK = C.ink;
const BRANDS = [
  { key: 'cf', name: 'Cloudflare', file: 'Cloudflare_Logo.svg' },
  { key: 'notion', name: 'Notion', file: 'Notion-logo.svg' },
  { key: 'figma', name: 'Figma', file: 'Figma-logo.svg' },
  { key: 'vscode', name: 'VS Code', file: 'Visual_Studio_Code_1.35_icon.svg' },
];
const LIC1 = 'file from Wikimedia Commons, trademark of its owner,';
const LIC2 = 'shown for identification';

function fitT(s, x, y, size, maxW, o = {}) {
  let z = size;
  while (z > 16 && tw_(s, z, o.font || 'Baloo', o.w || 700) > maxW) z -= 2;
  return T(s, x, y, Object.assign({}, o, { size: z }));
}
function header(sc, t) {
  const k = rise(t, 0, .26);
  if (k <= 0 || !sc.header) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 22);
  chip(540, 168, sc.header, '#fff', INK, { size: 32 });
  ctx.restore();
}
function title(s, t, y, size, o = {}) {
  const k = rise(t, 0, .30);
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 26);
  fitT(s, 540, y, size, 950, Object.assign({ c: INK, font: 'Baloo', w: 800 }, o));
  ctx.restore();
}
function divider(x0, x1, y, col = '#e6eaf4', lw = 3) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
  ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.restore();
}
// the licence sentence: two centred lines, so it stays readable at phone size
function licBlock(t, y, at, size = 30) {
  const k = rise(t, at, at + .4);
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k * .97;
  fitT(LIC1, 540, y, size, 950, { c: INK, w: 800 });
  fitT(LIC2, 540, y + size + 14, size, 950, { c: MUT, w: 700 });
  ctx.restore();
}
function srcChip(t, y, at, s = 'commons.wikimedia.org · upload.wikimedia.org') {
  const k = rise(t, at, at + .4);
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k;
  chip(540, y, s, '#5d6b82', 'rgba(255,255,255,.94)', { size: 27 });
  ctx.restore();
}
// the downloaded file, fitted inside a box and centred there (aspect preserved)
function logoIn(key, bx, by, bw, bh, a = 1) {
  const im = IMG[key]; if (!im || !im.width) return false;
  const s = Math.min(bw / im.width, bh / im.height);
  const w = im.width * s, h = im.height * s;
  ctx.save(); ctx.globalAlpha *= a;
  ctx.drawImage(im, bx + (bw - w) / 2, by + (bh - h) / 2, w, h);
  ctx.restore();
  return true;
}
// one tile: the mark, its name, and the two short source lines (no licence claim)
function tile(b, x, y, w, h, t, at) {
  const k = pop(t, at, at + .5); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= Math.min(1, k);
  ctx.translate(0, (1 - E.out(Math.min(1, k))) * 26);
  card(x, y, w, h, { r: 34 });
  logoIn(b.key, x + 44, y + 36, w - 88, h - 224);
  fitT(b.name, x + w / 2, y + h - 106, 46, w - 56, { c: INK, w: 800 });
  fitT('Wikimedia Commons', x + w / 2, y + h - 60, 27, w - 56, { c: INK, w: 800 });
  fitT('trademark of its owner', x + w / 2, y + h - 28, 23, w - 56, { c: MUT, w: 700 });
  ctx.restore();
}

// ---------- 1. hook: the four marks, big ----------
SCENES.push((t, D) => {
  header({ header: 'Real files' }, t);
  title('Four real logos', t, 296, 82);
  const kb = rise(t, .35, .75);
  if (kb > 0) { ctx.save(); ctx.globalAlpha *= kb; fitT('downloaded, not drawn', 540, 384, 40, 820, { c: MUT, w: 700 }); ctx.restore(); }
  BRANDS.forEach((b, i) => {
    const x = 80 + (i % 2) * 470, y = 440 + Math.floor(i / 2) * 412;
    const k = pop(t, .6 + i * .4, 1.1 + i * .4); if (k <= 0) return;
    ctx.save(); ctx.translate(540, y + 195); ctx.scale(k, k); ctx.translate(-540, -(y + 195));
    card(x, y, 450, 390, { r: 34 });
    logoIn(b.key, x + 44, y + 40, 362, 196);
    fitT(b.name, x + 225, y + 300, 46, 400, { c: INK, w: 800 });
    ctx.restore();
  });
  licBlock(t, 1296, 2.2, 30);
  srcChip(t, 1400, 2.5);
});

// ---------- 2. the four, named, sourced ----------
SCENES.push((t, D) => {
  header({ header: 'The four' }, t);
  title('Named, and sourced', t, 288, 62);
  BRANDS.forEach((b, i) => tile(b, 80 + (i % 2) * 470, 400 + Math.floor(i / 2) * 418, 450, 400, t, .2 + i * .5));
  licBlock(t, 1296, 2.4, 30);
  srcChip(t, 1400, 2.7);
});

// ---------- 3. receipts: the exact file each mark came from ----------
SCENES.push((t, D) => {
  header({ header: 'Receipts' }, t);
  title('The exact file', t, 288, 62);
  const k = pop(t, .2, .8);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= Math.min(1, k);
    card(80, 400, 920, 826, { r: 40 });
    BRANDS.forEach((b, i) => {
      const y = 510 + i * 184;
      const r = rise(t, .35 + i * .3, .7 + i * .3);
      ctx.save(); ctx.globalAlpha *= r; ctx.translate(0, (1 - r) * 16);
      card(112, y - 34, 92, 92, { r: 22, fill: '#ffffff', shadow: false });
      logoIn(b.key, 120, y - 26, 76, 76);
      fitT(b.name, 226, y, 44, 350, { c: INK, w: 800, align: 'left' });
      fitT(b.file, 226, y + 48, 27, 350, { c: MUT, w: 500, align: 'left' });
      fitT('Wikimedia Commons', 930, y + 2, 30, 300, { c: INK, w: 800, align: 'right' });
      fitT('trademark of its owner', 930, y + 44, 23, 300, { c: MUT, w: 700, align: 'right' });
      divider(226, 930, y + 94);
      ctx.restore();
    });
    ctx.restore();
  }
  licBlock(t, 1286, 1.9, 28);
  srcChip(t, 1390, 2.2, 'source: commons.wikimedia.org');
});

// ---------- 4. close: the artwork and the wording on one screen ----------
SCENES.push((t, D) => {
  header({ header: 'No placeholders' }, t);
  title('No text in a logo slot', t, 296, 64);
  const k = pop(t, .3, .9);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= Math.min(1, k);
    const w = 310, gap = 34, x0 = 540 - (w * 2 + gap) / 2;
    BRANDS.forEach((b, i) => {
      const x = x0 + (i % 2) * (w + gap), y = 448 + Math.floor(i / 2) * (w + gap);
      card(x, y, w, w, { r: 30 });
      logoIn(b.key, x + 36, y + 36, w - 72, w - 72);
    });
    ctx.restore();
  }
  licBlock(t, 1176, .9, 30);
  srcChip(t, 1280, 1.2);
});