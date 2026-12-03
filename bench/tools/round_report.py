#!/usr/bin/env python3
"""Fold one round's step timings into a single JSON summary and one PERF_LOG.jsonl line.

Usage: python3 tools/round_report.py --project qr --steps out/.steps.qr.tsv --voice edge
             --json projects/qr/out/round_summary.json --perf out/PERF_LOG.jsonl
             [--failed "voice gate"]
Reads whatever the round actually produced (check.json, layout_lint.json,
voice_backends.json, trim.json, the build log) and never invents a value: a missing
artifact becomes null, not a guess.
"""
import hashlib
import json
import os
import re
import subprocess
import sys
import time


def arg(name, default=''):
    return sys.argv[sys.argv.index(name) + 1] if name in sys.argv else default


def rd(path, default=None):
    try:
        return json.load(open(path, encoding='utf-8'))
    except (OSError, ValueError):
        return default


def sha(path):
    h = hashlib.sha256()
    with open(path, 'rb') as f:
        for b in iter(lambda: f.read(1 << 20), b''):
            h.update(b)
    return h.hexdigest()[:16]


def main():
    project = arg('--project', '?')
    voice = arg('--voice', 'edge')
    steps_path = arg('--steps', f'out/.steps.{project}.tsv')
    out_json = arg('--json', f'projects/{project}/out/round_summary.json')
    perf = arg('--perf', 'out/PERF_LOG.jsonl')
    failed = [x for x in arg('--failed', '').replace(',', ' ').split() if x]

    steps, total_ms = [], 0
    if os.path.exists(steps_path):
        for line in open(steps_path, encoding='utf-8'):
            parts = line.rstrip('\n').split('\t')
            if len(parts) < 2:
                continue
            name, ms = parts[0], int(parts[1])
            status = parts[2] if len(parts) > 2 else 'ok'
            steps.append({'name': name, 's': round(ms / 1000, 2), 'status': status})
            total_ms += ms
    total_s = round(total_ms / 1000, 1)

    build_log = open(f'out/logs/build.{project}.log', errors='replace').read() if os.path.exists(
        f'out/logs/build.{project}.log') else ''
    render_s = re.search(r'^render (\d+)s', build_log, re.M)
    mux_s = re.search(r'^mux (\d+)s', build_log, re.M)
    shards = re.search(r'render \d+s shards=(\d+) frames (\d+)/(\d+)', build_log)

    chk = rd('out/check.json', {}) or {}
    lint = rd('out/layout_lint.json', {}) or {}
    trim = rd('out/trim.json', {}) or {}
    back = rd('out/voice_backends.json', {}) or {}
    video = f'projects/{project}/video_720.mp4'
    if not os.path.exists(video):
        video = 'video_720.mp4'

    summary = {
        'project': project,
        'voice_requested': back.get('requested', voice),
        'voice_used': back.get('used', voice),
        'voice_fallback': bool(back.get('fallback', False)),
        'finished': time.strftime('%Y-%m-%d %H:%M:%S'),
        'round_total_s': total_s,
        'steps': steps,
        'detail': {
            'render_s': int(render_s.group(1)) if render_s else None,
            'mux_s': int(mux_s.group(1)) if mux_s else None,
            'shards': int(shards.group(1)) if shards else None,
            'frames': f'{shards.group(2)}/{shards.group(3)}' if shards else None,
            'trim_max_tail_s': trim.get('max_tail'),
            'clips': len(back.get('clips') or []) or None,
        },
        'gate': {
            'check_json': bool(chk),
            'duration_s': chk.get('dur'),
            'lufs': chk.get('lufs'),
            'true_peak': chk.get('tp'),
            'captions': chk.get('captions'),
            'layout_defects': len(lint.get('defects') or []) if lint else None,
            'layout_warnings': len(lint.get('warnings') or []) if lint else None,
        },
        'artifacts': {
            'video': video,
            'video_bytes': os.path.getsize(video) if os.path.exists(video) else None,
            'video_sha256_16': sha(video) if os.path.exists(video) else None,
            'sheet': f'projects/{project}/sheet_midbeat.jpg',
            'summary': out_json,
        },
        'failed_steps': failed,
    }
    os.makedirs(os.path.dirname(out_json) or '.', exist_ok=True)
    json.dump(summary, open(out_json, 'w'), indent=1)

    os.makedirs(os.path.dirname(perf) or '.', exist_ok=True)
    with open(perf, 'a', encoding='utf-8') as f:
        f.write(json.dumps({'ts': summary['finished'], 'project': project,
                            'voice': summary['voice_used'], 'total_s': total_s,
                            'steps': {s['name']: s['s'] for s in steps},
                            'gate_ok': not failed, 'lufs': chk.get('lufs'),
                            'dur': chk.get('dur'), 'layout_defects': summary['gate']['layout_defects'],
                            'video_sha16': summary['artifacts']['video_sha256_16']},
                           separators=(',', ':')) + '\n')

    print(f"\nround {project}: {len(steps)} steps, {total_s:.1f}s total")
    print(f"  {'step':<12}{'sec':>8}{'share':>8}  status")
    for s in sorted(steps, key=lambda x: -x['s']):
        share = 100.0 * s['s'] / total_s if total_s else 0
        print(f"  {s['name']:<12}{s['s']:>8.1f}{share:>7.0f}%  {s['status']}")
    print(f"  voice {summary['voice_requested']} -> {summary['voice_used']}"
          f"{' (fell back)' if summary['voice_fallback'] else ''}")
    print(f"  gate: {'pass' if not failed else 'FAILED ' + ','.join(failed)}"
          f"  lufs={chk.get('lufs')}  dur={chk.get('dur')}s"
          f"  layout_defects={summary['gate']['layout_defects']}")
    print(f"  summary -> {out_json}\n  perf    -> {perf}")


main()
