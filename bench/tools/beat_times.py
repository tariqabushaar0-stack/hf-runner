#!/usr/bin/env python3
"""Print the sample times round.sh hands to tools/textbox.mjs.

Usage: python3 tools/beat_times.py --config src/config.js [--fracs 0.55,0.80] [--tail 0.12]
Output: one comma-separated list on stdout, absolute seconds, three decimals.

Why these times: 0.55*D is the beat's middle (what a viewer reads), 0.80*D is the settled
state (an entrance animation is finished, the exit fade has not begun), and D-0.12 sits
inside the exit fade — layout_lint needs a late sample to prove every element reached full
opacity somewhere inside its own beat.
"""
import json
import re
import sys


def main():
    cfg, fracs, tail = 'src/config.js', [0.55, 0.80], 0.12
    i = 1
    while i < len(sys.argv):
        a = sys.argv[i]
        v = sys.argv[i + 1] if i + 1 < len(sys.argv) else ''
        if a == '--config':
            cfg = v
        elif a == '--fracs':
            fracs = [float(x) for x in v.split(',')]
        elif a == '--tail':
            tail = float(v)
        i += 2
    src = open(cfg, encoding='utf-8').read()
    c = json.loads(re.search(r'=\s*(\{.*\});', src, re.S).group(1))
    acc, out = 0.0, []
    for d in c['dur']:
        d = float(d)
        for f in fracs:
            out.append(round(acc + d * f, 3))
        out.append(round(acc + max(0.02, d - tail), 3))
        acc += d
    out = [t for t in out if t < acc - 0.005]
    print(','.join(f'{t:.3f}' for t in out))


main()
