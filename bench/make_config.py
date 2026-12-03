#!/usr/bin/env python3
"""spec.json + audio/vo1..N.wav -> src/config.js (timings, captions) and out/mix.wav.
Captions: give each scene a list of caption texts in order. They are spread over the voiced parts of the clip
(found with ffmpeg silencedetect), one text per voiced chunk when counts match, else split by text length."""
import json, os, subprocess, re, sys
spec = json.load(open('spec.json')); fps = spec.get('fps', 24); lead = spec.get('lead', .15); tail = spec.get('tail', .1)
def dur(f): return float(subprocess.check_output(['ffprobe','-v','error','-show_entries','format=duration','-of','csv=p=0',f]))
def voiced(f, d):
    out = subprocess.run(['ffmpeg','-i',f,'-af','silencedetect=noise=-35dB:d=0.22','-f','null','-'],capture_output=True,text=True).stderr
    st = [float(x) for x in re.findall(r'silence_start: ([\d.]+)', out)]; en = [float(x) for x in re.findall(r'silence_end: ([\d.]+)', out)]
    sil = []; 
    for i, s in enumerate(st): sil.append((s, en[i] if i < len(en) else d))
    segs, cur = [], 0.0
    for s, e in sil:
        if s - cur > .15: segs.append((cur, s))
        cur = e
    if d - cur > .15: segs.append((cur, d))
    return segs
durs, caps, clips = [], [], []
# real word timings from tts.py (edge-tts WordBoundary events). When present they win:
# spreading caption text by character count is a guess, word events are measured speech.
words = None
if os.path.exists('out/words.json'):
    _w = json.load(open('out/words.json'))
    if len(_w.get('scenes', [])) == len(spec['scenes']): words = _w['scenes']
    else: print(f'note: out/words.json has {len(_w.get("scenes", []))} scenes, spec has {len(spec["scenes"])} -> ignoring it')
for i, sc in enumerate(spec['scenes'], 1):
    f = f'audio/vo{i}.wav'; d = dur(f); clips.append(d); durs.append(round(d + lead + tail, 2))
    texts = sc.get('captions', []); segs = voiced(f, d); out = []
    if words and words[i-1].get('spans'):
        # a pill that ends on a comma or dash reads as a broken sentence on screen;
        # the full stop is the only trailing punctuation a caption needs (Arabic
        # comma/semicolon/question mark included: RTL puts them at the reading edge)
        out = [[t.rstrip(',;:—-،؛؟').strip(), a, b] for t, a, b in (list(x) for x in words[i-1]['spans'])]
    elif texts and segs:
        if len(texts) == len(segs): spans = segs
        else:
            tot = sum(b - a for a, b in segs); L = [len(x) for x in texts]; acc = 0; spans = []
            for n in L:
                a0 = acc / sum(L) * tot; a1 = (acc + n) / sum(L) * tot; acc += n
                def at(x):
                    c = 0
                    for a, b in segs:
                        if x <= c + (b - a): return a + (x - c)
                        c += b - a
                    return segs[-1][1]
                spans.append((at(a0), at(a1)))
        out = [[t, round(a + .02, 2), round(b, 2)] for t, (a, b) in zip(texts, spans)]
    # the renderer holds a pill 0.18 s past its speech end (src/clean.js), and the lint
    # asserts that hold stays inside the beat: clamp the end here, once, so both agree.
    CAP_HOLD, CAP_EDGE, CAP_MIN = .18, .05, .3
    lim = d + tail - CAP_HOLD - CAP_EDGE
    # the minimum pill length must not defeat the clamp: when a pill starts too late to
    # fit CAP_MIN before lim, pull its START back instead of pushing its END past the beat.
    fixed = []
    for t, a, b in out:
        b2 = min(b, lim)
        if b2 - a < CAP_MIN: a = max(0.0, round(b2 - CAP_MIN, 2))
        fixed.append([t, a, round(b2, 2)])
    out = fixed
    caps.append(out)
cfg = {'fps': fps, 'dur': durs, 'lead': lead, 'captions': caps, 'cues': [], 'scenes': spec['scenes'], 'logos': spec.get('logos', {}),
       'staticBg': bool(spec.get('staticBg', False)), 'zoomSteps': int(spec.get('zoomSteps', 0))}
open('src/config.js', 'w').write('const CFG = ' + json.dumps(cfg, ensure_ascii=False, indent=1) + ';\n')
# mix: voice clips at scene start + lead
starts = [sum(durs[:i]) for i in range(len(durs))]; total = sum(durs)
ins = []; fl = []; 
for i, d in enumerate(clips):
    ins += ['-i', f'audio/vo{i+1}.wav']; fl.append(f'[{i}]adelay={int((starts[i]+lead)*1000)}:all=1[a{i}]')
mix = ''.join(f'[a{i}]' for i in range(len(clips))) + f'amix=inputs={len(clips)}:normalize=0,apad=whole_dur={total}[o]'
subprocess.check_call(['ffmpeg','-v','error','-y',*ins,'-filter_complex',';'.join(fl)+';'+mix,'-map','[o]','-ar','44100','out/mix.wav'])
print(f'scenes={len(durs)} total={total:.2f}s frames={round(total*fps)} -> src/config.js, out/mix.wav')
