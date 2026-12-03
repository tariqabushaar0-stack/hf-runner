// ============================================================================
// src/lib/ui.js — parameterised scene components (LIB.ui)
// ----------------------------------------------------------------------------
// Ten components, each a pure function of the scene-local time `t`, each driven
// entirely by the object you pass in. Nothing here knows the topic: the caller
// supplies the rows, the prices, the code, the pins, the years.
//
//   uiList(rect, rows, t, o)              inbox / list rows with badges, row by row
//   planPicker(rect, plans, t, o)         3-plan picker + cursor click + check + bar
//   codeTyping(rect, lines, t, o)         editor card, typewriter, syntax colours
//   tableEvents(rect, rows, t, o)         events table with status chips
//   mapCard(rect, o, t)                   vector map plate, pins, route, info card
//   timelineDots(rect, points, t, o)      years on a line, dots fill, marker travels
//   progressiveCards(rect, items, t, o)   ONE card that accumulates, then changes state
//   dotArmy(rect, o, t)                   a grid of dots = a count; formation; arrow
//   personChips(rect, people, t, o)       initials avatar + name + role
//   statCards(rect, cards, t, o)          big numbers that count up, with icons
//
// Layout modes live in LIB.ui.layout(rect, mode): 'full' | 'split' | 'stacked'.
// Fonts: Latin UI text is Inter, Arabic body Baloo, Arabic display Kufi. Pass
// o.lang='ar' and the components pick the right faces and right-align rows.
// Catalogue with signatures and reference provenance: src/lib/catalog.md
// ============================================================================
LIB.ui = (function () {
  const M = LIB.motion;
  const INK = () => C.ink;
  // scoped here, not global: a project scenes.js already declares its own MUT2 and a
  // duplicate top-level const is a hard "already declared" error that kills the page.
  const MUT2 = '#4b5563';

  function faces(lang) {
    return lang === 'ar'
      ? { ui: 'Baloo', head: 'Kufi', body: 'Baloo' }
      : { ui: 'Inter', head: 'Inter', body: 'Inter' };
  }
  // A component turns right-to-left when its caller asks for Arabic: text anchors flip,
  // avatars/badges/icons move to the other side, and multi-column order reverses.
  const RTL = o => (o.lang === 'ar') || (o.dir === 'rtl');
  // shrink the type until the string fits maxW, never below `min`
  function fit(s, x, y, size, maxW, o = {}) {
    let z = size;
    while (z > (o.min || 15) && tw_(s, z, o.font || 'Inter', o.w || 600) > maxW) z -= 2;
    return T(s, x, y, Object.assign({}, o, { size: z }));
  }
  // 3 card layouts the scenes can ask for: one full-width card, two columns, or
  // a header strip + stacked body. Returns the boxes so a scene can fill them.
  function layout(rect, mode = 'full') {
    const [x, y, w, h] = rect;
    if (mode === 'split') {
      const gap = 24, cw = (w - gap) / 2;
      return { mode, left: [x, y, cw, h], right: [x + cw + gap, y, cw, h] };
    }
    if (mode === 'stacked') {
      const gap = 24, hh = Math.round(h * .22);
      return { mode, top: [x, y, w, hh], bottom: [x, y + hh + gap, w, h - hh - gap] };
    }
    return { mode, full: [x, y, w, h] };
  }
  // window + body rect (the browser frame every UI mock sits in)
  function shell(rect, o = {}) {
    const [x, y, w, h] = rect;
    const { url = '', dark = false, alpha = 1 } = o;
    if (alpha <= 0) return null;
    ctx.save(); ctx.globalAlpha *= alpha;
    win(x, y, w, h, url, { dark });
    ctx.restore();
    return [x, y + 76, w, h - 76];
  }
  function avatar(x, y, r, text, col, alpha = 1) {
    if (alpha <= 0) return;
    ctx.save(); ctx.globalAlpha *= alpha;
    ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fillStyle = col; ctx.fill();
    T(text, x, y + 1, { size: Math.round(r * .82), c: '#fff', font: 'Inter', w: 700 });
    ctx.restore();
  }
  function badge(x, y, text, fg, bg, k = 1, size = 24, font = 'Inter') {
    if (k <= 0) return;
    const tw = tw_(text, size, font, 700), w = tw + 34;
    ctx.save(); ctx.globalAlpha *= Math.min(1, k); ctx.translate(0, (1 - Math.min(1, k)) * -8);
    rr(x - w / 2, y - 19, w, 38, 19); ctx.fillStyle = bg; ctx.fill();
    T(text, x, y + 1, { size, c: fg, font, w: 700 });
    ctx.restore();
  }
  // ---- icons used by the components (all strokes, no raster) ----
  const icons = {
    phone(x, y, s, col = C.ink) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      rr(-34, -60, 68, 120, 14); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 6; rr(-34, -60, 68, 120, 14); ctx.stroke();
      ctx.fillStyle = col; ctx.fillRect(-20, -48, 40, 84);
      ctx.beginPath(); ctx.arc(0, 48, 7, 0, 7); ctx.fill();
      ctx.restore();
    },
    grid(x, y, s, col = C.ink) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) {
        ctx.fillRect(-26 + i * 15, -26 + j * 15, 11, 11);
      }
      ctx.restore();
    },
    bars(x, y, s, col = C.mut) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s); ctx.fillStyle = col;
      for (let i = 0; i < 9; i++) { const w = i % 3 === 0 ? 6 : 3; ctx.fillRect(-30 + i * 7, -30, w, 60); }
      ctx.restore();
    },
    chip(x, y, s, col = C.purple) {
      ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
      rr(-32, -32, 64, 64, 10); ctx.fillStyle = '#eef2fb'; ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 4; rr(-32, -32, 64, 64, 10); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 3;
      for (let i = -2; i <= 2; i++) { ctx.beginPath(); ctx.moveTo(-32, i * 12); ctx.lineTo(32, i * 12); ctx.stroke(); }
      ctx.restore();
    },
    globe: (x, y, s, col = C.blue) => icGlobe(x, y, s, col),
    check: (x, y, s, col = C.green) => icCheck(x, y, s, col),
  };

  // ==========================================================================
  // 1. uiList — rows with avatar, subject, time and a badge that pops in
  //    rows: [{name, subj, time, initials?, col?, badge?:{text,fg,bg}, mute?}]
  //    Reference: the Cloudflare demo's in-window email list; rebuilt as rows
  //    that build in sequence so a long beat never holds a still image.
  // ==========================================================================
  function uiList(rect, rows, t, o = {}) {
    const { url = 'inbox.example.com', lang = 'en', t0 = .06, step = .13, title = 'Inbox',
      subtitle = '', alpha = 1 } = o;
    const F = faces(lang), rtl = RTL(o), body = shell(rect, { url, alpha });
    if (!body) return;
    const [bx, by, bw] = body, al = rtl ? 'right' : 'left', inv = rtl ? 'left' : 'right';
    ctx.save(); ctx.beginPath(); ctx.roundRect(bx, by, bw, body[3], 18); ctx.clip();
    ctx.save(); ctx.globalAlpha *= rise(t, 0, .25);
    T(title, rtl ? bx + bw - 34 : bx + 34, by + 42, { size: 44, c: C.ink, font: F.head, w: 700, align: al });
    if (subtitle) T(subtitle, rtl ? bx + 34 : bx + bw - 34, by + 42, { size: 34, c: C.mut, font: F.body, w: 600, align: inv });
    ctx.restore();
    const rowH = Math.min(168, (body[3] - 90) / Math.max(rows.length, 1));
    rows.forEach((r, i) => {
      const k = M.stagger(i, t, { t0, step, dur: .3 });
      if (k <= 0) return;
      const y = by + 96 + i * rowH + rowH / 2;
      ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 16);
      if (i) { ctx.strokeStyle = '#eef0f7'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx + 20, y - rowH / 2); ctx.lineTo(bx + bw - 20, y - rowH / 2); ctx.stroke(); }
      const ax = rtl ? bx + bw - 58 : bx + 58, tx = rtl ? bx + bw - 98 : bx + 98;
      avatar(ax, y, 25, r.initials || (r.name || '?').slice(0, 2).toUpperCase(), r.col || C.blue);
      fit(r.name, tx, y - 20, 42, bw - 260, { c: C.ink, font: F.head, w: 700, align: al });
      fit(r.subj, tx, y + 24, 36, bw - 255, { c: r.mute ? '#b9bfcd' : C.mut, font: F.ui, w: 500, align: al });
      if (r.time) T(r.time, rtl ? bx + 30 : bx + bw - 30, y - 20, { size: 32, c: '#b9bfcd', font: 'Inter', w: 600, align: inv });
      if (r.badge) {
        const bk = M.stagger(i, t, { t0: t0 + .08, step, dur: .45 });
        badge(rtl ? bx + 74 : bx + bw - 74, y + 24, r.badge.text, r.badge.fg || '#fff', r.badge.bg || C.red, bk, 30, F.ui);
      }
      ctx.restore();
    });
    ctx.restore();
  }
  // ==========================================================================
  // 2. planPicker — three plans, a cursor that moves and clicks, a check that
  //    pops, and a progress bar that fills.
  //    plans: [{name, price, per, feats:[], best?}]
  //    Reference: Cloudflare demo's pricing card + cursor click (scene 2/3).
  // ==========================================================================
  function planPicker(rect, plans, t, o = {}) {
    const { url = 'plans.example.com', lang = 'en', alpha = 1, clickAt = 1.5, doneAt = 1.9,
      barLabel = 'Setting up' } = o;
    const F = faces(lang), rtl = RTL(o), body = shell(rect, { url, alpha });
    if (!body) return;
    const [bx, by, bw, bh] = body;
    const gap = 18, cw = (bw - 60 - gap * (plans.length - 1)) / plans.length, cy = by + 54, chh = Math.min(480, bh * .68);
    const colx = i => bx + 30 + (rtl ? plans.length - 1 - i : i) * (cw + gap);
    const boxes = [];
    plans.forEach((p, i) => {
      const k = M.stagger(i, t, { t0: .06, step: .13 });
      if (k <= 0) return;
      const x = colx(i);
      boxes.push([x, cy, cw, chh]);
      ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 18);
      card(x, cy, cw, chh, { r: 22, fill: p.best ? '#fff8f0' : '#fff', border: true, bw: p.best ? 3 : 2 });
      if (p.best) { ctx.strokeStyle = C.org; ctx.lineWidth = 3; rr(x, cy, cw, chh, 22); ctx.stroke(); }
      T(p.name, x + cw / 2, cy + 62, { size: 46, c: C.ink, font: F.head, w: 700 });
      T(p.price, x + cw / 2, cy + 158, { size: 78, c: p.best ? C.orgD : C.ink, font: 'Inter', w: 800 });
      if (p.per) T(p.per, x + cw / 2, cy + 216, { size: 34, c: C.mut, font: F.ui, w: 600 });
      p.feats.forEach((f, j) => {
        const fk = M.stagger(j, t, { t0: .3 + i * .1, step: .08 });
        if (fk <= 0) return;
        ctx.save(); ctx.globalAlpha *= fk;
        const fy = cy + 292 + j * 62, cx0 = rtl ? x + cw - 26 : x + 26;
        ctx.strokeStyle = C.green; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath();
        if (rtl) { ctx.moveTo(cx0, fy); ctx.lineTo(cx0 - 10, fy + 10); ctx.lineTo(cx0 - 24, fy - 6); }
        else { ctx.moveTo(cx0, fy); ctx.lineTo(cx0 + 10, fy + 10); ctx.lineTo(cx0 + 24, fy - 6); }
        ctx.stroke();
        fit(f, rtl ? x + cw - 46 : x + 46, fy + 6, 34, cw - 92, { c: MUT2, font: F.ui, w: 600, align: rtl ? 'right' : 'left' });
        ctx.restore();
      });
      ctx.restore();
    });
    const target = boxes.find((_, i) => plans[i].best) || boxes[Math.min(1, boxes.length - 1)];
    if (target) {
      const tx = target[0] + target[2] * .5, ty = target[1] + target[3] * .80;
      M.cursorMove([[rtl ? bx + 40 : bx + bw - 40, by + bh - 30], [tx + 120, ty + 130], [tx + 6, ty + 6]],
        t, { t0: .35, t1: clickAt, clickAt });
      const ck = pop(t, doneAt, doneAt + .55);
      if (ck > 0) {
        ctx.save(); ctx.globalAlpha *= Math.min(1, ck); ctx.translate(tx, ty - 40); ctx.scale(ck, ck);
        ctx.beginPath(); ctx.arc(0, 0, 30, 0, 7); ctx.fillStyle = C.green; ctx.fill();
        ctx.restore();
        icCheck(tx, ty - 40, .5, '#fff');
      }
    }
    const p = seg(t, doneAt, doneAt + 1.1);
    if (p > 0) {
      const barY = by + bh - 72;
      M.barFill(bx + 34, barY, bw - 68, 26, E.out(p), { col: C.org });
      T(barLabel, rtl ? bx + bw - 34 : bx + 34, barY - 36, { size: 32, c: C.mut, font: F.ui, w: 600, align: rtl ? 'right' : 'left' });
      T(Math.round(E.out(p) * 100) + '%', rtl ? bx + 34 : bx + bw - 34, barY - 36, { size: 32, c: C.ink, font: 'Inter', w: 700, align: rtl ? 'left' : 'right' });
    }
  }
  // ==========================================================================
  // 3. codeTyping — dark editor card, typewriter, syntax colours, caret.
  //    lines: [{n?: '1', toks: [[text, kind]]}]  kind: kw|id|num|str|com|fn|op
  //    Reference: the Cloudflare security demo's code editor beat.
  // ==========================================================================
  function codeTyping(rect, lines, t, o = {}) {
    const { url = 'editor', lang = 'en', cps = 34, t0 = .15, alpha = 1, tab = 'index.js',
      accent = C.org } = o;
    const F = faces(lang);
    const [x, y, w, h] = rect;
    if (alpha <= 0) return;
    const COLP = { kw: '#ff9f5a', id: '#dbe3f4', num: '#8fd3ff', str: '#9ce6a4', com: '#7f8aa3',
      fn: '#ffd479', op: '#c3cadb', prop: '#c7a8ff' };
    ctx.save(); ctx.globalAlpha *= alpha;
    // editor chrome: dark card with a tab strip, like a real IDE
    card(x, y, w, h, { r: 26, fill: '#1e2433', shadow: true, border: false });
    rr(x, y, w, 62, 26); ctx.fillStyle = '#262e42'; ctx.fill();
    ctx.fillStyle = '#1e2433'; ctx.fillRect(x, y + 34, w, 28);
    ['#ff5f57', '#febc2e', '#28c840'].forEach((c, i) => { ctx.beginPath(); ctx.arc(x + 34 + i * 28, y + 31, 8, 0, 7); ctx.fillStyle = c; ctx.fill(); });
    T(tab, x + 140, y + 31, { size: 24, c: '#c3cadb', font: 'Inter', w: 600, align: 'left' });
    T(url, x + w - 26, y + 31, { size: 22, c: '#6b7688', font: 'Inter', w: 500, align: 'right' });
    // typing: characters accumulate across the whole listing at `cps`
    let budget = Math.max(0, Math.floor((t - t0) * cps));
    const lh = Math.min(46, (h - 120) / Math.max(lines.length, 1));
    let caret = null;
    lines.forEach((ln, i) => {
      const ly = y + 112 + i * lh;
      T(String(i + 1), x + 40, ly, { size: 20, c: '#5b6577', font: 'Inter', w: 500, align: 'right' });
      if (budget <= 0) return;
      let cx = x + 74;
      (ln.toks || []).forEach(([s, kind]) => {
        if (budget <= 0) return;
        const part = s.slice(0, budget);
        budget -= s.length;
        if (part) T(part, cx, ly, { size: 25, c: COLP[kind] || '#dbe3f4', font: 'Inter', w: 500, align: 'left', rtl: false });
        cx += tw_(part, 25, 'Inter', 500) + (kind === 'op' ? 2 : 1);
        if (budget <= 0) caret = [cx, ly];
      });
    });
    if (caret) { ctx.fillStyle = accent; ctx.fillRect(caret[0], caret[1] - 16, 3, 32); }
    ctx.restore();
  }

  // ==========================================================================
  // 4. tableEvents — an events table whose rows build and whose status chips pop
  //    rows: [{time, rule, action:{text,fg,bg}, ip, col?}]
  //    Reference: Cloudflare demo's security-events table with Blocked chips.
  // ==========================================================================
  function tableEvents(rect, rows, t, o = {}) {
    const { url = 'security.example.com/events', lang = 'en', alpha = 1, t0 = .1, step = .2,
      cols = null } = o;
    const F = faces(lang), body = shell(rect, { url, alpha });
    if (!body) return;
    const [bx, by, bw, bh] = body;
    ctx.save(); ctx.beginPath(); ctx.roundRect(bx, by, bw, bh, 18); ctx.clip();
    // table header
    const C1 = cols || [
      { w: .18, t: 'time' }, { w: .40, t: 'rule' }, { w: .22, t: 'ip' }, { w: .20, t: 'action' }];
    let hx = bx + 26;
    const hh = rise(t, 0, .25);
    ctx.save(); ctx.globalAlpha *= hh;
    C1.forEach(c => {
      T(c.t, hx, by + 34, { size: 21, c: '#9aa3b6', font: F.ui, w: 700, align: 'left' });
      hx += (bw - 52) * c.w;
    });
    ctx.restore();
    const rowH = Math.min(92, (bh - 70) / Math.max(rows.length, 1));
    rows.forEach((r, i) => {
      const k = M.stagger(i, t, { t0, step });
      if (k <= 0) return;
      const y = by + 66 + i * rowH + rowH / 2;
      ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 14);
      ctx.strokeStyle = '#eef0f7'; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(bx + 20, y - rowH / 2); ctx.lineTo(bx + bw - 20, y - rowH / 2); ctx.stroke();
      let x = bx + 26;
      const cells = [r.time, r.rule, r.ip];
      cells.forEach((s, j) => {
        if (s !== undefined) fit(s, x, y, 23, (bw - 52) * C1[j].w - 10, { c: j === 1 ? C.ink : MUT2, font: F.ui, w: j === 1 ? 600 : 500, align: 'left' });
        x += (bw - 52) * C1[j].w;
      });
      if (r.action) {
        const bk = M.stagger(i, t, { t0: t0 + .12, step, dur: .5 });
        const a = r.action;
        badge(x + 54, y, a.text, a.fg || '#fff', a.bg || C.green, bk, 22);
      }
      ctx.restore();
    });
    ctx.restore();
  }

  // ==========================================================================
  // 5. mapCard — vector map plate + pins + route + a floating info card.
  //    o: {pins:[{x,y,label,col,side}], route:[[x,y]..], routeProg?, info:{title,rows},
  //        title?, sea?}  x,y are 0..1 inside the plate
  //    Reference: Mu'tah's map beats (map plate is this same construction).
  // ==========================================================================
  function mapCard(rect, o, t) {
    const { pins = [], route = null, title = null, subtitle = null, info = null,
      alpha = 1, routeProg = 1, lang = 'en', infoAt = 1.0 } = o;
    const F = faces(lang);
    const [x, y, w, h] = rect;
    if (alpha <= 0) return;
    const k0 = rise(t, 0, .35);
    ctx.save(); ctx.globalAlpha *= k0 * alpha;
    card(x, y, w, h, { r: 34, fill: '#fbfdff' });
    ctx.save(); rr(x + 1, y + 1, w - 2, h - 2, 34); ctx.clip();
    ctx.fillStyle = '#f1f6ec'; ctx.fillRect(x, y, w, h);
    // faint land grid, so the plate reads as a map and not as a blank card
    ctx.strokeStyle = 'rgba(120,150,120,.13)'; ctx.lineWidth = 2;
    for (let i = 1; i < 8; i++) {
      ctx.beginPath(); ctx.moveTo(x + w * i / 8, y); ctx.lineTo(x + w * i / 8, y + h); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(x, y + h * i / 8); ctx.lineTo(x + w, y + h * i / 8); ctx.stroke();
    }
    if (title) {
      T(title, x + 30, y + 42, { size: 28, c: '#4b5563', font: F.head, w: 700, align: 'left' });
    }
    if (subtitle) T(subtitle, x + w - 30, y + 42, { size: 22, c: '#8b93a7', font: F.ui, w: 600, align: 'right' });
    // route, drawn left→right up to routeProg
    if (route && route.length > 1) {
      const p = E.out(seg(t, .2, .2 + 1.0)) * clamp(routeProg);
      ctx.save(); ctx.strokeStyle = C.org; ctx.lineWidth = 7; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
      ctx.setLineDash([16, 12]); ctx.lineDashOffset = -(t * 40);
      ctx.beginPath();
      const segs = route.length - 1, end = p * segs;
      route.forEach((pt, i) => {
        const px = x + pt[0] * w, py = y + pt[1] * h;
        if (i === 0) ctx.moveTo(px, py);
        else if (i <= end) ctx.lineTo(px, py);
        else { const f = end - (i - 1); ctx.lineTo(lerp(x + route[i - 1][0] * w, px, f), lerp(y + route[i - 1][1] * h, py, f)); }
      });
      ctx.stroke(); ctx.setLineDash([]); ctx.restore();
    }
    // pins, each popped in turn
    pins.forEach((p, i) => {
      const k = pop(t, .25 + i * .16, .8 + i * .16);
      if (k <= 0) return;
      const px = x + p.x * w, py = y + p.y * h;
      ctx.save(); ctx.globalAlpha *= Math.min(1, k); ctx.translate(px, py); ctx.scale(k, k);
      ctx.strokeStyle = 'rgba(239,76,74,.30)'; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.arc(0, 0, 24, 0, 7); ctx.stroke();
      ctx.strokeStyle = p.col || C.red; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, -34); ctx.stroke();
      ctx.beginPath(); ctx.arc(0, -46, 17, 0, 7); ctx.fillStyle = p.col || C.red; ctx.fill();
      ctx.beginPath(); ctx.arc(0, -46, 6, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.restore();
      if (p.label) {
        ctx.save(); ctx.globalAlpha *= Math.min(1, k);
        ctx.shadowColor = 'rgba(255,255,255,.95)'; ctx.shadowBlur = 12;
        T(p.label, px + (p.side === 'left' ? -26 : 26), py + 22,
          { size: 25, c: '#3d4a63', font: F.ui, w: 700, align: p.side === 'left' ? 'right' : 'left' });
        ctx.restore();
      }
    });
    // the info card that answers "what is this place"
    if (info) {
      const ik = rise(t, infoAt, infoAt + .4);
      if (ik > 0) {
        ctx.save(); ctx.globalAlpha *= ik; ctx.translate(0, (1 - ik) * 30);
        const iw = Math.min(620, w - 60), ih = 96 + (info.rows || []).length * 40;
        const ix = x + (w - iw) / 2, iy = y + h - ih - 28;
        card(ix, iy, iw, ih, { r: 22, fill: '#fff' });
        T(info.title, ix + 26, iy + 40, { size: 28, c: C.ink, font: F.head, w: 700, align: 'left' });
        (info.rows || []).forEach((r, i) => {
          fit(r, ix + 26, iy + 84 + i * 40, 24, iw - 52, { c: MUT2, font: F.ui, w: 600, align: 'left' });
        });
        ctx.restore();
      }
    }
    ctx.restore();
    ctx.restore();
  }

  // ==========================================================================
  // 6. timelineDots — points on a rule, dots that fill, a marker that travels
  //    points: [{at:0..1, label, sub?, col?}]
  //    Reference: Cloudflare demo's timeline (2004 / 2010 / today).
  // ==========================================================================
  function timelineDots(rect, points, t, o = {}) {
    const { alpha = 1, lang = 'en', t0 = .1, step = .2, grow = .4, markAt = null } = o;
    const F = faces(lang), rtl = RTL(o);
    const [x, y, w, h] = rect;
    if (alpha <= 0) return;
    const ly = y + h * .52, at = a => x + 40 + (rtl ? 1 - a : a) * (w - 80);
    ctx.save(); ctx.globalAlpha *= alpha * rise(t, 0, .3);
    ctx.strokeStyle = '#cfd6e6'; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x + 40, ly); ctx.lineTo(x + w - 40, ly); ctx.stroke();
    ctx.restore();
    points.forEach((p, i) => {
      const k = pop(t, t0 + i * step, t0 + i * step + grow);
      if (k <= 0) return;
      const px = at(p.at);
      const col = p.col || C.ink;
      ctx.save(); ctx.globalAlpha *= Math.min(1, k);
      // clamp the label inside the card: the end dots sit near the plate edge, and a
      // 52 px label centred on them would push ink past x+w (checker: edge-overflow)
      const lab = String(p.label);
      const lw = tw_(lab, 52, F.head, 800), sw = p.sub ? tw_(p.sub, 36, F.ui, 600) : 0;
      const lx = Math.max(x + 30 + lw / 2, Math.min(x + w - 30 - lw / 2, px));
      const sx = Math.max(x + 30 + sw / 2, Math.min(x + w - 30 - sw / 2, px));
      if (p.up === false) {
        T(lab, lx, ly + (p.sub ? 122 : 78), { size: 52, c: col, font: F.head, w: 800 });
        if (p.sub) T(p.sub, sx, ly + 172, { size: 36, c: C.mut, font: F.ui, w: 600 });
      } else {
        T(lab, lx, ly - (p.sub ? 122 : 78), { size: 52, c: col, font: F.head, w: 800 });
        if (p.sub) T(p.sub, sx, ly - 172, { size: 36, c: C.mut, font: F.ui, w: 600 });
      }
      ctx.translate(px, ly); ctx.scale(k, k); ctx.translate(-px, -ly);
      ctx.beginPath(); ctx.arc(px, ly, 18, 0, 7); ctx.fillStyle = '#fff'; ctx.fill();
      ctx.strokeStyle = col; ctx.lineWidth = 7; ctx.stroke();
      ctx.beginPath(); ctx.arc(px, ly, 8, 0, 7); ctx.fillStyle = col; ctx.fill();
      ctx.restore();
    });
    if (markAt !== null) {
      const s0 = rtl ? at(1) : at(0), mx = lerp(s0, rtl ? at(0) : at(1), E.io(seg(t, markAt, markAt + 1.5)));
      ctx.save(); ctx.globalAlpha *= .95;
      ctx.strokeStyle = C.org; ctx.lineWidth = 7; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(s0, ly); ctx.lineTo(mx, ly); ctx.stroke();
      ctx.beginPath(); ctx.arc(mx, ly, 13, 0, 7); ctx.fillStyle = C.org; ctx.fill();
      ctx.restore();
    }
  }
  // ==========================================================================
  // 7. progressiveCards — ONE card across beats; items accumulate, then change
  //    state. This is Mu'tah's structure: the layout holds still while content
  //    grows, so consecutive beats feel like one screen being written into.
  //    items: [{n, title, sub?, icon?, chip?}]
  //    o.at: [t0 for each item]; o.stateAt: when the state chip flips
  // ==========================================================================
  function progressiveCards(rect, items, t, o = {}) {
    const { alpha = 1, lang = 'en', at = null, step = .24, stateAt = null, stateOf = null,
      title = null, rowH = null, size = 34 } = o;
    const F = faces(lang), rtl = RTL(o);
    const [x, y, w, h] = rect;
    if (alpha <= 0) return;
    ctx.save(); ctx.globalAlpha *= alpha * rise(t, 0, .28);
    card(x, y, w, h, { r: 32, fill: '#fff' });
    if (title) T(title, x + w / 2, y + 60, { size: 42, c: C.mut, font: F.head, w: 700 });
    ctx.restore();
    const inner = h - (title ? 128 : 60);
    let rh = rowH || Math.min(132, inner / Math.max(items.length, 1));
    if (rh * items.length > inner) rh = inner / items.length;
    const pad = Math.max(6, rh * .09);
    items.forEach((it, i) => {
      const d = at ? at[i] : .08 + i * step;
      const k = pop(t, d, d + .45);
      if (k <= 0) return;
      const ry = y + (title ? 116 : 46) + i * rh + rh / 2;
      ctx.save(); ctx.globalAlpha *= Math.min(1, k); ctx.translate(0, (1 - k) * 12);
      rr(x + 26, ry - rh / 2 + pad, w - 52, rh - pad * 2, 22);
      ctx.fillStyle = i === 0 ? '#fff4e8' : '#f6f8fd'; ctx.fill();
      const cx0 = rtl ? x + w - 78 : x + 78;
      ctx.beginPath(); ctx.arc(cx0, ry, 26, 0, 7); ctx.fillStyle = i === 0 ? C.org : '#c3cadb'; ctx.fill();
      T(String(it.n !== undefined ? it.n : i + 1), cx0, ry + 1, { size: 38, c: '#fff', font: 'Inter', w: 800 });
      const tx = rtl ? x + w - 120 : x + 120, maxW = w - 330;
      fit(it.title, tx, it.sub ? ry - 18 : ry, size, maxW, { c: C.ink, font: F.head, w: 700, align: rtl ? 'right' : 'left' });
      if (it.sub) fit(it.sub, tx, ry + 32, 36, maxW, { c: MUT2, font: F.ui, w: 600, align: rtl ? 'right' : 'left' });
      if (it.icon && icons[it.icon]) icons[it.icon](rtl ? x + 86 : x + w - 86, ry, .66);
      ctx.restore();
      const st = stateAt !== null ? (stateOf ? stateOf(i) : it.chip) : null;
      if (st && stateAt !== null) {
        const sk = pop(t, stateAt + i * .1, stateAt + i * .1 + .45);
        if (sk > 0) {
          ctx.save(); ctx.globalAlpha *= Math.min(1, sk);
          const tw = tw_(st.text, 34, F.ui, 700), bw2 = tw + 56;
          const bx2 = rtl ? x + 86 + bw2 / 2 : x + w - 86 - bw2 / 2;
          rr(bx2 - bw2 / 2, ry + rh * .26, bw2, 56, 28); ctx.fillStyle = st.bg || '#ffe8e7'; ctx.fill();
          T(st.text, bx2, ry + rh * .26 + 29, { size: 34, c: st.fg || C.red, font: F.ui, w: 700 });
          ctx.restore();
        }
      }
    });
  }
  // ==========================================================================
  // 8. dotArmy — a grid of dots as a count. o.count fills in, o.cols sets the
  //    block shape, o.to/cols2 re-form it, o.arrow draws a retreat arrow.
  //    Reference: Mu'tah's 3000 / 10 000 / 100 000 dot blocks on one scale.
  // ==========================================================================
  function dotArmy(rect, o, t) {
    const { count = 3000, cols = 60, pitch = 10, r = 4, col = C.org, alpha = 1, t0 = .08,
      label = null, labelCol = null, arrow = null, scale = 1, to = null, morphAt = null,
      maxCount = null } = o;
    const [x, y, w, h] = rect;
    if (alpha <= 0) return;
    const total = maxCount || count;
    const rows = Math.ceil(total / cols);
    const pitchX = Math.min(pitch * scale, (w - 40) / cols), pitchY = Math.min(pitch * scale, (h - 40) / Math.max(rows, 1));
    const u = E.out(seg(t, t0, t0 + 1.0));
    const n = Math.round(count * u);
    ctx.save(); ctx.globalAlpha *= alpha; ctx.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const c = i % cols, row = Math.floor(i / cols);
      let px = x + 20 + c * pitchX, py = y + 20 + row * pitchY;
      if (to && morphAt !== null) {
        // formation change: dots slide to the second block
        const m = E.io(seg(t, morphAt, morphAt + .8));
        const c2 = to.cols || cols, row2 = Math.floor(i / c2), col2 = i % c2;
        const px2 = x + 20 + col2 * Math.min((to.pitch || pitch) * scale, (w - 40) / c2);
        const py2 = y + 20 + row2 * Math.min((to.pitch || pitch) * scale, (h - 40) / Math.max(Math.ceil(total / c2), 1));
        px = lerp(px, px2, m); py = lerp(py, py2, m);
      }
      ctx.beginPath(); ctx.arc(px, py, r, 0, 7); ctx.fill();
    }
    ctx.restore();
    if (label) {
      const k = rise(t, t0 + .7, t0 + 1.1);
      if (k > 0) {
        ctx.save(); ctx.globalAlpha *= k;
        const tw = tw_(label, 32, 'Inter', 800) + 56;
        rr(x + w / 2 - tw / 2, y + h + 14, tw, 60, 30);
        ctx.fillStyle = '#fff4e8'; ctx.fill();
        T(label, x + w / 2, y + h + 45, { size: 32, c: labelCol || C.orgD, font: 'Inter', w: 800 });
        ctx.restore();
      }
    }
    if (arrow) {
      const ak = seg(t, t0 + .9, t0 + 1.6);
      if (ak > 0) M.dashedArrow(arrow[0], arrow[1], arrow[2], arrow[3], t, { t0: t0 + .9, prog: ak, col: C.org, lw: 9 });
    }
  }

  // ==========================================================================
  // 9. personChips — initials avatar + name + role, staggered in.
  //    people: [{name, role, initials?, col?}]
  //    Reference: Mu'tah's leader rows, plus the demo's person cards.
  // ==========================================================================
  function personChips(rect, people, t, o = {}) {
    const { alpha = 1, lang = 'en', t0 = .08, step = .16, cols = 1, cards = true } = o;
    const F = faces(lang), rtl = RTL(o);
    const [x, y, w, h] = rect;
    if (alpha <= 0) return;
    const rowH = Math.min(280, h / Math.max(Math.ceil(people.length / cols), 1));
    const cw = w / cols;
    people.forEach((p, i) => {
      const k = M.stagger(i, t, { t0, step, dur: .4 });
      if (k <= 0) return;
      const cx = x + (rtl ? cols - 1 - (i % cols) : i % cols) * cw, ry = y + Math.floor(i / cols) * rowH;
      ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 18);
      if (cards) card(cx + 8, ry + 8, cw - 16, rowH - 16, { r: 26, fill: '#fff' });
      const ax = rtl ? cx + cw - 90 : cx + 90, ay = ry + rowH / 2;
      avatar(ax, ay, 40, p.initials || p.name.slice(0, 2), p.col || C.blue);
      const tx = rtl ? ax - 66 : ax + 66;
      fit(p.name, tx, ay - 22, 48, cw - 250, { c: C.ink, font: F.head, w: 700, align: rtl ? 'right' : 'left' });
      if (p.role) fit(p.role, tx, ay + 32, 36, cw - 250, { c: MUT2, font: F.ui, w: 600, align: rtl ? 'right' : 'left' });
      if (p.chip) {
        const tw = tw_(p.chip, 32, F.ui, 700) + 52;
        const chx = rtl ? cx + 28 : cx + cw - 28 - tw;
        rr(chx, ay - 27, tw, 54, 27); ctx.fillStyle = '#eef2fb'; ctx.fill();
        T(p.chip, chx + tw / 2, ay + 1, { size: 32, c: C.blue, font: F.ui, w: 700 });
      }
      ctx.restore();
    });
  }
  // ==========================================================================
  // 10. statCards — big numbers that count up, with an icon and a label.
  //     cards: [{to, from?, fmt?, label, sub?, icon?, col?}]
  // ==========================================================================
  function statCards(rect, cards, t, o = {}) {
    const { alpha = 1, lang = 'en', t0 = .08, step = .14, cols = 1, valueSize = 68 } = o;
    const F = faces(lang), rtl = RTL(o);
    const [x, y, w, h] = rect;
    if (alpha <= 0) return;
    const rows = Math.ceil(cards.length / cols), cw = w / cols, chh = h / rows;
    cards.forEach((cd, i) => {
      const k = M.stagger(i, t, { t0, step, dur: .45 });
      if (k <= 0) return;
      const cx = x + (i % cols) * cw, ry = y + Math.floor(i / cols) * chh;
      ctx.save(); ctx.globalAlpha *= k; ctx.translate(0, (1 - k) * 16);
      card(cx + 10, ry + 10, cw - 20, chh - 20, { r: 26, fill: '#fff' });
      const col = cd.col || C.org;
      if (cd.icon && icons[cd.icon]) icons[cd.icon](rtl ? cx + cw - 82 : cx + 82, ry + chh / 2, .7, col);
      const val = M.countUp(cd.from || 0, cd.to, t, {
        t0: t0 + i * step + .1, dur: 1.0, fmt: cd.fmt || (v => Math.round(v).toLocaleString('en-US')),
      });
      const tx = rtl ? cx + cw - 156 : cx + 156;
      fit(String(val), tx, ry + chh / 2 - 20, valueSize, cw - 250, { c: col, font: 'Inter', w: 800, align: rtl ? 'right' : 'left' });
      if (cd.label) fit(cd.label, tx, ry + chh / 2 + 58, 42, cw - 250, { c: C.ink, font: F.ui, w: 600, align: rtl ? 'right' : 'left' });
      if (cd.sub) fit(cd.sub, tx, ry + chh / 2 + 106, 32, cw - 250, { c: C.mut, font: F.ui, w: 500, align: rtl ? 'right' : 'left' });
      ctx.restore();
    });
  }
  return { faces, fit, layout, shell, avatar, badge, icons,
    uiList, planPicker, codeTyping, tableEvents, mapCard, timelineDots,
    progressiveCards, dotArmy, personChips, statCards };
})();
