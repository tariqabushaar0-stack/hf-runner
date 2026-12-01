#!/usr/bin/env python3
"""Assemble assets/audio/vo.mp3 from Piper originals in assets/audio/original/sceneN.wav,
write src/durations.json, then synthesize the drone music bed assets/audio/music.mp3.
Mirrors the reference project's tools/make_audio.py (tempo 1.07, lead 0.6, gap 0.5)."""
import subprocess, json, os, sys
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = f'{ROOT}/assets/audio'
GAP = 0.5; LEAD = 0.6; TAIL = 2.0; TEMPO = 1.12
def run(*a): subprocess.run(a, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
def dur(f): return float(subprocess.check_output(['ffprobe', '-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', f]).decode())
ds = {}
for i in range(1, 11):
    run('ffmpeg', '-y', '-i', f'{A}/original/scene{i}.wav', '-filter:a', f'atempo={TEMPO}', '-ar', '48000', '-ac', '1', f'{A}/scene{i}.wav')
    ds[i] = dur(f'{A}/scene{i}.wav')
json.dump(ds, open(f'{ROOT}/src/durations.json', 'w'), indent=1)
run('ffmpeg', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', str(LEAD), f'{A}/_lead.wav')
run('ffmpeg', '-y', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono', '-t', str(GAP), f'{A}/_gap.wav')
lst = ['_lead.wav']
for i in range(1, 11):
    run('ffmpeg', '-y', '-i', f'{A}/scene{i}.wav', '-ar', '48000', '-ac', '1', f'{A}/_n{i}.wav')
    lst.append(f'_n{i}.wav')
    if i < 10: lst.append('_gap.wav')
open(f'{A}/_list.txt', 'w').write(''.join(f"file '{x}'\n" for x in lst))
run('ffmpeg', '-y', '-f', 'concat', '-safe', '0', '-i', f'{A}/_list.txt', '-ar', '48000', '-ac', '2', '-b:a', '192k', f'{A}/vo.mp3')
total = round(LEAD + sum(ds.values()) + GAP * 9 + TAIL, 2)
# D-minor drone pad (same recipe as the reference): low sines, tremolo, echo, lowpass
notes = [73.42, 110.0, 146.83, 174.61, 220.0]
inputs = []
for n in notes: inputs += ['-f', 'lavfi', '-i', f'sine=frequency={n}:duration={total}:sample_rate=48000']
fc = ''.join(f'[{i}:a]volume={v}[a{i}];' for i, v in enumerate([0.5, 0.4, 0.3, 0.22, 0.15]))
fc += ''.join(f'[a{i}]' for i in range(5)) + f'amix=inputs=5:normalize=0,tremolo=f=0.2:d=0.35,aecho=0.8:0.6:700|1300:0.35|0.25,lowpass=f=1800,volume=1.0,afade=t=in:d=2,afade=t=out:st={total-3}:d=3[m]'
run('ffmpeg', '-y', *inputs, '-filter_complex', fc, '-map', '[m]', '-ac', '2', '-ar', '48000', '-b:a', '160k', f'{A}/music.mp3')
for f in os.listdir(A):
    if f.startswith('_'): os.remove(f'{A}/{f}')
print(json.dumps(ds), 'sum', round(sum(ds.values()), 2), 'total', total)
