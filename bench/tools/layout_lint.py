#!/usr/bin/env python3
"""Layout lint on the drawn glyph boxes — the eyeball checklist, mechanised.

Usage:
  python3 tools/layout_lint.py [--boxes out/textboxes.json] [--json out/layout_lint.json]
         [--min-px 26] [--warn-px 32] [--max-band 260] [--band-frac 0.42]
         [--max-off 24] [--fade-min 0.85] [--safe 20]
Exit: 0 = clean (warnings allowed), 1 = defects, 2 = input missing.

The box table comes from tools/textbox.mjs, which hooks fillText/strokeText and records the
real ink box, px size, alignment and the live ctx.globalAlpha of every string drawn at each
sampled time, plus a per-sample row-ink profile of the canvas. Sample each beat three times:
0.55*D (mid), 0.80*D (settled) and D-0.12 (inside the exit fade). The mid sample catches
layout holes, the settled sample catches text that never finished fading in.

Checks, and the defect class each one exists to catch:
  min_px   a string below --min-px ............................ text too small to read
           (strings of <=3 chars, i.e. unit labels, get a 20px floor by design)
  band     empty vertical strip inside the content area ...... content floats, huge hole
           measured on the canvas INK profile, so a card, chart or mock filling the gap
           counts as content; defect above --band-frac of the frame height, warn above
           --max-band px
  edge     ink outside the safe margin ...................... content not centred
           a string whose box crosses --safe px of the frame edge is off the designed
           centre column
  centre   centre-aligned string off the frame centre ....... off-centre headline
           a WARNING, not a defect: a lint cannot see a card's own container, so a label
           centred inside its card is correct and must not be flagged
  rtl      leading punctuation, percent before its number,
           mixed Arabic-Indic/ASCII digits, mixed % glyphs .... RTL punctuation/digit order
           ASCII digits that belong to a Latin identifier (IEC 18004, AIM 1997 v2) are
           exempt: a standard number is written in Latin even inside Arabic text
  caption  zero-span pill, pill crossing its beat end,
           two pills on screen at once ....................... caption overlap
  faded    a string whose max alpha inside its beat < --fade-min  half-faded element

Deliberately NOT checked: whether the content is true, or whether the design is good.
A lint cannot see meaning; that stays a human (or sourced-fact) gate.
"""
import json
import os
import re
import sys

AR = re.compile(r'[\u0600-\u06FF]')
AR_D = re.compile(r'[\u0660-\u0669\u06F0-\u06F9]')
ASCII_D = re.compile(r'[0-9]')
LEAD_PUNCT = set('.,;:!?%٪،؛؟')
NUM = ('min_px', 'warn_px', 'max_band', 'band_frac', 'max_off', 'fade_min', 'safe')


def parse_args():
    o = dict(boxes='out/textboxes.json', json='out/layout_lint.json', min_px=26.0,
             warn_px=32.0, max_band=260.0, band_frac=0.42, max_off=24.0, fade_min=0.85,
             safe=20.0)
    i = 1
    while i < len(sys.argv):
        a = sys.argv[i]
        if a.startswith('--'):
            v = sys.argv[i + 1] if i + 1 < len(sys.argv) else ''
            k = a[2:].replace('-', '_')
            o[k] = float(v) if k in NUM else v
            i += 2
        else:
            i += 1
    return o


def beat_of(t, starts):
    b = 0
    for k, s in enumerate(starts):
        if t >= s - 1e-6:
            b = k
    return b


def latin_ident_digits(s):
    """Span set of ASCII digit runs that belong to a Latin identifier: 'IEC 18004'."""
    return {(m.start(1), m.end(1)) for m in re.finditer(r'[A-Za-z]{2,}[\s/]*([0-9]+)', s)}


def merge(spans, tol=8):
    out = []
    for y0, y1 in sorted(spans):
        if out and y0 - out[-1][1] <= tol:
            out[-1][1] = max(out[-1][1], y1)
        else:
            out.append([y0, y1])
    return out


def main():
    o = parse_args()
    if not os.path.exists(o['boxes']):
        print(f"layout lint: MISSING {o['boxes']} (run tools/textbox.mjs first)")
        return 2
    d = json.load(open(o['boxes'], encoding='utf-8'))
    cfg = d.get('cfg') or {}
    durs = cfg.get('dur') or []
    lead = float(cfg.get('lead', 0.15))
    CAP_GAP = 0.04          # mirrors CAP_GAP in src/clean.js
    CAP_Y = 1560.0
    W, H = d['w'], d['h']
    starts, acc = [], 0.0
    for x in durs:
        starts.append(round(acc, 3))
        acc += x
    samples = d.get('samples', [])
    if not samples or not durs:
        print('layout lint: no samples/beats in the box table')
        return 2

    defects, warns = [], []

    def bad(check, t, msg):
        defects.append(f'{check:8s} t={t:6.2f} {msg}')

    def warn(check, t, msg):
        warns.append(f'{check:8s} t={t:6.2f} {msg}')

    by_beat = {}
    for s in samples:
        by_beat.setdefault(beat_of(s['t'], starts), []).append(s)

    seen_minpx, seen_rtl, seen_centre = set(), set(), set()
    max_gap_seen, gap_src = 0.0, 'none'
    band_defect_px = o['band_frac'] * H

    for s in samples:
        t, boxes = s['t'], s['boxes']
        # ---- min_px -------------------------------------------------------
        for b in boxes:
            k = (b['s'], b['size'])
            if k in seen_minpx:
                continue
            floor = 20.0 if len(b['s'].strip()) <= 3 else o['min_px']
            if b['size'] < floor:
                seen_minpx.add(k)
                bad('min_px', t, f"{b['size']:.0f}px < {floor:.0f}px: {b['s'][:52]!r}")
            elif b['size'] < o['warn_px']:
                seen_minpx.add(k)
                warn('min_px', t, f"{b['size']:.0f}px: {b['s'][:52]!r}")
        # ---- empty vertical band, on the ink profile ----------------------
        ink = [list(map(float, p)) for p in (s.get('ink') or []) if p[1] <= CAP_Y - 60]
        if ink:
            gap_src = 'ink'
        else:   # no ink profile -> fall back to text boxes (weaker, says so)
            ink = [[b['y0'], b['y1']] for b in boxes
                   if b['y1'] < CAP_Y - 60 and b['y1'] > b['y0']]
            gap_src = 'text'
        merged = merge(ink)
        gaps = [(merged[i + 1][0] - merged[i][1], merged[i][1], merged[i + 1][0])
                for i in range(len(merged) - 1)]
        if gaps:
            g, a, b2 = max(gaps, key=lambda x: x[0])
            max_gap_seen = max(max_gap_seen, g)
            if g > band_defect_px:
                bad('band', t, f'empty strip {g:.0f}px between y={a:.0f} and y={b2:.0f} '
                               f'(defect above {band_defect_px:.0f}px = {o["band_frac"]:.2f}*h)')
            elif g > o['max_band']:
                warn('band', t, f'wide empty strip {g:.0f}px between y={a:.0f} and y={b2:.0f}')
        # ---- edge: ink outside the safe margin (the real "not centred" check) ----
        for b in boxes:
            if b['x0'] < o['safe'] - 0.5 or b['x1'] > W - o['safe'] + 0.5:
                k = (b['s'], round(b['x0'] / 20))
                if k not in seen_centre:
                    seen_centre.add(k)
                    bad('edge', t, f"ink x={b['x0']:.0f}..{b['x1']:.0f} crosses the "
                                   f"{o['safe']:.0f}px safe margin: {b['s'][:44]!r}")
        # ---- centre (warning class, see docstring) ------------------------
        union = [min(b['x0'] for b in boxes), max(b['x1'] for b in boxes)] if boxes else [0, 0]
        page_row = (union[1] - union[0]) > 0.70 * W
        for b in boxes:
            if b['a'] != 'center' or (b['x1'] - b['x0']) < 120 or page_row:
                continue
            cx = (b['x0'] + b['x1']) / 2.0
            k = (b['s'], round(cx / 20))
            if abs(cx - W / 2.0) > o['max_off'] and k not in seen_centre:
                seen_centre.add(k)
                warn('centre', t, f"centre {cx:.0f} vs {W / 2:.0f}px (inside a card? not a "
                                  f"defect): {b['s'][:44]!r}")
        # ---- rtl ----------------------------------------------------------
        for b in boxes:
            s2 = b['s'].strip()
            if not s2 or not AR.search(s2) or s2 in seen_rtl:
                continue
            seen_rtl.add(s2)
            if s2[0] in LEAD_PUNCT:
                bad('rtl', t, f'punctuation at the logical start: {s2[:40]!r}')
            for m in re.finditer(r'[%٪]', s2):
                before = s2[:m.start()]
                if not (ASCII_D.search(before[-4:]) or AR_D.search(before[-4:])):
                    bad('rtl', t, f'percent sign with no number before it: {s2[:40]!r}')
            if AR_D.search(s2) and ASCII_D.search(s2):
                exempt = latin_ident_digits(s2)
                loose = [m for m in re.finditer(r'[0-9]+', s2)
                         if (m.start(), m.end()) not in exempt]
                if loose:
                    bad('rtl', t, f'mixed Arabic-Indic and ASCII digits: {s2[:40]!r}')
            if '%' in s2 and '٪' in s2:
                bad('rtl', t, f'mixed percent glyphs: {s2[:40]!r}')
        # ---- caption pill width ------------------------------------------
        for b in boxes:
            if (CAP_Y - 40) < (b['y0'] + b['y1']) / 2 < (CAP_Y + 90):
                wpx = b['x1'] - b['x0']
                if wpx > 940:
                    bad('caption', t, f'pill ink {wpx:.0f}px wide (limit 940): {b["s"][:40]!r}')

    # ---- caption timing (per beat, from the same config the renderer used) --
    for i, dcap in enumerate(cfg.get('captions') or []):
        if i >= len(durs):
            continue
        spans = []
        for j, pill in enumerate(dcap):
            txt, a, bnd = pill[0], pill[1], pill[2]
            t0 = lead + a - 0.05
            t1 = lead + bnd + 0.18
            if j + 1 < len(dcap):
                t1 = min(t1, lead + dcap[j + 1][1] - 0.05 - CAP_GAP)
            spans.append((t0, t1, txt))
            if t1 - t0 <= 1e-6:
                bad('caption', starts[i] + t0, f'zero-length pill (clamped away): {txt[:40]!r}')
            if t1 > durs[i] - 0.02:
                bad('caption', starts[i] + t0,
                    f'pill crosses its beat end by {t1 - durs[i]:.2f}s: {txt[:40]!r}')
        for j in range(len(spans) - 1):
            if spans[j + 1][0] < spans[j][1] - 1e-9:
                bad('caption', starts[i] + spans[j][1],
                    f'overlap: {spans[j][2][:30]!r} / {spans[j + 1][2][:30]!r}')

    # ---- half-faded / never-full-opacity ---------------------------------
    for bi, ss in by_beat.items():
        best = {}
        for s in ss:
            for b in s['boxes']:
                if b['size'] < 20 or b['y1'] > CAP_Y - 40:
                    continue          # pills fade by design at both ends
                key = (b['s'], round(b['x0'] / 40), round(b['y0'] / 40))
                best[key] = max(best.get(key, 0.0), float(b.get('alpha', 1.0)))
        for key, alp in best.items():
            if alp < o['fade_min']:
                bad('faded', starts[bi] + durs[bi] * 0.55,
                    f'max alpha {alp:.2f} < {o["fade_min"]:.2f} within the beat: {key[0][:44]!r}')

    nbox = sum(len(s['boxes']) for s in samples)
    print(f"layout lint {W}x{H} beats={len(durs)} samples={len(samples)} boxes={nbox} "
          f"strings={len(seen_minpx)}")
    print(f"  thresholds min_px={o['min_px']:.0f} band_defect={band_defect_px:.0f}px "
          f"band_warn={o['max_band']:.0f}px safe={o['safe']:.0f}px fade_min={o['fade_min']:.2f}")
    print(f"  largest empty strip seen inside content: {max_gap_seen:.0f}px (from {gap_src})")
    for bad_l in defects:
        print('  DEFECT ' + bad_l)
    for w in warns:
        print('  warn   ' + w)
    print(f"layout lint: {len(defects)} defects, {len(warns)} warnings")
    try:
        os.makedirs(os.path.dirname(o['json']) or '.', exist_ok=True)
        json.dump({'defects': defects, 'warnings': warns, 'max_gap': max_gap_seen,
                   'gap_source': gap_src,
                   'thresholds': {k: o[k] for k in NUM},
                   'beats': len(durs), 'samples': len(samples)}, open(o['json'], 'w'), indent=1)
    except OSError:
        pass
    return 1 if defects else 0


sys.exit(main())
