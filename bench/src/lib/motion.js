// ============================================================================
// src/lib/motion.js — motion helpers for the scene library (LIB.motion)
// ----------------------------------------------------------------------------
// Everything here is a pure function of scene-local time `t`: call it every frame
// and the animation is deterministic, so a re-render of the same timestamp is
// byte-identical. No state, no timers, no Math.random.
// Depends on the globals from src/clean.js (ctx, C, E, seg, lerp, clamp, T, tw_,
// rr, card, cursor) — it is loaded after clean.js and before scenes.js.
// ============================================================================
// `var`, not `const`: a top-level `const LIB` is in TDZ inside its own initializer, so
// `typeof LIB` throws "Cannot access 'LIB' before initialization" and kills the page.
var LIB = (typeof LIB === 'undefined' || !LIB) ? {} : LIB;

LIB.motion = (function () {
  // ---- a polyline path, read by arc-length: cursor paths and dashed flow ----
  function pathLens(pts) {
    const d = [0];
    for (let i = 1; i < pts.length; i++) {
      const dx = pts[i][0] - pts[i - 1][0], dy = pts[i][1] - pts[i - 1][1];
      d.push(d[i - 1] + Math.hypot(dx, dy));
    }
    return d;
  }
  // point at u∈[0,1] along the polyline (uniform in distance, so the cursor does
  // not sprint through long segments and crawl through short ones)
  function pathAt(pts, u) {
    if (!pts.length) return [0, 0];
    if (pts.length === 1) return pts[0];
    const d = pathLens(pts), total = d[d.length - 1], want = clamp(u) * total;
    for (let i = 1; i < pts.length; i++) {
      if (want <= d[i] || i === pts.length - 1) {
        const f = d[i] === d[i - 1] ? 0 : (want - d[i - 1]) / (d[i] - d[i - 1]);
        return [lerp(pts[i - 1][0], pts[i][0], f), lerp(pts[i - 1][1], pts[i][1], f)];
      }
    }
    return pts[pts.length - 1];
  }
  // moving + clicking pointer. o = {t0,t1, clickAt, alpha, down}
  function cursorMove(pts, t, o = {}) {
    const { t0 = 0, t1 = 1.2, clickAt = null, alpha = 1, s = 1.15 } = o;
    const a = alpha * rise(t, t0, t0 + .25);
    if (a <= 0) return null;
    const u = E.io(seg(t, t0, t1));
    const [x, y] = pathAt(pts, u);
    const down = clickAt !== null && t >= clickAt && t < clickAt + .22;
    cursor(x, y, { down, alpha: a });
    if (clickAt !== null) ripple(x, y, t, clickAt);
    return { x, y, u };
  }
  // expanding ring pair, used for every click in the library
  function ripple(x, y, t, at, o = {}) {
    const { col = C.org, r0 = 18, r1 = 92, dur = .8, lw = 6 } = o;
    const u = seg(t, at, at + dur);
    if (u <= 0 || u >= 1) return;
    ctx.save();
    ctx.beginPath(); ctx.arc(x, y, r0 + (r1 - r0) * E.out(u), 0, 7);
    ctx.strokeStyle = col; ctx.globalAlpha = (1 - u) * .8; ctx.lineWidth = lw * (1 - u) + 1.5; ctx.stroke();
    ctx.restore();
  }
  // typewriter: the characters of `s` visible at time t
  function typeChars(s, t, o = {}) {
    const { t0 = 0, cps = 26 } = o;
    const n = Math.max(0, Math.floor((t - t0) * cps));
    return s.slice(0, Math.min(s.length, n));
  }
  // stagger: entrance factor of item i in a row-by-row build
  function stagger(i, t, o = {}) {
    const { t0 = .06, step = .14, dur = .42 } = o;
    return E.out(seg(t, t0 + i * step, t0 + i * step + dur));
  }
  // count-up of a number, formatted with the caller's formatter
  function countUp(from, to, t, o = {}) {
    const { t0 = .1, dur = .8, fmt = v => String(Math.round(v)) } = o;
    return fmt(lerp(from, to, E.out(seg(t, t0, t0 + dur))));
  }
  // dashed flow: dashes march along the line, so a static diagram still moves
  function dashedArrow(x0, y0, x1, y1, t, o = {}) {
    const { col = C.org, lw = 8, head = 26, t0 = 0, prog = 1, speed = 46, dash = [18, 12], flow = true } = o;
    const k = E.out(seg(t, t0, t0 + .6));
    if (k <= 0) return;
    const ex = lerp(x0, x1, k * clamp(prog)), ey = lerp(y0, y1, k * clamp(prog));
    const g = Math.atan2(ey - y0, ex - x0);
    ctx.save(); ctx.strokeStyle = col; ctx.fillStyle = col; ctx.lineWidth = lw;
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    if (dash) { ctx.setLineDash(dash); ctx.lineDashOffset = flow ? -(t * speed) : 0; }
    ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(ex - Math.cos(g) * head * .8, ey - Math.sin(g) * head * .8); ctx.stroke();
    ctx.setLineDash([]);
    ctx.beginPath(); ctx.moveTo(ex, ey);
    ctx.lineTo(ex - Math.cos(g - .42) * head, ey - Math.sin(g - .42) * head);
    ctx.lineTo(ex - Math.cos(g + .42) * head, ey - Math.sin(g + .42) * head);
    ctx.closePath(); ctx.fill(); ctx.restore();
  }
  // a hand-drawn underline: a shallow quadratic stroke that draws on left→right
  function underline(x, y, w, t, o = {}) {
    const { t0 = .2, dur = .5, col = C.org, lw = 9, bow = .16 } = o;
    const k = E.out(seg(t, t0, t0 + dur));
    if (k <= 0) return;
    ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round';
    const x1 = x + w * k, mid = x + w * .5;
    ctx.beginPath(); ctx.moveTo(x, y);
    ctx.quadraticCurveTo(mid, y + w * bow * .18, x1, y + (k > .5 ? 2 : 0));
    ctx.stroke(); ctx.restore();
  }
  // progress bar fill with a soft leading edge
  function barFill(x, y, w, h, p, o = {}) {
    const { track = '#eceef6', col = C.org, r = null, alpha = 1 } = o;
    const rr_ = r === null ? h / 2 : r;
    ctx.save(); ctx.globalAlpha *= alpha;
    rr(x, y, w, h, rr_); ctx.fillStyle = track; ctx.fill();
    const f = clamp(p) * w;
    if (f > 1) { rr(x, y, Math.max(h, f), h, rr_); ctx.fillStyle = col; ctx.fill(); }
    ctx.restore();
  }
  // small helper: a label chip with a leading dot, used all over the library
  function dotChip(x, y, text, o = {}) {
    const { col = C.org, fg = '#fff', bg = '#fff4e8', size = 26, align = 'center', alpha = 1, font = 'Inter', w = 600 } = o;
    if (alpha <= 0) return 0;
    const tw = tw_(text, size, font, w), ww = tw + 62;
    const x0 = align === 'center' ? x - ww / 2 : align === 'right' ? x - ww : x;
    ctx.save(); ctx.globalAlpha *= alpha;
    rr(x0, y - 24, ww, 48, 24); ctx.fillStyle = bg; ctx.fill();
    ctx.beginPath(); ctx.arc(x0 + 24, y, 9, 0, 7); ctx.fillStyle = col; ctx.fill();
    T(text, x0 + 42, y + 1, { size, c: fg, align: 'left', font, w });
    ctx.restore(); return ww;
  }
  return { pathAt, pathLens, cursorMove, ripple, typeChars, stagger, countUp, dashedArrow, underline, barFill, dotChip };
})();
