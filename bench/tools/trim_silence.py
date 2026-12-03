#!/usr/bin/env python3
"""Trailing-silence assertion for the built voice clips.

Usage:
  python3 tools/trim_silence.py [--audio audio] [--max 0.35] [--fix] [--json out/trim.json]
Exit: 0 = every clip under the limit, 1 = at least one clip over it, 2 = nothing to measure.

Why this is an *assertion* and not a trimmer by default:
the engine already trims on purpose — edge-tts keeps TAIL_KEEP=0.30 s and the Colab path
squeezes with keep=0.35 s — and beat lengths in config.js are derived from those exact wav
durations. Cutting the wav again would shift every word timing and desync the caption pills
silently. So the default mode measures and fails loudly; --fix exists only for a clip that
came back long from a broken backend, and it says out loud that the timings must be rebuilt.
"""
import glob
import json
import os
import re
import subprocess
import sys


def parse_args():
    o = dict(audio='audio', max=0.35, fix=False, json='out/trim.json')
    i = 1
    while i < len(sys.argv):
        a = sys.argv[i]
        if a == '--fix':
            o['fix'] = True
            i += 1
            continue
        if a.startswith('--'):
            k = a[2:].replace('-', '_')
            v = sys.argv[i + 1] if i + 1 < len(sys.argv) else ''
            o[k] = float(v) if k == 'max' else v
            i += 2
            continue
        i += 1
    return o


def dur(f):
    return float(subprocess.run(['ffprobe', '-v', 'error', '-show_entries', 'format=duration',
                                 '-of', 'csv=p=0', f], capture_output=True, text=True).stdout.strip())


def silences(f):
    """[(start, end_or_None)] of silence at -35 dB lasting >= 0.15 s."""
    err = subprocess.run(['ffmpeg', '-hide_banner', '-i', f, '-af',
                          'silencedetect=noise=-35dB:d=0.15', '-f', 'null', '-'],
                         capture_output=True, text=True).stderr
    out, cur = [], None
    for m in re.finditer(r'silence_(start|end): ([0-9.]+)', err):
        kind, val = m.group(1), float(m.group(2))
        if kind == 'start':
            cur = val
        elif cur is not None:
            out.append((cur, val))
            cur = None
    if cur is not None:
        out.append((cur, None))       # runs to EOF
    return out


def main():
    o = parse_args()
    files = sorted(glob.glob(os.path.join(o['audio'], 'vo*.wav')),
                   key=lambda p: int(re.search(r'(\d+)', os.path.basename(p)).group(1)))
    if not files:
        print(f'trim_silence: no vo*.wav under {o["audio"]}')
        return 2
    rows, bad = [], []
    for f in files:
        d = dur(f)
        sil = silences(f)
        tail = 0.0
        if sil:
            s, e = sil[-1]
            end = d if e is None else e
            if d - end < 0.06:            # the last silence reaches the end of file
                tail = d - s
        head = sil[0][0] if sil and sil[0][0] < 0.02 else 0.0
        rows.append(dict(clip=os.path.basename(f), dur=round(d, 3), tail=round(tail, 3),
                         head=round(head, 3)))
        if tail > o['max']:
            bad.append(rows[-1])
    print(f'trailing silence (limit {o["max"]:.2f}s) over {len(files)} clips:')
    for r in rows:
        flag = 'OVER' if r['tail'] > o['max'] else 'ok  '
        print(f"  {flag} {r['clip']:12s} dur={r['dur']:6.2f}s tail={r['tail']:5.2f}s "
              f"head={r['head']:4.2f}s")
    worst = max(r['tail'] for r in rows)
    print(f'  max tail {worst:.2f}s, clip total {sum(r["dur"] for r in rows):.2f}s')
    if bad and o['fix']:
        for r in bad:
            f = os.path.join(o['audio'], r['clip'])
            keep = r['dur'] - r['tail'] + 0.30
            tmp = f + '.trim.wav'
            subprocess.run(['ffmpeg', '-v', 'error', '-y', '-i', f, '-t', f'{keep:.3f}',
                            '-ac', '1', '-ar', '44100', '-c:a', 'pcm_s16le', tmp], check=True)
            os.replace(tmp, f)
            print(f"  fixed {r['clip']} -> {keep:.2f}s (kept 0.30s tail)")
        print('  REBUILD TIMINGS REQUIRED: rerun tts.py + make_config.py, every beat length '
              'is derived from these wav durations.')
    try:
        os.makedirs(os.path.dirname(o['json']) or '.', exist_ok=True)
        json.dump({'clips': rows, 'limit': o['max'], 'over': [r['clip'] for r in bad],
                   'max_tail': round(worst, 3)}, open(o['json'], 'w'), indent=1)
    except OSError:
        pass
    if bad and not o['fix']:
        print(f'FAIL: {len(bad)} clip(s) over {o["max"]:.2f}s of trailing silence')
        return 1
    print('silence trim: PASS')
    return 0


sys.exit(main())
