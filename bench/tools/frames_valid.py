#!/usr/bin/env python3
"""Delete PNG frames that a killed Chrome shard left truncated.

A shard that is killed mid-write leaves a file whose bytes stop before the IEND
chunk. ffmpeg's image-sequence demuxer silently stops at the first such frame,
so the muxed video comes out short and every later scene disappears with no
error. Checking the IEND marker is a byte-level test, so this costs ~10 ms per
hundred frames and needs no image decoding.

Usage: frames_valid.py <frames_dir>   -> prints "valid=<n> dropped=<n>"
"""
import os
import sys

IEND = b'IEND\xaeB`\x82'


def is_complete_png(path):
    size = os.path.getsize(path)
    if size < 2000:  # a real 720x1280 frame is far larger than this
        return False
    with open(path, 'rb') as f:
        f.seek(-8, os.SEEK_END)
        return f.read(8) == IEND


def main():
    d = sys.argv[1]
    valid = dropped = 0
    bad = []
    for name in sorted(os.listdir(d)):
        if not (name.startswith('f') and name.endswith('.png')):
            continue
        p = os.path.join(d, name)
        if is_complete_png(p):
            valid += 1
        else:
            bad.append(name)
            os.remove(p)
            dropped += 1
    if bad:
        print('dropped truncated frames:', ' '.join(bad[:12]), '...' if len(bad) > 12 else '')
    print(f'valid={valid} dropped={dropped}')


if __name__ == '__main__':
    main()
