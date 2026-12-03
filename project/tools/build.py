#!/usr/bin/env python3
"""UHUD — builds the HyperFrames composition (index.html) for the film
«معركة أحد · ٣ هـ / ٦٢٥ م».

Adapted from BASE-01 (base-project/tools/build.py). The pharos distribution
grid is kept exactly as the base builder defines it: one fixed heading slot per
scene (scene counter + kicker, title, gold bar, ONE earned fact line), the
.notice slot, the footer serial/progress track, and the caption pill pinned to
the bottom zone. Rule 27 governs this film: NO floating card or pill anywhere,
and no element repeats what the subtitle is already saying.

Every film-specific device of the source film was removed, because a device
that was earned in Mutah is not earned here:

  removed (source film)                  replaced with (Uhud)
  -------------------------------------  --------------------------------------
  route data + map scene + route SVG     no map scene; the route lives in the
  commander chain of three names         plates themselves (scene 1-2)
  three-card martyrdom row               nothing — the heading carries the fact
  nine broken swords panel + sword SVG   nothing — the heading carries the fact
  split-screen of two source documents   nothing — the heading carries the fact
  finale sources card                    the final heading carries the closing fact
  chapter titles of the source film      chapter titles of Uhud's story
  particle skip for the map scene        dust over the four battle scenes
  night-campfire stars/embers block      dawn warm light on scenes 1-2 / 9-10

The generic skeleton is kept as-is: plates, Ken Burns, transitions, bottom
subtitles with highlights, headings, progress bar, music/VO tracks and the
deterministic canvas particle layer.
"""
import html
import json
import os
import re
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sub = json.load(open(f"{ROOT}/src/subtitles.json"))
dp = f"{ROOT}/src/durations.json"
if os.path.exists(dp):
    dur = {int(k): float(v) for k, v in json.load(open(dp)).items()}
    est = False
else:
    dur = {int(k): len(v.split()) / 2.3 for k, v in sub.items()}
    est = True

GAP = 0.5
LEAD = 0.6
TAIL = 2.4

starts = {}
t = LEAD
for i in range(1, 11):
    starts[i] = t
    t += dur[i] + GAP
TOTAL = round(t - GAP + TAIL, 2)

CHAPTERS = {
    1: ("٠١", "خروج قريش"),
    2: ("٠٢", "الطريق إلى أحد"),
    3: ("٠٣", "جبل الرماة"),
    4: ("٠٤", "بداية المعركة"),
    5: ("٠٥", "قلب القتال"),
    6: ("٠٦", "نزول الرماة"),
    7: ("٠٧", "الالتفاف"),
    8: ("٠٨", "الانقلاب"),
    9: ("٠٩", "الثبات"),
    10: ("١٠", "الحصيلة"),
}

# Pharos distribution grid (owner order 2026-12-03): per-scene heading data.
# kicker = the small gold line beside the scene counter; title = the big
# heading; sub = ONE earned fact line. No other floating text furniture.
SERIES = "معركة أحد"
HEADINGS = {
    1: (SERIES, "خروج قريش", "أبو سفيان بن حرب يقود الجيش"),
    2: (SERIES, "الطريق إلى أحد", "عبد الله بن أبيّ · سيّد الخزرج"),
    3: (SERIES, "جبل الرماة", "٧ شوّال ٣ هـ"),
    4: (SERIES, "بداية المعركة", "٧٠٠ مقابل ٣٠٠٠"),
    5: (SERIES, "حمزة بن عبد المطلب", "استشهاده قبل انقلاب المعركة"),
    6: (SERIES, "نزول الرماة", "الثغرة تُفتح على ظهر الجيش"),
    7: (SERIES, "الثغرة", "خالد بن الوليد · قبل إسلامه"),
    8: (SERIES, "الانقلاب", "طلحة بن عبيد الله · من الثابتين"),
    9: (SERIES, "الثبات", "أبو بكر وعمر حول النبي صلى الله عليه وسلم"),
    10: (SERIES, "سبعون شهيدًا", "أُحد · شمال المدينة"),
}
# Small muted line above the subtitle zone (sources / key stat), pharos .notice slot.
# Empty: this film has no source/stat line to carry (rule 27c limits this slot to
# those, and rule 26b forbids any line that echoes the subtitle).
NOTICES = {}

HIGHLIGHT_TERMS = sorted(
    [
        "عبد الله بن جبير",
        "عبد الله بن أبي",
        "أسد الله وأسد رسوله",
        "ثلاثة آلاف مقاتل",
        "خمسون راميا",
        "سبعون شهيدا",
        "سبع مئة",
        "ثلاث مئة",
        "خالد بن الوليد",
        "حمزة بن عبد المطلب",
        "جبل الرماة",
        "أبو سفيان",
        "الأحابيش",
        "الغنائم",
        "الثغرة",
        "إشاعة",
        "قريش",
        "أحد",
    ],
    key=len,
    reverse=True,
)
HL_RE = re.compile("(" + "|".join(re.escape(w) for w in HIGHLIGHT_TERMS) + ")")


def _strip_tashkeel(text: str):
    """Return (bare text, index map) with combining marks/tatweel removed.

    The subtitle carries the fully vocalized script (rule 25), so the
    highlight terms (written bare) are matched on the stripped skeleton and
    the match spans are mapped back onto the vocalized original.
    """
    bare = []
    pos = []
    for i, ch in enumerate(text):
        if unicodedata.category(ch) == "Mn" or ch == "\u0640":
            continue
        bare.append(ch)
        pos.append(i)
    return "".join(bare), pos


def format_subtitle(text: str) -> str:
    bare, pos = _strip_tashkeel(text)
    spans = []
    for term in HIGHLIGHT_TERMS:
        needle, _ = _strip_tashkeel(term)
        start = 0
        while True:
            j = bare.find(needle, start)
            if j < 0:
                break
            a, b = pos[j], pos[j + len(needle) - 1] + 1
            if not any(a < y and x < b for x, y in spans):
                spans.append((a, b))
            start = j + 1
    spans.sort()
    out = []
    cursor = 0
    for a, b in spans:
        if a < cursor:
            continue
        out.append(html.escape(text[cursor:a]))
        out.append(f'<span class="hl">{html.escape(text[a:b])}</span>')
        cursor = b
    out.append(html.escape(text[cursor:]))
    return "".join(out)


def chunks(text: str) -> list[str]:
    parts = [p.strip() for p in re.split(r"(?<=[.:؟!])\s+", text) if p.strip()]
    out = []
    for p in parts:
        if len(p) > 68:
            s = [x.strip() for x in re.split(r"(?<=،)\s+", p) if x.strip()]
            cur = ""
            for x in s:
                if cur and len(cur) + len(x) > 68:
                    out.append(cur)
                    cur = x
                else:
                    cur = (cur + " " + x).strip()
            if cur:
                out.append(cur)
        else:
            out.append(p)
    return out


scenes = []
subs = []
scene_chunks_timing = {}
for i in range(1, 11):
    s = starts[i]
    d = dur[i]
    end = starts[i + 1] if i < 10 else TOTAL
    scenes.append((i, s, end))
    cs = chunks(sub[str(i)])
    tot = sum(len(c) for c in cs)
    cur = s
    scene_chunks_timing[i] = []
    for c in cs:
        cd = d * len(c) / tot
        subs.append((cur, cd, c, i))
        scene_chunks_timing[i].append((cur, cd, c))
        cur += cd


def find_chunk_time(scene_idx: int, keyword: str, fallback_frac: float = 0.35) -> float:
    for st, _cd, txt in scene_chunks_timing[scene_idx]:
        if keyword in txt:
            return st
    return starts[scene_idx] + dur[scene_idx] * fallback_frac


H = []
H.append(
    f"""<!doctype html>
<html lang="ar" dir="rtl" data-resolution="portrait">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1080, height=1920" />
<script src="assets/gsap.min.js"></script>
<style>
@font-face{{font-family:"KufiB";src:url("assets/fonts/NotoKufiArabic-Bold.ttf");font-weight:700}}
@font-face{{font-family:"KufiBlack";src:url("assets/fonts/NotoKufiArabic-Black.ttf");font-weight:900}}
*{{margin:0;padding:0;box-sizing:border-box}}
html,body{{width:1080px;height:1920px;overflow:hidden;background:#070605}}
#root{{position:relative;width:1080px;height:1920px;overflow:hidden;background:#070605;font-family:"KufiB",sans-serif;color:#f7f1e3}}

/* Scene containers & Ken Burns framing */
.scene{{position:absolute;left:0;top:0;width:1080px;height:1920px;overflow:hidden}}
.scene img.bg{{position:absolute;left:-70px;top:-120px;width:1220px;height:2160px;object-fit:cover;transform-origin:50% 50%;will-change:transform}}

/* Cinematic lighting, vignette & gradient scrims */
.vig{{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 44%,rgba(0,0,0,0) 48%,rgba(8,5,3,.58) 100%)}}
.topshade{{position:absolute;inset:0;pointer-events:none;z-index:20;background:linear-gradient(180deg,rgba(7,5,3,.93),rgba(7,5,3,0) 29%,rgba(7,5,3,0) 61%,rgba(7,5,3,.86) 88%,rgba(7,5,3,.98))}}

/* Subtle letterbox & film grain */
.letter-top,.letter-bot{{position:absolute;left:0;right:0;height:32px;background:#050403;z-index:60;pointer-events:none}}
.letter-top{{top:0}}.letter-bot{{bottom:0}}
#fx{{position:absolute;inset:0;width:1080px;height:1920px;z-index:25;pointer-events:none}}

/* Pharos distribution grid — fixed heading zone (owner order 2026-12-03) */
.heading{{position:absolute;top:80px;right:76px;left:76px;display:flex;flex-direction:column;align-items:flex-start;gap:8px;text-align:right;pointer-events:none;z-index:40;opacity:0}}
.heading .chapter{{font-size:28px;display:flex;align-items:center;gap:14px;color:#f4d09b}}
.heading .ccount{{font-weight:700;color:#f1d39b;border-right:3px solid #daae70;padding-right:13px}}
.heading h2{{font-family:"KufiBlack";font-size:69px;line-height:1.35;color:#fff1d6;text-shadow:0 4px 18px rgba(0,0,0,.72)}}
.heading .bar{{width:90px;height:4px;background:#d9aa68;margin:1px 0 4px}}
.heading small{{font-size:32px;line-height:1.6;color:#f5d8a6}}
.heading.open-h,.heading.final-h{{top:125px}}
.heading.open-h h2,.heading.final-h h2{{font-size:95px;line-height:1.3}}
.notice{{position:absolute;left:80px;right:80px;bottom:450px;color:#f8e3ba;font-size:28px;text-align:center;background:rgba(10,7,4,.78);padding:6px 15px;border-radius:7px;z-index:40;opacity:0}}
.footer{{position:absolute;z-index:65;left:76px;right:76px;bottom:72px;display:flex;align-items:center;gap:16px;direction:ltr;color:#b8a989;font:700 28px Arial,sans-serif}}
.footer .track{{height:3px;background:rgba(211,193,163,.2);flex:1}}
.footer .fill{{height:100%;background:#e9b878;transform-origin:left;transform:scaleX(0)}}
.footer .serial{{letter-spacing:2px}}

/* Subtitles — pharos caption pill, fixed bottom zone */
.sub{{position:absolute;left:54px;right:54px;bottom:154px;display:flex;justify-content:center;align-items:center;z-index:55;opacity:0;pointer-events:none}}
.sub-box{{display:inline-block;max-width:960px;padding:18px 24px 21px;border-radius:12px;background:rgba(10,7,4,.88);border-bottom:3px solid #cda772;box-shadow:0 14px 36px rgba(0,0,0,.5);text-align:center;color:#fffaf0;font-size:50px;line-height:1.65;font-weight:700;direction:rtl;text-shadow:0 2px 5px rgba(0,0,0,.45)}}
.sub-box .hl{{color:#f7cc6f;font-family:"KufiBlack"}}

</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="1080" data-height="1920">
<div class="letter-top"></div>
<div class="letter-bot"></div>
"""
)

# Scene HTML generation
for i, s, e in scenes:
    s0 = max(0.0, s - 0.45) if i > 1 else 0.0
    dur_clip = (e - s0 + 0.45) if i < 10 else (e - s0)
    chap_num, chap_name = CHAPTERS[i]
    kick, htitle, hsub = HEADINGS[i]
    hcls = "heading open-h" if i == 1 else ("heading final-h" if i == 10 else "heading")
    small_html = f"<small>{hsub}</small>" if hsub else ""
    heading_html = (
        f'<div class="{hcls}" id="hd{i}">'
        f'<div class="chapter"><span class="ccount">{chap_num} / ١٠</span><span>{kick}</span></div>'
        f"<h2>{htitle}</h2>"
        f'<div class="bar"></div>'
        f"{small_html}"
        f"</div>"
    )
    notice_html = f'<div class="notice" id="nt{i}">{NOTICES[i]}</div>' if i in NOTICES else ""

    # Rule 27 (owner): this film carries NO floating card or pill. The only
    # text furniture is the pharos grid heading (.heading), the earned fact
    # in the .notice slot and the bottom caption pill.
    extra = ""

    scene_cls = "scene clip"
    H.append(
        f'<div class="{scene_cls}" id="sc{i}" data-start="{s0:.2f}" data-duration="{dur_clip:.2f}" data-track-index="{i}">'
        f'<img class="bg" id="bg{i}" src="assets/img/s{i}.jpg" />'
        f"<div class=\"topshade\"></div><div class=\"vig\"></div>{extra}{heading_html}{notice_html}"
        f"</div>"
    )

# Canvas atmospheric FX layer (deterministic via tl.time())
H.append('<canvas id="fx" width="1080" height="1920"></canvas>')

# Pharos-grid footer: serial + progress track (fill driven by the master timeline)
H.append(
    '<div class="footer"><span class="serial">UHUD</span>'
    '<div class="track"><div class="fill" id="prog-fill"></div></div>'
    "<span>625 CE</span></div>"
)

# Subtitles — always in the fixed bottom zone (pharos grid)
for k, (st, d, c, si) in enumerate(subs):
    formatted = format_subtitle(c)
    H.append(
        f'<div class="sub clip" id="sb{k}" data-start="{st:.2f}" data-duration="{d:.2f}" data-track-index="20">'
        f'<div class="sub-box">{formatted}</div>'
        f"</div>"
    )

# Audio tracks
H.append(
    f'<audio id="vo" src="assets/audio/vo.mp3" data-start="0" data-duration="{round(TOTAL - TAIL, 2)}" data-track-index="30" data-volume="1"></audio>'
)
H.append(
    f'<audio id="mus" src="assets/audio/music.mp3" data-start="0" data-duration="{TOTAL}" data-track-index="31" data-volume="0.22" data-fade-in="1.8" data-fade-out="3.2"></audio>'
)

# Script & GSAP Timeline
H.append("</div>\n<script>\nwindow.__timelines=window.__timelines||{};\nconst tl=gsap.timeline({paused:true});")

# Global progress — pharos footer fill
H.append(f'tl.fromTo("#prog-fill",{{scaleX:0}},{{scaleX:1,duration:{TOTAL:.2f},ease:"none"}},0);')

# Scene transitions + tailored Ken Burns choreography + chapter pills
cam_motions = {
    1: {"sx": 1.0, "ex": 1.09, "fx": 0, "tx": -22, "fy": 10, "ty": -26},
    2: {"sx": 1.02, "ex": 1.11, "fx": -24, "tx": 24, "fy": 12, "ty": -14},
    3: {"sx": 1.0, "ex": 1.04, "fx": 0, "tx": 0, "fy": 12, "ty": -18},  # Keep map framed cleanly
    4: {"sx": 1.0, "ex": 1.09, "fx": 16, "tx": -14, "fy": 18, "ty": -20},
    5: {"sx": 1.04, "ex": 1.12, "fx": 28, "tx": -30, "fy": -10, "ty": 14},
    6: {"sx": 1.01, "ex": 1.11, "fx": -18, "tx": 18, "fy": 18, "ty": -18},
    7: {"sx": 1.02, "ex": 1.10, "fx": 12, "tx": -12, "fy": 26, "ty": -22},
    8: {"sx": 1.0, "ex": 1.12, "fx": -16, "tx": 16, "fy": 20, "ty": -24},
    9: {"sx": 1.01, "ex": 1.07, "fx": 0, "tx": 0, "fy": 12, "ty": -12},  # Keep split symmetrical!
    10: {"sx": 1.10, "ex": 1.01, "fx": 14, "tx": -10, "fy": -14, "ty": 10},  # Emotional pull-back
}

for i, s, e in scenes:
    s0 = max(0.0, s - 0.45) if i > 1 else 0.0
    L = (e - s0 + 0.45) if i < 10 else (e - s0)
    cm = cam_motions[i]
    if i > 1:
        H.append(f'tl.fromTo("#sc{i}",{{opacity:0}},{{opacity:1,duration:0.45,ease:"power2.inOut"}},{s0:.2f});')
    else:
        H.append('tl.set("#sc1",{opacity:1},0);')
    H.append(
        f'tl.fromTo("#bg{i}",{{scale:{cm["sx"]},x:{cm["fx"]},y:{cm["fy"]}}},'
        f'{{scale:{cm["ex"]},x:{cm["tx"]},y:{cm["ty"]},duration:{L:.2f},ease:"sine.inOut"}},{s0:.2f});'
    )
    # Pharos-grid heading in/out (one slot, every scene)
    hd_in = s + 0.25 if i > 1 else 0.35
    H.append(f'tl.fromTo("#hd{i}",{{opacity:0,y:-14}},{{opacity:1,y:0,duration:0.5,ease:"power2.out"}},{hd_in:.2f});')
    if i < 10:
        H.append(f'tl.to("#hd{i}",{{opacity:0,y:-10,duration:0.35}},{e - 0.45:.2f});')

# Subtitles smooth fade & subtle rise
for k, (st, d, _c, _si) in enumerate(subs):
    fade_out_t = max(st + 0.15, st + d - 0.16)
    H.append(f'tl.fromTo("#sb{k}",{{opacity:0,y:16}},{{opacity:1,y:0,duration:0.22,ease:"power2.out"}},{st:.2f});')
    H.append(f'tl.to("#sb{k}",{{opacity:0,y:-6,duration:0.16,ease:"power1.in"}},{fade_out_t:.2f});')

# Rule 27: no device panels and no floating notice line in this film — the
# pharos .notice slot is empty (NOTICES = {}), so no extra motion is appended.

# Deterministic Canvas Particle Engine synced to tl.time()
s1_s, s2_s, s3_s, s4_s, s5_s, s6_s, s7_s, s8_s, s9_s, s10_s = [starts[k] for k in range(1, 11)]
H.append(f"""
const fxCanvas=document.getElementById("fx");
const ctx=fxCanvas.getContext("2d");
function rng(seed){{let s=seed>>>0;return function(){{s=(s*1664525+1013904223)>>>0;return s/4294967296;}};}}
const R=rng(7719);
const MOTES=Array.from({{length:46}},()=>({{x:R()*1080,y:R()*1920,r:1.4+R()*3.2,vx:(R()-0.5)*18,vy:-12-R()*26,ph:R()*6.28,a:0.25+R()*0.45}}));

function renderFX(t){{
  ctx.clearRect(0,0,1080,1920);
  // Warm golden dust motes / battle embers for all other scenes
  const isBattle=(t>={s4_s:.2f} && t<{s10_s:.2f});
  const isWarmSun=(t<{s2_s:.2f} || t>={s10_s:.2f});
  if(isWarmSun){{
    const grd=ctx.createRadialGradient(840,420,40,840,420,820);
    const pulse=0.11+0.04*Math.sin(t*1.1);
    grd.addColorStop(0,`rgba(255,216,130,${{pulse.toFixed(3)}})`);
    grd.addColorStop(1,"rgba(255,200,100,0)");
    ctx.fillStyle=grd;
    ctx.fillRect(0,0,1080,1920);
  }}
  for(const m of MOTES){{
    const px=((m.x+m.vx*t)%1080+1080)%1080;
    const py=((m.y+m.vy*t)%1920+1920)%1920;
    const tw=0.55+0.45*Math.sin(t*1.7+m.ph);
    const al=m.a*tw;
    ctx.fillStyle=isBattle
      ? `rgba(255,176,98,${{(al*0.9).toFixed(3)}})`
      : `rgba(255,228,168,${{(al*0.75).toFixed(3)}})`;
    ctx.beginPath();ctx.arc(px,py,m.r,0,6.283);ctx.fill();
  }}
}}
tl.eventCallback("onUpdate",function(){{renderFX(tl.time());}});
renderFX(0);
window.__timelines["main"]=tl;tl.seek(0);
</script>
</body></html>""")

out_html = f"{ROOT}/index.html"
with open(out_html, "w") as f:
    f.write("\n".join(H))

json.dump(
    {"starts": starts, "durations": dur, "total": TOTAL, "estimated": est},
    open(f"{ROOT}/src/timing.json", "w"),
    indent=1,
)
print("Built index.html | total:", TOTAL, "| est:", est)
