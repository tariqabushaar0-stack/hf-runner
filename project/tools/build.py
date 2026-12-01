#!/usr/bin/env python3
"""Builds index.html from src/subtitles.json + src/durations.json. Adapted from the reference
project's tools/build.py: same layout, subtitle chunking, camera grammar and timing model;
Chernobyl title and chips. Run: python3 tools/build.py (after tools/make_audio.py)."""
import json, os, re
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sub = json.load(open(f'{ROOT}/src/subtitles.json'))
route = json.load(open(f'{ROOT}/src/route.json'))
dp = f'{ROOT}/src/durations.json'
if os.path.exists(dp): dur = {int(k): v for k, v in json.load(open(dp)).items()}; est = False
else: dur = {int(k): len(v.split()) / 2.3 for k, v in sub.items()}; est = True
GAP = 0.5; LEAD = 0.6; TAIL = 2.0
starts = {}; t = LEAD
for i in range(1, 11):
    starts[i] = t; t += dur[i] + GAP
TOTAL = round(t - GAP + TAIL, 2)
def chunks(text):
    parts = [p.strip() for p in re.split(r'(?<=[.:؟!])\s+', text) if p.strip()]
    out = []
    for p in parts:
        if len(p) > 75:
            s = [x.strip() for x in re.split(r'(?<=،)\s+', p) if x.strip()]
            cur = ''
            for x in s:
                if cur and len(cur) + len(x) > 75: out.append(cur); cur = x
                else: cur = (cur + ' ' + x).strip()
            if cur: out.append(cur)
        else: out.append(p)
    return out
scenes = []; subs = []
for i in range(1, 11):
    s = starts[i]; d = dur[i]
    end = (starts[i + 1] if i < 10 else TOTAL)
    scenes.append((i, s, end))
    cs = chunks(sub[str(i)]); tot = sum(len(c) for c in cs); cur = s
    for c in cs:
        cd = d * len(c) / tot
        subs.append((cur, cd, c, i)); cur += cd
H = []
H.append(f'''<!doctype html>
<html lang="ar" dir="rtl" data-resolution="portrait">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<script src="assets/gsap.min.js"></script>
<style>
@font-face{{font-family:"KufiB";src:url("assets/fonts/NotoKufiArabic-Bold.ttf");font-weight:700}}
@font-face{{font-family:"KufiBlack";src:url("assets/fonts/NotoKufiArabic-Black.ttf");font-weight:900}}
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:1080px;height:1920px;overflow:hidden;background:#000}}
#root{{position:relative;width:1080px;height:1920px;overflow:hidden;background:#000;font-family:"KufiB",sans-serif}}
.scene{{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden}}
.scene img.bg{{position:absolute;left:-60px;top:-100px;width:1200px;height:2120px;object-fit:cover;transform-origin:50% 50%}}
.vig{{position:absolute;inset:0;background:radial-gradient(ellipse at center,rgba(0,0,0,0) 55%,rgba(0,0,0,.45) 100%)}}
.shade{{position:absolute;left:0;right:0;bottom:0;height:620px;background:linear-gradient(to top,rgba(0,0,0,.72),rgba(0,0,0,0))}}
.sub{{position:absolute;left:60px;right:60px;bottom:150px;text-align:center;color:#fff;font-size:58px;line-height:1.55;font-weight:700;direction:rtl;text-shadow:0 3px 14px rgba(0,0,0,.95),0 0 4px rgba(0,0,0,.9);opacity:0}}
.title{{position:absolute;left:0;right:0;top:300px;text-align:center;color:#fff3d6;font-family:"KufiBlack";font-size:122px;font-weight:900;white-space:nowrap;text-shadow:0 6px 30px rgba(0,0,0,.85);opacity:0}}
.title2{{position:absolute;left:0;right:0;top:500px;text-align:center;color:#fff;font-size:56px;text-shadow:0 4px 20px rgba(0,0,0,.9);opacity:0}}
.chip{{position:absolute;left:50%;transform:translateX(-50%);background:rgba(20,10,5,.78);color:#ffe9b8;border:3px solid #d9a441;border-radius:30px;padding:16px 40px;font-size:50px;white-space:nowrap;opacity:0}}
#route{{position:absolute;left:0;top:0;width:1080px;height:1920px}}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="1080" data-height="1920">
''')
for i, s, e in scenes:
    extra = ''
    if i == 1: extra = '<div class="title" id="t1">كارثة تشرنوبل</div><div class="title2" id="t1b">٢٦ أبريل ١٩٨٦</div>'
    if i == 3:
        extra = '<svg id="route" viewBox="0 0 1080 1920"><path id="rpath" d="M ' + ' L '.join(f'{x} {y}' for x, y in route['route']) + '" fill="none" stroke="#9a2a1e" stroke-width="12" stroke-dasharray="26 18" stroke-linecap="round"/><circle id="dot" r="20" fill="#9a2a1e" stroke="#fff" stroke-width="5" cx="%d" cy="%d"/></svg>' % tuple(route['route'][0])
    if i == 5: extra = '<div class="chip" id="chip5" style="top:260px">بدون أي حماية من الإشعاع</div>'
    if i == 9: extra = '<div class="chip" id="chipA" style="top:240px;left:60px;transform:none">الرواية السوفيتية: خطأ المشغّلين</div><div class="chip" id="chipB" style="top:420px;left:60px;transform:none">التقارير الدولية: عيب بالتصميم</div>'
    shade = '' if i == 3 else '<div class="shade"></div>'
    H.append(f'<div class="scene clip" id="sc{i}" data-start="{s-0.35 if i>1 else 0:.2f}" data-duration="{e-(s-0.35 if i>1 else 0)+0.35:.2f}" data-track-index="{i}"><img class="bg" id="bg{i}" src="assets/img/s{i}.jpg" />{extra}<div class="vig"></div>{shade}</div>')
for k, (st, d, c, si) in enumerate(subs):
    pos = ' style="top:110px;bottom:auto"' if si == 3 else ''
    H.append(f'<div class="sub clip" id="sb{k}"{pos} data-start="{st:.2f}" data-duration="{d:.2f}" data-track-index="20">{c}</div>')
H.append(f'<audio id="vo" src="assets/audio/vo.mp3" data-start="0" data-duration="{round(TOTAL-TAIL,2)}" data-track-index="30" data-volume="1"></audio>')
H.append(f'<audio id="mus" src="assets/audio/music.mp3" data-start="0" data-duration="{TOTAL}" data-track-index="31" data-volume="0.16" data-fade-in="1.5" data-fade-out="3"></audio>')
H.append('</div>\n<script>\nwindow.__timelines=window.__timelines||{};\nconst tl=gsap.timeline({paused:true});')
for i, s, e in scenes:
    s0 = (s - 0.35 if i > 1 else 0); L = e - s0 + 0.35
    pan = [(-30, -20), (30, -30), (-20, 30), (25, 20)][i % 4]
    H.append(f'tl.fromTo("#sc{i}",{{opacity:{0 if i>1 else 1}}},{{opacity:1,duration:0.35,ease:"power1.inOut"}},{s0:.2f});')
    H.append(f'tl.fromTo("#bg{i}",{{scale:1.0,x:0,y:0}},{{scale:1.1,x:{pan[0]},y:{pan[1]},duration:{L:.2f},ease:"none"}},{s0:.2f});')
for k, (st, d, c, si) in enumerate(subs):
    H.append(f'tl.to("#sb{k}",{{opacity:1,duration:0.2}},{st:.2f});tl.to("#sb{k}",{{opacity:0,duration:0.15}},{st+d-0.15:.2f});')
s1 = starts[1]
H.append(f'tl.fromTo("#t1",{{opacity:0,y:30}},{{opacity:1,y:0,duration:0.9,ease:"power2.out"}},0.3);tl.fromTo("#t1b",{{opacity:0}},{{opacity:1,duration:0.8}},0.9);tl.to("#t1",{{opacity:0,duration:0.8}},{s1+dur[1]-0.2:.2f});tl.to("#t1b",{{opacity:0,duration:0.8}},{s1+dur[1]-0.2:.2f});')
s3 = starts[3]
H.append(f'tl.fromTo("#rpath",{{strokeDashoffset:0,opacity:0}},{{opacity:1,duration:0.4}},{s3+0.5:.2f});')
H.append('const rp=document.getElementById("rpath");const rl=rp.getTotalLength();const dot=document.getElementById("dot");const prog={p:0};')
H.append(f'rp.style.strokeDasharray="26 18";tl.fromTo(prog,{{p:0}},{{p:1,duration:{dur[3]*0.8:.2f},ease:"none",onUpdate:function(){{const pt=rp.getPointAtLength(prog.p*rl);dot.setAttribute("cx",pt.x);dot.setAttribute("cy",pt.y);}}}},{s3+0.5:.2f});')
H.append(f'tl.fromTo("#chip5",{{opacity:0,y:-20}},{{opacity:1,y:0,duration:0.5}},{starts[5]+dur[5]*0.6:.2f});')
H.append(f'tl.fromTo("#chipA",{{opacity:0}},{{opacity:1,duration:0.5}},{starts[9]+dur[9]*0.25:.2f});tl.fromTo("#chipB",{{opacity:0}},{{opacity:1,duration:0.5}},{starts[9]+dur[9]*0.55:.2f});')
H.append('window.__timelines["main"]=tl;tl.seek(0);\n</script>\n</body></html>')
open(f'{ROOT}/index.html', 'w').write('\n'.join(H))
json.dump({'starts': starts, 'durations': dur, 'total': TOTAL, 'estimated': est}, open(f'{ROOT}/src/timing.json', 'w'), indent=1)
print('total', TOTAL, 'estimated' if est else 'measured')
