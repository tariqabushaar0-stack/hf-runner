// "cloudflare.com, captured" — a real page shot in headless Chrome, driven like a
// product demo: the screenshot is drawn inside the pipeline's browser window, the
// camera moves (pan + zoom) and a real cursor clicks the call to action.
// The only raster is assets/cf-home.png, which is the actual capture (1080x1500).
const SCENES = [];
const MUT = '#4b5563';
const INK = C.ink;
const SHOT = { w: 1080, h: 1500 };   // px of the capture on disk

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
  fitT(s, 540, y, size, 940, Object.assign({ c: INK, font: 'Baloo', w: 800 }, o));
  ctx.restore();
}
// the capture, drawn into a window body and clipped there. (fx,fy) is the image
// point that lands on (cx,cy); s is canvas px per capture px.
function shotIn(winRect, s, fx, fy, cx, cy, extra = 1) {
  const im = IMG.shot; if (!im || !s) return;
  const x = cx - fx * s, y = cy - fy * s;
  ctx.save();
  ctx.beginPath(); ctx.roundRect(winRect[0], winRect[1], winRect[2], winRect[3], 18); ctx.clip();
  ctx.globalAlpha *= extra;
  ctx.drawImage(im, x, y, SHOT.w * s, SHOT.h * s);
  ctx.restore();
}
// pointing hand cursor: white fill, dark keyline, so it reads on any page
function cursor(x, y, s = 1.1, a = 1) {
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(s, s);
  ctx.beginPath();
  ctx.moveTo(0, 0); ctx.lineTo(0, 44); ctx.lineTo(11, 34); ctx.lineTo(19, 53);
  ctx.lineTo(28, 49); ctx.lineTo(20, 30); ctx.lineTo(33, 29); ctx.closePath();
  ctx.fillStyle = '#fff'; ctx.fill();
  ctx.strokeStyle = 'rgba(24,28,42,.92)'; ctx.lineWidth = 3.2; ctx.lineJoin = 'round'; ctx.stroke();
  ctx.restore();
}
function ripple(x, y, t, at, col = C.org) {
  ctx.save();
  [0, .22].forEach(d => {
    const u = seg(t, at + d, at + d + .8); if (u <= 0 || u >= 1) return;
    ctx.beginPath(); ctx.arc(x, y, 18 + 92 * E.out(u), 0, 7);
    ctx.strokeStyle = col; ctx.globalAlpha = (1 - u) * .75; ctx.lineWidth = 6 * (1 - u) + 1.5; ctx.stroke();
  });
  ctx.restore();
}
function divider(x0, x1, y, col = '#e6eaf4', lw = 3) {
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.beginPath();
  ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke(); ctx.restore();
}
// a row of small pills, centred, that shrinks its type until the row fits the frame
function chipRow(items, y) {
  let size = 30;
  const w = s => items.reduce((a, t) => a + tw_(t, s) + 52, 0) + 24 * (items.length - 1);
  while (size > 18 && w(size) > 880) size -= 2;
  const ws = items.map(t => tw_(t, size) + 52), total = ws.reduce((a, b) => a + b, 0) + 24 * (items.length - 1);
  let x = 540 - total / 2;
  items.forEach((t, i) => { chip(x + ws[i] / 2, y, t, C.ink, 'rgba(255,255,255,.94)', { size }); x += ws[i] + 24; });
}

// ---------- 1. what this is ----------
SCENES.push((t, D) => {
  header({ header: 'Real capture' }, t);
  title('A page, not a mockup', t, 288, 66);
  const k = pop(t, .25, .9);
  if (k > 0) {
    ctx.save(); ctx.globalAlpha *= Math.min(1, k);
    const w = 940, h = 1160, x = 70, y = 400;
    win(x, y, w, h, 'https://www.cloudflare.com/');
    const body = [x, y + 76, w, h - 76];
    const s = w / SHOT.w * (1 + .04 * E.io(seg(t, .5, D)));
    shotIn(body, s, SHOT.w / 2, 0, x + w / 2, y + 76);
    ctx.restore();
  }
  chipRow(['no login', 'no editing', '1080 × 1500'], 1640);
});

// ---------- 2. cursor + click ----------
SCENES.push((t, D) => {
  header({ header: 'Move' }, t);
  title('One click', t, 288, 66);
  const w = 1000, h = 1080, x = 40, y = 372;
  win(x, y, w, h, 'https://www.cloudflare.com/');
  const body = [x, y + 76, w, h - 76];
  const s = w / SHOT.w;
  shotIn(body, s, SHOT.w / 2, 0, x + w / 2, y + 76);
  // the button the narration is talking about: ringed once the cursor lands
  const bx = x + 540 * s, by = y + 76 + 570 * s;
  const rr0 = seg(t, 2.1, 2.5);
  if (rr0 > 0) {
    ctx.save(); ctx.globalAlpha *= rr0;
    ctx.strokeStyle = 'rgba(246,130,31,.95)'; ctx.lineWidth = 5;
    rr(bx - 148, by - 62, 296, 108, 54); ctx.stroke();
    ctx.restore();
  }
  // cursor: a bezier from the lower right to the button, eased so it settles
  const g = E.io(seg(t, .25, 2.3));
  const A = [960, 1420], B = [bx + 6, by + 10], C = [800, 1180];
  const mx = (1 - g) * ((1 - g) * A[0] + g * C[0]) + g * ((1 - g) * C[0] + g * B[0]);
  const my = (1 - g) * ((1 - g) * A[1] + g * C[1]) + g * ((1 - g) * C[1] + g * B[1]);
  cursor(mx, my, 1.15, seg(t, .2, .5));
  ripple(bx, by, t, 2.35);
  // the frame is all screenshot down here; one chip at the bottom keeps the last beat
  // from being an image with a title and nothing else
  const kc = rise(t, 1.1, 1.5);
  if (kc > 0) {
    ctx.save(); ctx.globalAlpha *= kc; ctx.translate(0, (1 - kc) * 16);
    chip(540, 1420, 'one cursor \u2192 main call to action', '#fff', 'rgba(17,24,39,.88)', { size: 30 });
    ctx.restore();
  }
});

// ---------- 3. zoom to the call to action, receipt on the same screen ----------
SCENES.push((t, D) => {
  header({ header: 'Zoom' }, t);
  title('It is the live site', t, 288, 60);
  const w = 1000, h = 1100, x = 40, y = 372;
  win(x, y, w, h, 'https://www.cloudflare.com/');
  const body = [x, y + 76, w, h - 76];
  // The camera used to stop 430 px down the page, which parked the crop in the middle of the
  // hero headline and sliced a word in half ("...ything we learned"). Rows are measured on
  // the capture, not guessed: the hero copy ends at y 492, the CTA pill is x 440..640 /
  // y 530..594, rows 495..870 carry no text at either edge, and the next heading starts at
  // 895. So the band that rests on the pill has a text-free top AND bottom edge, and the
  // pill is fully inside it: nothing is cut, vertically or horizontally.
  const FY = 682.5;                       // the capture row that ends up dead centre
  const g = E.io(seg(t, .3, 3.0));
  const s0 = w / SHOT.w;
  // a whisper of continued push after the settle, so the resting shot is never a freeze
  const s = lerp(s0, 2.73, g) * (1 + Math.max(0, t - 3.0) * .004);
  const cy = lerp(body[1] + FY * s0, body[1] + 512, g);
  shotIn(body, s, 540, FY, 540, cy);
  // ring the pill once the camera stops, so the resting frame says what was zoomed
  const kR = rise(t, 3.0, 3.4);
  if (kR > 0) {
    const bx0 = 540 + (440 - 540) * s, bx1 = 540 + (640 - 540) * s;
    const by0 = cy + (530 - FY) * s, by1 = cy + (594 - FY) * s;
    ctx.save(); ctx.globalAlpha *= kR;
    ctx.strokeStyle = 'rgba(17,24,39,.88)'; ctx.lineWidth = 7;
    rr(bx0 - 18, by0 - 18, (bx1 - bx0) + 36, (by1 - by0) + 36, 34); ctx.stroke();
    ctx.restore();
    // no ripple here: the click already happened in scene 2, and a pulse centred on the pill
    // paints a circle straight through its label. The ring alone marks it.
  }
  // the receipt, on the frame it describes. The old scene 4 put this same capture behind a
  // card and repeated it; one screen now does both jobs, which is also where the seconds went.
  const kP = rise(t, 3.35, 3.8);
  if (kP > 0) {
    ctx.save(); ctx.globalAlpha *= kP; ctx.translate(0, (1 - kP) * 40);
    ctx.save(); ctx.shadowColor = 'rgba(30,41,59,.18)'; ctx.shadowBlur = 26; ctx.shadowOffsetY = 8;
    rr(90, 1160, 900, 250, 34); ctx.fillStyle = '#fff'; ctx.fill(); ctx.restore();
    // label over value: side by side, the long 'authentication' label ran into its value
    const cell = (xc, yy, k2, v2) => {
      fitT(k2, xc, yy, 25, 380, { c: MUT, w: 700 });
      fitT(v2, xc, yy + 48, 31, 390, { c: INK, w: 800 });
    };
    cell(300, 1200, 'viewport', '1080 \u00d7 1500 px');
    cell(780, 1200, 'browser', 'headless Chrome');
    cell(300, 1300, 'authentication', 'none \u2014 public page');
    cell(780, 1300, 'date', '2 Dec 2026');
    ctx.restore();
  }
});
