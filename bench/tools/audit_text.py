#!/usr/bin/env python3
"""Layout audit on the text the scene really drew (tools/textbox.mjs output).

Catches what a screenshot review catches slowly: text clipped by the canvas edge,
text that collides with other text, a label that runs past its card, and content
that leaks into the caption band. Exit 1 on any FAIL so it can gate a build.

usage: python3 tools/audit_text.py out/textboxes.json [--card 70,430,1010,1320]
"""
import json, sys, argparse

SAFE = (24, 24, 696, 1256)      # canvas safe area for 720x1280
CAP_TOP = 1490                  # captions live below this line
MIN_OVERLAP = 6                 # px of overlap in BOTH axes before it counts


def ov(a, b):
    dx = min(a['x1'], b['x1']) - max(a['x0'], b['x0'])
    dy = min(a['y1'], b['y1']) - max(a['y0'], b['y0'])
    return dx, dy


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('json')
    ap.add_argument('--card', default=None, help='x0,y0,x1,y1 region that body text must stay inside')
    ap.add_argument('--scale', type=float, default=1.5, help='canvas px per output px (1080/720)')
    ap.add_argument('--no-lowfill', action='store_true',
                    help='skip the LOWFILL heuristic: scenes built around a screenshot or an '
                         'illustration legitimately carry little text, so "no text in the lower '
                         'half" is not a defect there')
    a = ap.parse_args()
    d = json.load(open(a.json))
    card = [float(v) for v in a.card.split(',')] if a.card else None
    # the canvas draws at 1080x1920 and the video is 720x1280: normalise to output pixels
    for s in d['samples']:
        for b in s['boxes']:
            for k in ('x0', 'x1', 'y0', 'y1', 'size'):
                b[k] = b[k] / a.scale
    fails = []
    for s in d['samples']:
        t = s['t']
        bs = [b for b in s['boxes'] if b['s'].strip()]
        for b in bs:
            if b['x0'] < SAFE[0] - 1 or b['x1'] > SAFE[2] + 1:
                fails.append(f"t={t} CLIP-X  {b['s'][:40]!r} x={b['x0']:.0f}..{b['x1']:.0f}")
            if b['y0'] < SAFE[1] - 1:
                fails.append(f"t={t} CLIP-TOP {b['s'][:40]!r} y={b['y0']:.0f}")
            if CAP_TOP <= b['y0'] <= 1470:
                fails.append(f"t={t} BAND    {b['s'][:40]!r} y={b['y0']:.0f} sits in the caption band edge")
            if card and b['y0'] > card[1] and b['y1'] < card[3]:
                if b['x0'] < card[0] - 1 or b['x1'] > card[2] + 1:
                    fails.append(f"t={t} CARD    {b['s'][:40]!r} x={b['x0']:.0f}..{b['x1']:.0f} outside card {card}")
        for i in range(len(bs)):
            for j in range(i + 1, len(bs)):
                dx, dy = ov(bs[i], bs[j])
                if dx > MIN_OVERLAP and dy > MIN_OVERLAP:
                    fails.append(f"t={t} OVERLAP {bs[i]['s'][:28]!r} x {bs[j]['s'][:28]!r} "
                                 f"({dx:.0f}x{dy:.0f}px)")
    # report density too: a scene whose text never gets past 60% of the frame height is bottom-empty
    for s in ([] if a.no_lowfill else d['samples']):
        ys = [b['y1'] for b in s['boxes'] if b['s'].strip()]
        if ys and max(ys) < d['h'] * 0.60:
            fails.append(f"t={s['t']} LOWFILL lowest text ends at y={max(ys):.0f} of {d['h']}")
    print(f"samples {len(d['samples'])}  texts {sum(len(s['boxes']) for s in d['samples'])}")
    for f in fails:
        print('  FAIL ' + f)
    print('TEXT AUDIT ' + ('PASS' if not fails else f'FAIL ({len(fails)})'))
    sys.exit(1 if fails else 0)


if __name__ == '__main__':
    main()