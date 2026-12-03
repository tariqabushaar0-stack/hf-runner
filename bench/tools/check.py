#!/usr/bin/env python3
"""Deterministic acceptance check for a rendered reel — no vision model needed.
Usage: python3 tools/check.py video_720.mp4 [--sheet out/contact.jpg] [--expect 35,45]

Checks (all from the real file / real config, never from intent):
  format     codec, size, duration, frame count, and duration vs the expected range
  audio      integrated LUFS, true peak, max sample — loudness + clipping
  captions   pill count, overlaps, scene-crossing, script/direction, gaps, last end
  frames     ink bbox inside the frame at every scene boundary and mid-scene (no clipping),
             caption-band occupancy (a pill is actually on screen), lowest ink row (bottom margin)
  sheet      8-frame contact sheet with timestamps burned in
Exit code 0 only when every hard check passes; otherwise 1 and the failures are listed.
"""
import json, os, re, subprocess, sys, io
from PIL import Image, ImageDraw, ImageStat

def sh(cmd):
    return subprocess.run(cmd, shell=True, capture_output=True, text=True).stdout.strip()

def probe(v):
    j = json.loads(sh(f"ffprobe -v error -show_format -show_streams -of json {v!r}"))
    f = j['format']; vs = [s for s in j['streams'] if s['codec_type'] == 'video'][0]
    aus = [s for s in j['streams'] if s['codec_type'] == 'audio']
    return f, vs, (aus[0] if aus else None)

def loud(v):
    out = subprocess.run(f"ffmpeg -hide_banner -i {v!r} -af loudnorm=print_format=json -f null -",
                         shell=True, capture_output=True, text=True).stderr
    m = re.search(r'\{[^{}]*input_i[^{}]*\}', out, re.S)
    i = json.loads(m.group(0)) if m else {}
    mv = re.search(r'max_volume: (\S+)', subprocess.run(
        f"ffmpeg -hide_banner -i {v!r} -af volumedetect -f null -", shell=True,
        capture_output=True, text=True).stderr)
    return float(i.get('input_i', 0)), float(i.get('input_tp', 0)), float(mv.group(1)) if mv else 0.0

def frame(v, t):
    b = subprocess.run(f"ffmpeg -v error -ss {t} -i {v!r} -frames:v 1 -f image2pipe -vcodec png -",
                       shell=True, capture_output=True).stdout
    return Image.open(io.BytesIO(b)).convert('RGB') if b else None

def captions(cfgpath='src/config.js'):
    src = open(cfgpath, encoding='utf-8').read()
    cfg = json.loads(re.search(r'=\s*(\{.*\});', src, re.S).group(1))
    durs = cfg['dur']; starts = []; a = 0.0
    for d in durs: starts.append(round(a, 3)); a += d
    flat = []
    for i, sc in enumerate(cfg['captions']):
        for txt, t0, t1 in sc:
            flat.append((round(starts[i] + t0, 3), round(starts[i] + t1, 3), txt, i))
    flat.sort()
    bad = []
    for g0, g1, txt, i in flat:
        if g1 <= g0: bad.append(f'nonpositive span: {txt!r}')
        if g1 > starts[i] + durs[i] + 1e-6: bad.append(f'crosses scene end: {txt!r}')
    for j in range(len(flat) - 1):
        if flat[j + 1][0] < flat[j][1] - 1e-9: bad.append(f'overlap: {flat[j][2]!r} / {flat[j + 1][2]!r}')
    gaps = [flat[j + 1][0] - flat[j][1] for j in range(len(flat) - 1)] or [0]
    rtl = [t for *_, t, _ in flat if re.search(r'[\u0600-\u06FF]', t)]
    return dict(durs=durs, starts=starts, total=round(a, 3), n=len(flat), first=flat[0][0] if flat else 0,
                last_end=flat[-1][1] if flat else 0, min_gap=round(min(gaps), 3), max_gap=round(max(gaps), 3),
                rtl_pills=len(rtl), ltr_pills=len(flat) - len(rtl), bad=bad,
                words=[t for _, _, t, _ in flat], cfg=cfg)

def main():
    v = sys.argv[1]
    exp = None; sheet = 'out/contact-sheet.jpg'; cfgpath = 'src/config.js'
    for i, a in enumerate(sys.argv):
        if a == '--expect': exp = [float(x) for x in sys.argv[i + 1].split(',')]
        if a == '--sheet': sheet = sys.argv[i + 1]
        if a == '--config': cfgpath = sys.argv[i + 1]
    fails, notes = [], []
    f, vs, aus = probe(v)
    dur = float(f['duration']); W, H = int(vs['width']), int(vs['height'])
    nfr = int(vs.get('nb_frames') or 0); fps = vs['r_frame_rate']
    s = W / 1080.0
    print(f"format   {W}x{H} {fps} {nfr}f {dur:.3f}s {int(f['size'])/1e6:.2f}MB {vs['codec_name']}/{aus['codec_name'] if aus else 'NO AUDIO'}")
    if not aus: fails.append('no audio stream')
    if exp and not (exp[0] <= dur <= exp[1]): fails.append(f'duration {dur:.2f}s outside target {exp[0]}-{exp[1]}s')
    if exp: print(f"length   {'OK' if exp[0] <= dur <= exp[1] else 'FAIL'} target {exp[0]}-{exp[1]}s, actual {dur:.2f}s")

    I, TP, MX = loud(v)
    ok = (-18 <= I <= -14) and TP <= -0.5 and MX < 0
    print(f"audio    I={I:.2f} LUFS TP={TP:.2f} dBTP max={MX:.2f} dB  {'OK' if ok else 'CHECK'}")
    if I < -18 or I > -14: fails.append(f'loudness {I:.1f} LUFS outside -18..-14')
    if MX >= 0: fails.append('clipping (max >= 0 dBFS)')

    c = captions(cfgpath)
    print(f"captions {c['n']} pills, {c['ltr_pills']} LTR / {c['rtl_pills']} RTL, first {c['first']}s last_end {c['last_end']}s,"
          f" gap {c['min_gap']}..{c['max_gap']}s")
    for b in c['bad']: fails.append('caption: ' + b)
    if c['last_end'] > dur: fails.append(f'caption ends at {c["last_end"]}s past video end {dur:.2f}s')

    # frames at every scene boundary (+0.10), mid-scene, and the caption-band check
    ts = []
    for i, d in enumerate(c['durs']):
        ts += [round(c['starts'][i] + 0.10, 2), round(c['starts'][i] + d * 0.55, 2)]
    capY = 1560 * s
    rows = []
    for t in ts:
        im = frame(v, t)
        if im is None: fails.append(f'no frame decoded at {t}s'); continue
        g = im.convert('L'); m = g.point(lambda x: 255 if x < 200 else 0)
        bb = m.getbbox()
        if not bb: fails.append(f'blank frame at {t}s'); continue
        x0, y0, x1, y1 = bb
        if x0 < 6 or y0 < 4 or x1 > W - 6 or y1 > H - 4:
            fails.append(f'ink touches frame edge at {t}s bbox={bb}')
        band = m.crop((0, int(capY - 60 * s), W, int(capY + 60 * s)))
        band_dark = band.histogram()[255]
        if band_dark < 300 and t < dur - 1.2:
            notes.append(f'no caption in band at {t}s ({band_dark} px)')
        rows.append((t, bb, band_dark, y1))
    lowest = max(r[3] for r in rows) if rows else 0
    print(f"frames   {len(rows)} sampled, lowest ink y={lowest}/{H} ({100*lowest/H:.0f}%), "
          f"bottom margin {H-lowest}px")
    for t, bb, bd, y1 in rows:
        print(f"  t={t:6.2f} ink={bb} cap_band_dark={bd}")

    # contact sheet: 8 evenly spaced frames, timestamps burned in
    os.makedirs(os.path.dirname(sheet) or '.', exist_ok=True)
    picks = [round(dur * (i + .5) / 8, 2) for i in range(8)]
    thumbw = 300; thumbh = int(thumbw * H / W)
    sh_img = Image.new('RGB', (thumbw * 4, (thumbh + 26) * 2), 'white')
    d = ImageDraw.Draw(sh_img)
    for i, t in enumerate(picks):
        im = frame(v, t)
        if im is None: continue
        im = im.resize((thumbw, thumbh), Image.LANCZOS)
        x, y = (i % 4) * thumbw, (i // 4) * (thumbh + 26)
        sh_img.paste(im, (x, y + 26))
        d.text((x + 6, y + 6), f'{t:.2f}s', fill='black')
    sh_img.save(sheet, quality=82, optimize=True)
    print(f"sheet    {sheet} {sh_img.size[0]}x{sh_img.size[1]} {os.path.getsize(sheet)}b")
    for n in notes: print('note     ' + n)
    # written BEFORE the fail exit: a failed gate still measured this video, and a stale
    # file from the previous project would make round_report.py quote the wrong numbers.
    json.dump({'dur': dur, 'lufs': I, 'tp': TP, 'captions': c['n'], 'sheet': sheet,
               'lowest_ink': lowest, 'h': H, 'pass': not fails, 'fails': fails},
              open('out/check.json', 'w'), indent=1)
    if fails:
        print('\nFAIL:'); [print('  - ' + x) for x in fails]; sys.exit(1)
    print('\nALL DETERMINISTIC CHECKS PASS')

main()
