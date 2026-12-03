// "How GPS finds your position" — 14 beats, script in SCRIPT.md.
// Rasters: assets/gps-city.png and assets/gps-street.png — real OpenStreetMap pages,
// captured in headless Chrome (URLs in NOTES.md). Everything else is canvas.
const SCENES = [];
const INK = C.ink, MUT2 = '#5b6478', ORG = '#f6821f', BLU = '#2f6fed', TEA = '#0f9488', RED = '#e0483c';
// ---- layout grid (1080 x 1920 canvas) -----------------------------------------------
// 80 px clear edge, 920 px cards (60 px side margins inside those), headline >= 84,
// key number >= 150, no type below 34 in the body. The caption pill's top edge is
// y = 1514, so the note line sits at 1432 — a 62 px gap, never touching the pill.
const PAD = 80, CW = 920, CX = 540, NOTE_Y = 1432;
// Entrance pre-roll: the first frame of a beat is already its +0.12 s frame, so no beat
// ever opens on an empty or half-faded card. The animation is "started before the cut".
const PRE = .18;
const ent = (t, d = 0) => .90 + .10 * E.out(clamp((t + PRE - d) / .18));

// ---------- type ----------
function fitT(s, x, y, size, maxW, o = {}) {
  let z = size;
  while (z > 26 && tw_(s, z, o.font || 'Baloo', o.w || 800) > maxW) z -= 2;
  return T(s, x, y, Object.assign({}, o, { size: z }));
}
function head(s, t) {
  const k = ent(t); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 10);
  chip(CX, 150, s, '#fff', INK, { size: 34 }); ctx.restore();
}
function title(s, t, y = 262, size = 86, o = {}) {
  const k = ent(t); if (k <= 0) return 0;
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 14);
  const w = fitT(s, CX, y, size, 900, Object.assign({ c: INK, font: 'Baloo', w: 800 }, o));
  ctx.restore(); return w;
}
function note(s, t, y = NOTE_Y, size = 36, c = MUT2, o = {}) {
  const k = ent(t, .06); if (k <= 0) return;
  ctx.save(); ctx.globalAlpha *= k;
  fitT(s, CX, y, size, 860, Object.assign({ c, w: 700 }, o)); ctx.restore();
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

// ---------- a GPS satellite: body, two solar wings, antenna dish ----------------
// 182 px wide at s = 1, so every on-screen satellite clears the 160 px floor.
function sat(x, y, s = 1, a = 1, glow = 0) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  // signal glow behind the body
  if (glow > 0) {
    const g = ctx.createRadialGradient(0, 0, 6, 0, 0, 96);
    g.addColorStop(0, `rgba(246,130,31,${.30 * glow})`); g.addColorStop(1, 'rgba(246,130,31,0)');
    ctx.beginPath(); ctx.arc(0, 0, 96, 0, 7); ctx.fillStyle = g; ctx.fill();
  }
  // two solar wings on booms
  [-1, 1].forEach(d => {
    ctx.strokeStyle = '#8f9ab5'; ctx.lineWidth = 6; ctx.lineCap = 'butt';
    ctx.beginPath(); ctx.moveTo(d * 21, 0); ctx.lineTo(d * 34, 0); ctx.stroke();
    const x0 = d > 0 ? 34 : -90;
    rr(x0, -27, 56, 54, 5); ctx.fillStyle = '#23539f'; ctx.fill();
    ctx.strokeStyle = '#14315e'; ctx.lineWidth = 3; rr(x0, -27, 56, 54, 5); ctx.stroke();
    ctx.strokeStyle = 'rgba(255,255,255,.34)'; ctx.lineWidth = 1.6;
    for (let i = 1; i < 3; i++) { ctx.beginPath(); ctx.moveTo(x0 + (56 / 3) * i, -25); ctx.lineTo(x0 + (56 / 3) * i, 25); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(x0 + 2, 0); ctx.lineTo(x0 + 54, 0); ctx.stroke();
  });
  // bus
  rr(-21, -26, 42, 52, 7); ctx.fillStyle = '#eef1f8'; ctx.fill();
  ctx.strokeStyle = INK; ctx.lineWidth = 4; rr(-21, -26, 42, 52, 7); ctx.stroke();
  ctx.fillStyle = ORG; rr(-13, -12, 26, 24, 4); ctx.fill();
  // dish below the bus, aimed down at the planet
  ctx.beginPath(); ctx.moveTo(0, 26); ctx.lineTo(0, 40); ctx.strokeStyle = '#8f9ab5'; ctx.lineWidth = 5; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 40, 20, .12 * Math.PI, .88 * Math.PI); ctx.strokeStyle = INK; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.arc(0, 40, 20, .12 * Math.PI, .88 * Math.PI);
  ctx.lineTo(-19, 46); ctx.lineTo(19, 46); ctx.closePath(); ctx.fillStyle = '#d7deee'; ctx.fill();
  ctx.restore();
}
// ---------- a phone, big, with a lit screen ------------------------------------
// 112 x 210 at s = 1.
function phone(x, y, s = 1, a = 1, glow = .5) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  if (glow > 0) {
    const g = ctx.createRadialGradient(0, 0, 10, 0, 0, 150);
    g.addColorStop(0, `rgba(47,111,237,${.34 * glow})`); g.addColorStop(1, 'rgba(47,111,237,0)');
    ctx.beginPath(); ctx.arc(0, 0, 150, 0, 7); ctx.fillStyle = g; ctx.fill();
  }
  rr(-56, -105, 112, 210, 22); ctx.fillStyle = '#1d2433'; ctx.fill();
  const scr = ctx.createLinearGradient(0, -96, 0, 96);
  scr.addColorStop(0, '#eaf2ff'); scr.addColorStop(1, '#c9dcff');
  rr(-48, -96, 96, 192, 16); ctx.fillStyle = scr; ctx.fill();
  rr(-18, -101, 36, 8, 4); ctx.fillStyle = '#3a4358'; ctx.fill();
  // the position dot on the lit screen
  dot(0, 4, 12, BLU);
  ring(0, 4, 26, 'rgba(47,111,237,.6)', 4, .85);
  ring(0, 4, 44, 'rgba(47,111,237,.28)', 3, .7);
  ctx.restore();
}
// ---------- flat icons ----------
function icCrystal(x, y, s, c = ORG) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath(); ctx.moveTo(-24, -62); ctx.lineTo(24, -62); ctx.lineTo(24, 22); ctx.lineTo(0, 48); ctx.lineTo(-24, 22); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-24, -34); ctx.lineTo(24, -34); ctx.stroke();
  ctx.strokeStyle = c; ctx.lineWidth = 7; ctx.lineCap = 'round';
  [[-58, 62], [-24, 62], [24, 62], [58, 62]].forEach(([a, b]) => {
    ctx.beginPath(); ctx.moveTo(a, b); ctx.lineTo(a, b + 20); ctx.stroke();
  });
  ctx.restore();
}
function icAntenna(x, y, s, c = TEA) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.strokeStyle = c; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(0, 46); ctx.lineTo(0, -8); ctx.stroke();
  [[-1, .9], [1, .9], [-1, .62], [1, .62]].forEach(([d, k]) => {
    ctx.beginPath(); ctx.arc(0, -8, 70 * k, d > 0 ? -.85 : Math.PI - .85, d > 0 ? .85 : Math.PI + .85); ctx.stroke();
  });
  dot(0, -8, 9, c); ctx.restore();
}
function icChip(x, y, s, c = '#6b7280') {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  rr(-34, -34, 68, 68, 10); ctx.fillStyle = '#eef1f8'; ctx.fill(); ctx.strokeStyle = c; ctx.lineWidth = 5; rr(-34, -34, 68, 68, 10); ctx.stroke();
  ctx.strokeStyle = c; ctx.lineWidth = 5;
  for (let i = -1; i <= 1; i++) {
    ctx.beginPath(); ctx.moveTo(i * 21, -34); ctx.lineTo(i * 21, -52); ctx.moveTo(i * 21, 34); ctx.lineTo(i * 21, 52);
    ctx.moveTo(-34, i * 21); ctx.lineTo(-52, i * 21); ctx.moveTo(34, i * 21); ctx.lineTo(52, i * 21); ctx.stroke();
  }
  ctx.restore();
}
function icQ(x, y, s, c = '#8b93a7') {
  ctx.save(); ctx.font = `${Math.round(150 * s)}px Baloo`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.fillStyle = c; ctx.fillText('?', x, y); ctx.restore();
}
// ---------- real map page inside the pipeline browser window ----------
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

// ============ 1. browser-window UI ============
SCENES.push((t, D) => {
  head('01 · the blue dot', t);
  title('It just appears', t, 262, 88);
  const k = ent(t, .04);
  const x = PAD, y = 380, w = CW, h = 1006;
  ctx.save(); ctx.globalAlpha *= k;
  win(x, y, w, h, 'openstreetmap.org');
  const body = [x, y + 76, w, h - 76];
  const s = (w / 2160) * (1 + .05 * E.io(seg(t, .25, D)));
  shot(body, IMG.city, s, 1076, 1089, x + w / 2, y + 76 + (h - 76) * .46);
  // the dot the viewer is being asked about
  const pu = .5 + .5 * Math.sin(t * 7);
  const dx = x + w / 2, dy = y + 76 + (h - 76) * .46;
  dot(dx, dy, 15, BLU, 1);
  ring(dx, dy, 30 + pu * 18, 'rgba(47,111,237,.55)', 5, 1);
  ring(dx, dy, 62 + pu * 30, 'rgba(47,111,237,.26)', 4, 1);
  attribution(x + w - 26, y + h - 34);
  ctx.restore();
  note('the receiver solves for it from the signals', t);
});

// ============ 2. formation / units — the constellation ============
SCENES.push((t, D) => {
  head('02 · constellation', t);
  title('31 satellites, 6 planes', t, 262, 84);
  const EX = CX, EY = 1180, ER = 168;
  const a0 = ent(t);
  // the planet
  ctx.save(); ctx.globalAlpha *= a0;
  const g = ctx.createRadialGradient(EX - 52, EY - 62, 18, EX, EY, ER);
  g.addColorStop(0, '#9ccbf7'); g.addColorStop(1, '#2f6fed');
  ctx.beginPath(); ctx.arc(EX, EY, ER, 0, 7); ctx.fillStyle = g; ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.5)'; ctx.lineWidth = 3;
  [[0, .62], [0, .3], [1, .86], [1, .48]].forEach(([o, kk]) => {
    ctx.beginPath(); ctx.ellipse(EX, EY + (o ? 40 : 0), ER * kk, 34 * kk, 0, 0, 7); ctx.stroke();
  });
  ctx.restore();
  // four satellites in view, each throwing expanding signal rings
  const S = [[215, 610], [865, 610], [250, 950], [830, 950]];
  const RX = EX, RY = EY - ER + 10;                   // the receiver sits on the planet's shoulder
  S.forEach(([x, y], i) => {
    const ph = (t * .6 + i * .26) % 1;
    // one solid launch ring per satellite, then a single fast-fading echo: two faint
    // 5 px circles around every icon read as haze, not as signal
    ring(x, y, 46 + ph * 96, 'rgba(246,130,31,.95)', 7, (1 - ph) * (1 - ph));
    ring(x, y, 46 + ((ph + .55) % 1) * 96, 'rgba(246,130,31,.5)', 5, (1 - ((ph + .55) % 1)) * .7);
    ctx.save(); ctx.globalAlpha *= .5 * (1 - ph);          // the glow the ring leaves behind
    const gg = ctx.createRadialGradient(x, y, 30, x, y, 46 + ph * 96);
    gg.addColorStop(0, 'rgba(246,130,31,0)'); gg.addColorStop(1, 'rgba(246,130,31,.22)');
    ctx.fillStyle = gg; ctx.beginPath(); ctx.arc(x, y, 46 + ph * 96, 0, 7); ctx.fill(); ctx.restore();
    // the link down to the receiver, dashes flowing
    ctx.save(); ctx.globalAlpha *= .85;
    ctx.strokeStyle = 'rgba(47,111,237,.55)'; ctx.lineWidth = 4;
    ctx.setLineDash([16, 14]); ctx.lineDashOffset = -t * 90;
    ctx.beginPath(); ctx.moveTo(x, y + 40); ctx.lineTo(RX, RY); ctx.stroke(); ctx.restore();
    sat(x, y, .9, ent(t, .04 + i * .05), .45 + .45 * Math.sin(t * 5 + i));
  });
  dot(RX, RY, 14, ORG);
  ring(RX, RY, 26 + 8 * Math.sin(t * 6), 'rgba(246,130,31,.5)', 4, 1);
  const kc = ent(t, .2);
  ctx.save(); ctx.globalAlpha *= kc;
  chip(CX, 404, 'four in view is enough', '#fff', 'rgba(35,40,59,.9)', { size: 34 });
  ctx.restore();
  note('20,200 km up, one lap every 12 hours', t);
});

// ============ 3. diagram / mechanism — the message ============
SCENES.push((t, D) => {
  head('03 · the message', t);
  title('Time, and a place', t, 262, 86);
  const sx = 300, sy = 620, rx = 790, ry = 1200;
  // wavefronts from the satellite: a ring reads as a wave only when its leading edge
  // carries something. Each front is a thin ring + a bright head dot riding that edge,
  // clipped to the content band so the arc never sweeps across the headline.
  ctx.save();
  ctx.beginPath(); ctx.rect(PAD - 10, 330, CW + 20, 900); ctx.clip();
  [0, .3, .6].forEach(d => {
    const u = seg(t, .2 + d, 1.2 + d); if (u <= 0 || u >= 1) return;
    const r = 52 + 400 * E.out(u);
    ring(sx, sy, r, 'rgba(246,130,31,.55)', 5, (1 - u) * (1 - u));
    const a0 = -1.9;
    dot(sx + Math.cos(a0) * r, sy + Math.sin(a0) * r, 7 + 5 * (1 - u),
        'rgba(246,130,31,1)', (1 - u) * .95);
  });
  ctx.restore();
  sat(sx, sy, 1.05, ent(t), .55 + .45 * Math.sin(t * 6));
  // the packet travels down to the phone
  const g = E.io(seg(t, .3, 1.5));
  const px = lerp(sx + 40, rx, g), py = lerp(sy + 60, ry - 150, g);
  ctx.save(); ctx.globalAlpha *= ent(t, .14);
  ctx.save(); ctx.shadowColor = 'rgba(20,30,60,.22)'; ctx.shadowBlur = 18; ctx.shadowOffsetY = 6;
  rr(px - 196, py - 44, 392, 88, 44); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
  ctx.strokeStyle = '#e3e7f2'; ctx.lineWidth = 3; rr(px - 196, py - 44, 392, 88, 44); ctx.stroke();
  T('t = 14:32:07.0000', px, py + 2, { size: 36, c: INK, w: 800 });
  ctx.restore();
  phone(rx, ry, 1.5, ent(t, .06), .55 + .45 * Math.sin(t * 5));
  // what the timestamp buys: two labelled parts of the message
  const k = ent(t, .3);
  ctx.save(); ctx.globalAlpha *= k;
  chip(CX, 430, 'sent with the satellite’s own orbit', '#fff', 'rgba(35,40,59,.9)', { size: 34 });
  ctx.restore();
  note('one message carries the clock and the orbit', t);
});

// ============ 4. big number counter — travel time ============
SCENES.push((t, D) => {
  head('04 · travel time', t);
  title('67 thousandths of a second', t, 262, 80);
  const g = .55 + .45 * E.out(seg(t, .05, 1.2));
  const sec = 0.0674 * g, km = 20200 * g;
  const k = ent(t);
  ctx.save(); ctx.globalAlpha *= k;
  card(PAD, 400, CW, 780, { r: 34 });
  T(sec.toFixed(4) + ' s', CX, 590, { size: 160, c: INK, w: 800 });
  T('light-time, satellite \u2192 phone', CX, 686, { size: 38, c: MUT2, w: 700 });
  divider(140, 940, 754);
  T(Math.round(km).toLocaleString('en-US') + ' km', CX, 830, { size: 96, c: ORG, w: 800 });
  T('average range to the satellite', CX, 900, { size: 38, c: MUT2, w: 700 });
  // the light-speed ruler: 300 m per microsecond
  const y = 1040;
  ctx.strokeStyle = '#c9d1e4'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(160, y); ctx.lineTo(920, y); ctx.stroke();
  for (let i = 0; i <= 6; i++) {
    const X = 160 + i * 126.6;
    ctx.beginPath(); ctx.moveTo(X, y - 16); ctx.lineTo(X, y + 16); ctx.stroke();
  }
  T('300 m', CX, y + 52, { size: 36, c: MUT2, w: 700 });
  T('one microsecond', CX, y + 96, { size: 36, c: '#8b93a7', w: 700 });
  ctx.restore();
  note('c = 299,792,458 m/s', t);
});

// ============ 5. comparison two-up — one nanosecond ============
SCENES.push((t, D) => {
  head('05 · one nanosecond', t);
  title('A nanosecond is 30 cm', t, 262, 84);
  const panels = [
    { x: PAD, w: 440, big: '1 ns', out: '30 cm', sub: 'a billionth of a second', col: ORG, fill: .16 },
    { x: PAD + 480, w: 440, big: '1 µs', out: '300 m', sub: 'a millionth of a second', col: RED, fill: 1 },
  ];
  panels.forEach((p, i) => {
    const k = ent(t, i * .06);
    ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 14);
    card(p.x, 400, p.w, 900, { r: 32 });
    T(p.big, p.x + p.w / 2, 500, { size: 96, c: INK, w: 800 });
    T(p.sub, p.x + p.w / 2, 574, { size: 34, c: '#8b93a7', w: 700 });
    divider(p.x + 40, p.x + p.w - 40, 640);
    // both panels share one scale, so 300 m is 1000x the reach of 30 cm
    const bx = p.x + 44, bw = p.w - 88, by = 770;
    rr(bx, by, bw, 36, 18); ctx.fillStyle = '#eef1f8'; ctx.fill();
    const full = (bw - 40) * p.fill * E.out(seg(t, .35 + i * .1, 1.1 + i * .1));
    ctx.save(); ctx.beginPath(); ctx.roundRect(bx, by, bw, 36, 18); ctx.clip();
    ctx.fillStyle = p.col; ctx.fillRect(bx, by, Math.max(10, 20 + full), 36);
    ctx.restore();
    const ex = bx + 20;
    ctx.save(); ctx.globalAlpha *= ent(t, .2 + i * .06);
    arrow(ex, by + 76, ex + Math.max(22, full * .8), by + 76, p.col, 8, 18);
    T('error', ex + Math.max(22, full * .8) / 2, by + 120, { size: 34, c: p.col, w: 700 });
    ctx.restore();
    T(p.out, p.x + p.w / 2, 1050, { size: 110, c: p.col, w: 800 });
    T('off target', p.x + p.w / 2, 1130, { size: 36, c: MUT2, w: 700 });
    ctx.restore();
  });
  note('same scale in both panels', t);
});

// ============ 6. icon grid — the weak clock ============
SCENES.push((t, D) => {
  head('06 · the weak clock', t);
  title('Everything here is good', t, 262, 82);
  const tiles = [
    { ic: (x, y, s) => phone(x, y, .74, 1, .5), lab: 'phone', ok: 1 },
    { ic: (x, y, s) => icCrystal(x, y, .92, ORG), lab: 'its clock', ok: 0 },
    { ic: (x, y, s) => icAntenna(x, y, .84, TEA), lab: 'antenna', ok: 1 },
    { ic: (x, y, s) => icChip(x, y, .96, '#6b7280'), lab: 'chip', ok: 1 },
    { ic: (x, y, s) => sat(x, y, .78, 1, 0), lab: 'satellites', ok: 1 },
    { ic: (x, y, s) => icQ(x, y, .66), lab: 'position?', ok: 1 },
  ];
  tiles.forEach((tl, i) => {
    const col = i % 3, row = (i / 3) | 0;
    const x = PAD + col * 317, y = 400 + row * 440, w = 286, h = 400;
    const k = ent(t, i * .04);
    if (k <= 0) return;
    ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 14);
    card(x, y, w, h, { r: 28, fill: tl.ok ? C.card : '#fff7ee' });
    tl.ic(x + w / 2, y + 150, 1);
    if (!tl.ok) ring(x + w / 2, y + 150, 104, 'rgba(246,130,31,.55)', 6, 1, [12, 12]);
    T(tl.lab, x + w / 2, y + 300, { size: 40, c: tl.ok ? MUT2 : ORG, w: 700 });
    if (!tl.ok) T('drifts', x + w / 2, y + 350, { size: 36, c: ORG, w: 800 });
    ctx.restore();
  });
  const kc = ent(t, .2);
  if (kc > 0) {
    ctx.save(); ctx.globalAlpha *= kc;
    chip(CX, 1330, 'quartz drifts, atomic clocks do not', '#fff', 'rgba(35,40,59,.9)', { size: 34 });
    ctx.restore();
  }
  note('a cheap crystal is the weak part of the chain', t);
});

// ============ 7. diagram / mechanism — trilateration ============
SCENES.push((t, D) => {
  head('07 · three ranges', t);
  title('Three circles, two points', t, 262, 82);
  const k0 = ent(t);
  ctx.save(); ctx.globalAlpha *= k0;
  card(PAD, 372, CW, 1006, { r: 26, fill: '#f8fafd' });
  ctx.restore();
  ctx.save();
  rr(PAD, 372, CW, 1006, 26); ctx.clip();
  // three satellites at fixed ranges: every circle passes through the same ground point
  const P = [[330, 720], [750, 720], [540, 640]];
  const R = [286, 286, 258];
  const ME = [540, 928];
  P.forEach(([x, y], i) => {
    const u = seg(t, .08 + i * .12, .8 + i * .12);
    if (u <= 0) return;
    ring(x, y, R[i] * E.out(u), 'rgba(47,111,237,.5)', 7, 1);
    sat(x, y, .86, ent(t, i * .04), .5 + .5 * Math.sin(t * 5 + i));
  });
  // the second intersection, the one the receiver rejects
  const k = ent(t, .2);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= k;
    dot(540, 470, 44, '#ffffff', .94);
    ring(540, 470, 32, 'rgba(69,80,101,.95)', 8, 1, [12, 9]);
    icX(540, 470, .6, '#455065');
    rr(540 - 200, 398, 400, 62, 16); ctx.fillStyle = 'rgba(255,255,255,.97)'; ctx.fill();
    T('mirror solution', 540, 429, { size: 34, c: '#455065', w: 700 });
    ctx.restore();
  }
  // the point all three agree on
  const k2 = ent(t, .26);
  if (k2 > 0) {
    ctx.save(); ctx.globalAlpha *= k2;
    dot(ME[0], ME[1], 36, '#ffffff', 1);
    ring(ME[0], ME[1], 28, 'rgba(246,130,31,.95)', 8, 1);
    dot(ME[0], ME[1], 14, ORG, 1);
    T('you', 540, 1000, { size: 40, c: ORG, w: 800 });
    ctx.restore();
  }
  ctx.restore();
  note('three ranges, one point', t);
});

// ============ 8. formation / units — the fourth ============
SCENES.push((t, D) => {
  head('08 · four unknowns', t);
  title('The fourth buys a clock', t, 262, 82);
  const xs = [220, 420, 620, 820];
  const rx = CX, ry = 1250;
  xs.forEach((x, j) => {
    sat(x, 600, .85, ent(t, j * .04), j === 3 ? .5 + .5 * Math.sin(t * 9) : .3);
    const u = seg(t, .15 + j * .1, .9 + j * .1);
    if (u <= 0) return;
    const hl = j === 3;
    ctx.save(); ctx.globalAlpha *= u;
    ctx.strokeStyle = hl ? ORG : 'rgba(47,111,237,.5)'; ctx.lineWidth = hl ? 8 : 4;
    if (!hl) { ctx.setLineDash([12, 14]); ctx.lineDashOffset = -t * 80; }
    ctx.beginPath(); ctx.moveTo(x, 660); ctx.lineTo(rx, ry - 120); ctx.stroke();
    ctx.restore();
  });
  phone(rx, ry, 1.35, ent(t, .1), .5 + .5 * Math.sin(t * 4));
  const kk = ent(t, .22);
  if (kk > 0) {
    ctx.save(); ctx.globalAlpha *= kk;
    chip(770, 900, 'clock bias', '#fff', ORG, { size: 36 });
    chip(CX, 1360, 'x  y  z  t  —  4 unknowns, 4 equations', '#fff', 'rgba(35,40,59,.9)', { size: 34 });
    ctx.restore();
  }
  note('the fourth measurement is your own clock error', t);
});

// ============ 9. big number counter — relativity ============
SCENES.push((t, D) => {
  head('09 · relativity', t);
  title('38 microseconds a day', t, 262, 82);
  const g = .55 + .45 * E.out(seg(t, .05, 1.1));
  ctx.save(); ctx.globalAlpha *= ent(t);
  card(PAD, 400, CW, 830, { r: 34 });
  T(Math.round(38 * g) + ' µs', CX, 590, { size: 176, c: INK, w: 800 });
  T('gained, per day, in orbit', CX, 686, { size: 38, c: MUT2, w: 700 });
  divider(140, 940, 756);
  const bars = [
    { lab: 'gravity, higher up', v: 45, c: BLU, y: 862 },
    { lab: 'speed, 3.9 km/s', v: -7, c: RED, y: 992 },
  ];
  bars.forEach((b, i) => {
    const k = ent(t, .18 + i * .06);
    ctx.save(); ctx.globalAlpha *= k;
    const zero = 660, w = Math.abs(b.v) * 5.6 * k;
    rr(zero, b.y - 27, Math.max(6, w), 54, 27); ctx.fillStyle = b.c; ctx.fill();
    T((b.v > 0 ? '+' : '−') + Math.abs(b.v) + ' µs', 930, b.y + 2, { size: 40, c: b.c, w: 800 });
    T(b.lab, 460, b.y + 2, { size: 36, c: MUT2, w: 700, align: 'right' });
    ctx.restore();
  });
  divider(660, 660, 1110, '#cfd6e6', 4);
  ctx.restore();
  note('general relativity adds, special relativity subtracts', t);
});

// ============ 10. before / after — without the correction ============
SCENES.push((t, D) => {
  head('10 · without the correction', t);
  title('11 km of drift a day', t, 262, 84);
  const x = PAD, y = 400, w = CW, h = 980;
  ctx.save(); ctx.globalAlpha *= ent(t);
  card(x, y, w, h, { r: 34 });
  const L = x + 56, R = x + w - 56;
  const gA = E.out(seg(t, .2, 1.4));
  const gB = E.out(seg(t, .6, 1.5));
  // panel A: no correction, error runs away
  ctx.save();
  T('no correction', L, y + 74, { size: 36, c: RED, w: 700, align: 'left' });
  const y0 = y + 440, x1 = L + (R - L) * .80 * gA, y1 = y0 - 270 * gA;
  ctx.beginPath(); ctx.moveTo(L, y0); ctx.lineTo(x1, y1); ctx.lineTo(x1, y0); ctx.closePath();
  ctx.fillStyle = 'rgba(224,72,60,.13)'; ctx.fill();
  divider(L, R, y0, '#dfe4f0', 3);
  ctx.strokeStyle = RED; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(L, y0); ctx.lineTo(x1, y1); ctx.stroke();
  dot(x1, y1, 12, RED, 1);
  // the value sits in the empty corner, never on the line
  const kv = ent(t, .2);
  if (kv > 0) {
    ctx.save(); ctx.globalAlpha *= kv;
    rr(R - 200, y + 96, 200, 104, 20); ctx.fillStyle = 'rgba(224,72,60,.10)'; ctx.fill();
    T('11 km', R - 100, y + 134, { size: 60, c: RED, w: 800 });
    T('in one day', R - 100, y + 176, { size: 34, c: '#b0493f', w: 700 });
    ctx.restore();
  }
  ctx.restore();
  // panel B: with the correction, flat
  divider(L, R, y + 596, '#e3e7f2', 3);
  T('with the correction', L, y + 672, { size: 36, c: TEA, w: 700, align: 'left' });
  const yb = y + 880;
  divider(L, R, yb, '#dfe4f0', 3);
  ctx.strokeStyle = TEA; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(L, yb); ctx.lineTo(L + (R - L) * .80 * gB, yb); ctx.stroke();
  const kb = ent(t, .3);
  if (kb > 0) {
    ctx.save(); ctx.globalAlpha *= kb;
    rr(R - 200, yb - 108, 200, 104, 20); ctx.fillStyle = 'rgba(15,148,136,.10)'; ctx.fill();
    T('±2 m', R - 100, yb - 70, { size: 60, c: TEA, w: 800 });
    T('all day', R - 100, yb - 28, { size: 34, c: '#0b7a6e', w: 700 });
    ctx.restore();
  }
  T('one day of ranging error, same scale', CX, y + h - 46, { size: 36, c: MUT2, w: 700 });
  ctx.restore();
  note('a 38 µs clock error becomes an 11 km map error', t);
});

// ============ 11. timeline — the rollout ============
SCENES.push((t, D) => {
  head('11 · the rollout', t);
  title('1978 → 2000', t, 262, 90);
  const x0 = 130, x1 = 950, y = 980;
  const yr = v => x0 + (v - 1975) / 50 * (x1 - x0);
  ctx.save(); ctx.globalAlpha *= ent(t);
  ctx.strokeStyle = '#cfd6e6'; ctx.lineWidth = 6; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  for (let v = 1975; v <= 2025; v += 5) {
    ctx.strokeStyle = '#e0e5f0'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(yr(v), y - 14); ctx.lineTo(yr(v), y + 14); ctx.stroke();
  }
  ctx.restore();
  const ticks = [
    { v: 1978, up: 1, lab: 'first satellite', at: .04 },
    { v: 1995, up: -1, lab: 'fully operational', at: .12 },
    { v: 2000, up: 1, lab: 'SA switched off', at: .2 },
  ];
  ticks.forEach(tk => {
    const k = ent(t, tk.at); if (k <= 0) return;
    const X = yr(tk.v), up = tk.up;
    ctx.save(); ctx.globalAlpha *= k;
    ctx.strokeStyle = INK; ctx.lineWidth = 5;
    ctx.beginPath(); ctx.moveTo(X, y); ctx.lineTo(X, y - up * 120); ctx.stroke();
    ctx.beginPath(); ctx.arc(X, y, 13, 0, 7); ctx.fillStyle = INK; ctx.fill();
    T(String(tk.v), X, y - up * 178, { size: 60, c: INK, w: 800 });
    const lw = tw_(tk.lab, 36, 'Baloo', 700);            // keep every tick label 84 px inside the frame
    const lx = Math.min(Math.max(X - lw / 2, 84), 996 - lw);
    T(tk.lab, lx, y - up * 246, { size: 36, c: MUT2, w: 700, align: 'left' });
    ctx.restore();
  });
  // the marker crosses the whole beat, so a long beat is never a still frame
  const X = lerp(yr(1976), yr(2001), E.io(seg(t, .05, D - .3)));
  ring(X, y, 28, 'rgba(246,130,31,.85)', 6, 1);
  dot(X, y, 10, ORG, 1);
  note('the year civilians got the good signal', t);
});

// ============ 12. comparison two-up — the switch-off ============
SCENES.push((t, D) => {
  head('12 · the switch-off', t);
  title('45 m → 6.3 m', t, 262, 90);
  const panels = [
    { x: PAD, w: 440, v: 45, col: RED, lab: 'SA on', sub: '1999' },
    { x: PAD + 480, w: 440, v: 6.3, col: TEA, lab: 'SA off', sub: '2 May 2000' },
  ];
  panels.forEach((p, i) => {
    const k = ent(t, i * .06);
    ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 14);
    card(p.x, 400, p.w, 880, { r: 32 });
    const cx = p.x + p.w / 2, cy = 790, scale = 3.2;
    ring(cx, cy, p.v * scale, 'rgba(35,40,59,.18)', 4, 1, [8, 10]);
    const u = seg(t, .1 + i * .1, 1.1 + i * .1);
    for (let j = 0; j < 240; j++) {
      const a = (j * 2.399963), r = Math.sqrt((j + .5) / 240) * p.v * scale;
      if (u <= 0) continue;
      const kk = seg(j / 240, 0, .6); if (u < kk) continue;
      ctx.save(); ctx.globalAlpha *= .72;
      ctx.beginPath(); ctx.arc(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 2.8, 0, 7);
      ctx.fillStyle = p.col; ctx.fill(); ctx.restore();
    }
    dot(cx, cy, 6, INK, .8);
    T(p.lab, cx, 480, { size: 52, c: p.col, w: 800 });
    T(p.sub, cx, 534, { size: 34, c: '#8b93a7', w: 700 });
    T(p.v === 45 ? '45 m' : '6.3 m', cx, 1170, { size: 110, c: p.col, w: 800 });
    T('95% of fixes', cx, 1238, { size: 36, c: MUT2, w: 700 });
    ctx.restore();
  });
  note('same 24 hours, same station, same scale', t);
});

// ============ 13. real map + route ============
SCENES.push((t, D) => {
  head('13 · what you actually get', t);
  title('4.9 metres, open sky', t, 262, 84);
  const x = PAD, y = 380, w = CW, h = 1006;
  ctx.save(); ctx.globalAlpha *= ent(t);
  win(x, y, w, h, 'openstreetmap.org');
  const body = [x, y + 76, w, h - 76];
  const s = w / 2160;                       // 1 canvas px = 0.0375 m of ground
  const MPP = 81 / 2160;                    // capture covers 81 m across (bbox in NOTES.md)
  const r49 = 4.9 * s / MPP;
  const cx = x + w / 2, cy = y + 76 + (h - 76) * .55;
  const z = 1 + .10 * E.io(seg(t, .15, D));
  shot(body, IMG.street, s * z, 1080, 1200, cx, cy);
  // a walk track that draws toward the pin
  const pts = [[cx - 300, cy + 250], [cx - 170, cy + 120], [cx - 40, cy + 40], [cx, cy]];
  const g = seg(t, .25, 1.5);
  ctx.save(); ctx.beginPath(); rr(body[0], body[1], body[2], body[3], 22); ctx.clip();
  ctx.strokeStyle = 'rgba(47,111,237,.95)'; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  let acc = 0; const segs = [];
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); acc += d; }
  let left = acc * g;
  for (let i = 1; i < pts.length; i++) {
    const t2 = Math.min(1, left / segs[i - 1]); left -= segs[i - 1];
    ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], t2), lerp(pts[i - 1][1], pts[i][1], t2));
    if (t2 < 1) break;
  }
  ctx.stroke(); ctx.restore();
  // the accuracy circle, drawn at true ground scale
  ctx.save(); ctx.globalAlpha *= ent(t, .2);
  ctx.beginPath(); ctx.arc(cx, cy, r49, 0, 7);
  ctx.fillStyle = 'rgba(47,111,237,.22)'; ctx.fill();
  ring(cx, cy, r49, 'rgba(47,111,237,.95)', 5, 1);
  ring(cx, cy, r49 * (1 + .35 * Math.sin(t * 5)), 'rgba(47,111,237,.35)', 4, 1);
  ctx.restore();
  pin(cx, cy, 1.05, ent(t, .22));
  attribution(x + w - 26, y + h - 34);
  ctx.restore();
  note('the circle is a real 4.9 m on this map', t);
});

// ============ 14. quote / document card ============
SCENES.push((t, D) => {
  head('14 · the standard', t);
  title('Two metres, 95% of the time', t, 262, 80);
  const k = ent(t);
  ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 20);
  card(PAD, 400, CW, 940, { r: 20, fill: '#fffdf7' });
  ctx.save(); ctx.globalAlpha *= .07;          // a faint ORBIT ARC, not a ghost satellite
  ctx.strokeStyle = ORG; ctx.lineWidth = 3; ctx.setLineDash([14, 16]);
  ctx.beginPath(); ctx.arc(CX, 400, 620, .18 * Math.PI, .82 * Math.PI); ctx.stroke();
  ctx.restore();
  T('“', PAD + 100, 520, { size: 160, c: 'rgba(246,130,31,.45)', w: 800 });
  ['Daily global average user', 'range error of 2.0 m', 'or less, 95% of the time.'].forEach((ln, i) => {
    const kk = ent(t, .06 + i * .05); if (kk <= 0) return;
    ctx.save(); ctx.globalAlpha *= kk;
    T(ln, CX, 640 + i * 92, { size: 62, c: INK, w: 800 });
    ctx.restore();
  });
  divider(PAD + 80, PAD + CW - 80, 960, '#efe8d8', 3);
  const ka = ent(t, .2);
  if (ka > 0) {
    ctx.save(); ctx.globalAlpha *= ka;
    T('GPS.gov — SPS performance standard', CX, 1030, { size: 36, c: MUT2, w: 700 });
    T('measured 0.643 m, 20 Apr 2021', CX, 1092, { size: 36, c: TEA, w: 700 });
    ctx.restore();
  }
  ctx.restore();
  note('the promise, in writing, from the operators', t);
});
