#!/usr/bin/env python3
"""Invalidate only the frames whose scene source changed.

frames720/ is a cache. Re-rendering all 900 frames because one label moved wastes a
minute; instead each scene's source chunk is hashed and only the frames that belong to
a changed scene are deleted. Everything else is reused by render.mjs as before.

usage: python3 tools/frames_stale.py [--frames frames720] [--scenes src/scenes.js]
                                     [--config src/config.js] [--quiet]
prints: "stale scenes 2,4 -> dropped 360 frames (kept 548)" or "all frames valid"
"""
import json, os, re, sys, hashlib, argparse


def scene_chunks(src):
    """Split scenes.js on the SCENES.push( marker: one chunk per scene."""
    parts = src.split('SCENES.push(')
    head, chunks = parts[0], parts[1:]
    return head, chunks


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--frames', default='frames720')
    ap.add_argument('--scenes', default='src/scenes.js')
    ap.add_argument('--config', default='src/config.js')
    ap.add_argument('--quiet', action='store_true')
    a = ap.parse_args()
    if not os.path.isdir(a.frames):
        print('no frame dir yet')
        return
    head, chunks = scene_chunks(open(a.scenes).read())
    cfg = json.loads(re.search(r'=\s*(\{.*\});', open(a.config).read(), re.S).group(1))
    fps, durs = cfg['fps'], cfg['dur']
    total = sum(durs)
    n = round(total * fps)
    # frame index ranges, exactly as render.mjs computes them
    ranges, acc = [], 0.0
    for d in durs:
        a0, a1 = acc, acc + d
        idx = [i for i in range(n) if a0 <= i / fps < a1]
        ranges.append((idx[0] if idx else 0, (idx[-1] + 1) if idx else 0))
        acc = a1
    if len(chunks) != len(durs):
        print(f'WARN scenes.js has {len(chunks)} scenes, config {len(durs)} - treating all as stale')
        stale = list(range(len(durs)))
    else:
        hfile = os.path.join(a.frames, '.scenes')
        old = json.load(open(hfile)) if os.path.exists(hfile) else {}
        # a change to the shared helpers at the top of scenes.js invalidates everything
        hh = hashlib.sha1(head.encode()).hexdigest()[:10]
        if old.get('_head') != hh:
            stale = list(range(len(chunks)))
        else:
            stale = [i for i, c in enumerate(chunks)
                     if old.get(str(i)) != hashlib.sha1(c.encode()).hexdigest()[:10]]
    dropped = 0
    for i in stale:
        s, e = ranges[i]
        for k in range(s, e):
            f = os.path.join(a.frames, f'f{k:05d}.png')
            if os.path.exists(f):
                os.remove(f)
                dropped += 1
    kept = sum(1 for f in os.listdir(a.frames) if f.endswith('.png'))
    json.dump({'_head': hashlib.sha1(head.encode()).hexdigest()[:10],
               **{str(i): hashlib.sha1(c.encode()).hexdigest()[:10] for i, c in enumerate(chunks)}},
              open(os.path.join(a.frames, '.scenes'), 'w'))
    if not a.quiet:
        print(f"stale scenes {','.join(str(i + 1) for i in stale) or '-'} -> dropped {dropped} frames (kept {kept})")


if __name__ == '__main__':
    main()
