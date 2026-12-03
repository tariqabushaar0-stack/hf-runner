#!/usr/bin/env python3
"""Mid-beat contact sheet: one tile per beat, at the *middle* of that beat, plus an
extra final-state tile for any beat that is still visibly moving at its own end
(count-up numbers land here, which is why a sampled mid-talk frame can show "7 %"
when the beat finally reads "30 %").

Usage:
  python3 tools/sheet.py VIDEO --config src/config.js --out projects/qr/sheet.jpg
         [--max 12] [--cols 4] [--final-diff 3.0] [--max-extra 4] [--label-prefix '']
Exit: 0 always (it is a report, not a gate) unless the video/config cannot be read.

Frames are decoded with ffmpeg into the task's TMPDIR and deleted afterwards; only the
sheet JPEG is written.
"""
import json
import os
import re
import shutil
import subprocess
import sys
import tempfile

from PIL import Image, ImageDraw


def parse_args():
    o = dict(config='src/config.js', out='out/sheet.jpg', max=12, cols=4,
             final_diff=3.0, max_extra=4, video=None)
    i = 1
    while i < len(sys.argv):
        a = sys.argv[i]
        if a.startswith('--'):
            k = a[2:].replace('-', '_')
            v = sys.argv[i + 1] if i + 1 < len(sys.argv) else ''
            o[k] = int(v) if k in ('max', 'cols', 'max_extra') else (float(v) if k == 'final_diff' else v)
            i += 2
        else:
            if o['video'] is None:
                o['video'] = a
            i += 1
    return o


def load_cfg(path):
    src = open(path, encoding='utf-8').read()
    return json.loads(re.search(r'=\s*(\{.*\});', src, re.S).group(1))


def frame(video, t, tmp):
    p = os.path.join(tmp, f'f{t:.3f}.png')
    r = subprocess.run(['ffmpeg', '-v', 'error', '-ss', f'{t:.3f}', '-i', video,
                        '-frames:v', '1', '-y', p], capture_output=True)
    if r.returncode != 0 or not os.path.exists(p):
        return None
    return Image.open(p).convert('RGB')


def diff01(a, b):
    """Mean abs difference (0-255) of two frames at 135x240 grayscale."""
    sa = a.convert('L').resize((135, 240), Image.BILINEAR)
    sb = b.convert('L').resize((135, 240), Image.BILINEAR)
    da, db = sa.tobytes(), sb.tobytes()
    return sum(abs(x - y) for x, y in zip(da, db)) / len(da)


def main():
    o = parse_args()
    if not o['video']:
        print('sheet: no video given')
        return 2
    cfg = load_cfg(o['config'])
    durs = [float(x) for x in cfg['dur']]
    starts, acc = [], 0.0
    for d in durs:
        starts.append(round(acc, 3))
        acc += d
    beats = [dict(i=i, start=starts[i], dur=durs[i]) for i in range(len(durs))]
    chosen = beats
    dropped = []
    if len(beats) > o['max']:
        # keep the 12 longest beats: a beat that is under half a second carries least on screen
        chosen = sorted(sorted(beats, key=lambda b: -b['dur'])[:o['max']], key=lambda b: b['i'])
        dropped = [b for b in beats if b not in chosen]
    tmp = tempfile.mkdtemp(prefix='sheet-', dir=os.environ.get('TMPDIR') or None)
    try:
        tiles = []
        for b in chosen:
            mid = b['start'] + b['dur'] * 0.55
            end = max(b['start'] + 0.05, b['start'] + b['dur'] - 0.15)
            im_mid = frame(o['video'], mid, tmp)
            im_end = frame(o['video'], end, tmp)
            if im_mid is None:
                continue
            tiles.append((b, mid, im_mid, 'mid'))
            if im_end is not None:
                dlt = diff01(im_mid, im_end)
                b['end_diff'] = round(dlt, 2)
                # still moving at its own end -> the mid frame is not the beat's final state
                if dlt >= o['final_diff'] and len(tiles) < o['max'] + o['max_extra']:
                    tiles.append((b, end, im_end, 'final'))
        tiles.sort(key=lambda x: (x[0]['i'], 0 if x[3] == 'mid' else 1))
        tw = max(160, min(270, 1080 // max(1, o['cols'])))
        th = int(tw * 1920 / 1080)
        rows = (len(tiles) + o['cols'] - 1) // o['cols']
        sheet = Image.new('RGB', (tw * o['cols'], (th + 26) * rows), 'white')
        dr = ImageDraw.Draw(sheet)
        for k, (b, t, im, kind) in enumerate(tiles):
            x, y = (k % o['cols']) * tw, (k // o['cols']) * (th + 26)
            sheet.paste(im.resize((tw, th), Image.LANCZOS), (x, y + 26))
            dr.text((x + 5, y + 7), f"beat {b['i'] + 1} {kind} {t:.2f}s", fill='black')
        os.makedirs(os.path.dirname(o['out']) or '.', exist_ok=True)
        sheet.save(o['out'], quality=84, optimize=True)
        print(f"sheet {o['out']} {sheet.size[0]}x{sheet.size[1]} tiles={len(tiles)} "
              f"{os.path.getsize(o['out'])}b")
        print(f"  beats {len(beats)}, columns {o['cols']}, mid at 0.55*D, "
              f"final-state when mid-vs-end diff >= {o['final_diff']}")
        for b in chosen:
            print(f"  beat {b['i'] + 1:2d} start={b['start']:6.2f} dur={b['dur']:5.2f} "
                  f"end_diff={b.get('end_diff', 'n/a')}")
        if dropped:
            print('  dropped (shortest, over --max): ' +
                  ', '.join(f"beat {b['i'] + 1} {b['dur']:.2f}s" for b in dropped))
        return 0
    finally:
        shutil.rmtree(tmp, ignore_errors=True)


sys.exit(main())
