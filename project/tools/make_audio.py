#!/usr/bin/env python3
"""Put the ORIGINAL narration clips in assets/audio/original/scene1.flac .. scene10.flac (step 1 makes tempo-adjusted copies as assets/audio/sceneN.wav), then run:
   python3 tools/make_audio.py && python3 tools/build.py && python3 tools/make_audio.py --music
Step 1 writes src/durations.json and assets/audio/vo.wav (narration with gaps).
Step 3 (--music) synthesizes assets/audio/music.wav with the final length from src/timing.json."""
import subprocess, json, os, sys
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A=f'{ROOT}/assets/audio'
GAP=0.5; LEAD=0.6; TEMPO=1.07   # modest speed-up so the video lands near 3:00
def run(*a): subprocess.run(a,check=True,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
def dur(f): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]).decode())
if '--music' in sys.argv:
    total=json.load(open(f'{ROOT}/src/timing.json'))['total']
    # D-minor drone pad: low sines with slow tremolo, soft echo; deterministic (no randomness)
    notes=[73.42,110.0,146.83,174.61,220.0]
    inputs=[];
    for n in notes: inputs+=['-f','lavfi','-i',f'sine=frequency={n}:duration={total}:sample_rate=48000']
    fc=''.join(f'[{i}:a]volume={v}[a{i}];' for i,v in enumerate([0.5,0.4,0.3,0.22,0.15]))
    fc+=''.join(f'[a{i}]' for i in range(5))+f'amix=inputs=5:normalize=0,tremolo=f=0.2:d=0.35,aecho=0.8:0.6:700|1300:0.35|0.25,lowpass=f=1800,volume=1.0,afade=t=in:d=2,afade=t=out:st={total-3}:d=3[m]'
    run('ffmpeg','-y',*inputs,'-filter_complex',fc,'-map','[m]','-ac','2','-ar','48000','-b:a','160k',f'{A}/music.mp3')
    print('music',total); sys.exit()
ds={}
for i in range(1,11):
    run('ffmpeg','-y','-i',f'{A}/original/scene{i}.flac','-filter:a',f'atempo={TEMPO}','-ar','48000','-ac','1',f'{A}/scene{i}.wav')
    ds[i]=dur(f'{A}/scene{i}.wav')
json.dump(ds,open(f'{ROOT}/src/durations.json','w'),indent=1)
lst=[]; run('ffmpeg','-y','-f','lavfi','-i',f'anullsrc=r=48000:cl=mono','-t',str(LEAD),f'{A}/_lead.wav'); run('ffmpeg','-y','-f','lavfi','-i','anullsrc=r=48000:cl=mono','-t',str(GAP),f'{A}/_gap.wav')
lst.append('_lead.wav')
for i in range(1,11):
    run('ffmpeg','-y','-i',f'{A}/scene{i}.wav','-ar','48000','-ac','1',f'{A}/_n{i}.wav'); lst.append(f'_n{i}.wav')
    if i<10: lst.append('_gap.wav')
open(f'{A}/_list.txt','w').write(''.join(f"file '{x}'\n" for x in lst))
run('ffmpeg','-y','-f','concat','-safe','0','-i',f'{A}/_list.txt','-ar','48000','-ac','2','-b:a','192k',f'{A}/vo.mp3')
for f in os.listdir(A):
    if f.startswith('_'): os.remove(f'{A}/{f}')
print(json.dumps(ds), 'sum', sum(ds.values()))
