#!/usr/bin/env python3
"""TARIQ-711 — builds the HyperFrames composition (index.html) for the film
«طارق بن زياد · عبور المضيق ٧١١».

Adapted from BASE-01 (base-project/tools/build.py), whose builder was written
for a different film. Every film-specific device of that source was removed and
replaced with a Tariq-specific one earned by this film's own narration:

  removed (source film)                  replaced with (Tariq-711)
  -------------------------------------  --------------------------------------
  route data + map scene + route SVG     no map scene; scene 3 is the speech
  commander chain of three names         quote card «أين المفر؟» + source chip
  three-card martyrdom row               battle-length card (٨ أيام) + place
  nine broken swords panel + sword SVG   deserting-wings card + line-break chip
  split-screen of two source documents   two city chips (قرطبة / طليطلة)
  finale slogan of the source film       finale «باب الأندلس» + sources card
  chapter titles of the source film      chapter titles of Tariq's story
  subtitle forced to the TOP in scene 3  subtitles ALWAYS at the bottom
  particle skip for the map scene        stars on the night crossing,
                                         embers on the battle, sun elsewhere

The generic skeleton is kept as-is: plates, Ken Burns, transitions, bottom
subtitles with highlights, chapter pills, progress bar, music/VO tracks and
the deterministic canvas particle layer.
"""
import html
import json
import os
import re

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
    1: ("٠١", "سنة ٩٢ للهجرة"),
    2: ("٠٢", "العبور بالليل"),
    3: ("٠٣", "أين المفر؟"),
    4: ("٠٤", "المدد من موسى"),
    5: ("٠٥", "لذريق يزحف"),
    6: ("٠٦", "وادي لكة"),
    7: ("٠٧", "انسحاب الجناحين"),
    8: ("٠٨", "نهاية لذريق"),
    9: ("٠٩", "سقوط المملكة"),
    10: ("١٠", "باب الأندلس"),
}

HIGHLIGHT_TERMS = sorted(
    [
        "طارق بن زياد",
        "موسى بن نصير",
        "جبل طارق",
        "البحر من ورائكم",
        "أين المفر",
        "وادي لكة",
        "ولاد ويتيزا",
        "المصادر المتأخرة",
        "سبع مية وإحدى عشر",
        "تمانية أيام",
        "سبع آلاف",
        "خمس آلاف",
        "تناشر ألف",
        "١٢ ألف",
        "٧ آلاف",
        "٥ آلاف",
        "٩٢ هـ",
        "٧١١",
        "المضيق",
        "البربر",
        "لذريق",
        "القوط",
        "قرطبة",
        "طليطلة",
        "العاصمة",
        "الأندلس",
        "أيبيريا",
        "جناحين",
        "الميدان",
    ],
    key=len,
    reverse=True,
)
HL_RE = re.compile("(" + "|".join(re.escape(w) for w in HIGHLIGHT_TERMS) + ")")


def format_subtitle(text: str) -> str:
    parts = HL_RE.split(text)
    out = []
    for p in parts:
        if not p:
            continue
        esc = html.escape(p)
        if HL_RE.fullmatch(p):
            out.append(f'<span class="hl">{esc}</span>')
        else:
            out.append(esc)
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
.shade-bot{{position:absolute;left:0;right:0;bottom:0;height:660px;pointer-events:none;background:linear-gradient(to top,rgba(8,6,4,.88) 0%,rgba(8,6,4,.55) 45%,rgba(8,6,4,0) 100%)}}
.shade-top{{position:absolute;left:0;right:0;top:0;height:360px;pointer-events:none;background:linear-gradient(to bottom,rgba(8,6,4,.68) 0%,rgba(8,6,4,0) 100%)}}

/* Subtle letterbox & film grain */
.letter-top,.letter-bot{{position:absolute;left:0;right:0;height:32px;background:#050403;z-index:60;pointer-events:none}}
.letter-top{{top:0}}.letter-bot{{bottom:0}}
#fx{{position:absolute;inset:0;width:1080px;height:1920px;z-index:25;pointer-events:none}}

/* Top documentary progress bar & chapter tag */
#prog-wrap{{position:absolute;left:0;right:0;top:32px;height:5px;background:rgba(255,255,255,.12);z-index:65}}
#prog-bar{{height:100%;width:0%;background:linear-gradient(90deg,#b7791f,#f6d37a,#e09b3d);box-shadow:0 0 12px rgba(246,211,122,.75)}}
.chap-pill{{position:absolute;top:54px;right:44px;display:inline-flex;align-items:center;gap:14px;padding:10px 24px;border-radius:999px;background:rgba(14,10,6,.72);border:1.5px solid rgba(217,164,65,.48);backdrop-filter:blur(10px);font-size:28px;color:#f5deb3;z-index:50;opacity:0;box-shadow:0 8px 24px rgba(0,0,0,.45)}}
.chap-num{{font-family:"KufiBlack";color:#f7d489;font-size:28px}}
.chap-dot{{width:8px;height:8px;border-radius:50%;background:#e4a948;box-shadow:0 0 8px #e4a948}}

/* Frosted editorial subtitles — always at the bottom */
.sub{{position:absolute;left:54px;right:54px;bottom:145px;display:flex;justify-content:center;align-items:center;z-index:55;opacity:0;pointer-events:none}}
.sub-box{{display:inline-block;max-width:960px;padding:20px 34px;border-radius:26px;background:rgba(12,9,6,.76);border:1.5px solid rgba(224,175,78,.38);box-shadow:0 14px 40px rgba(0,0,0,.62);text-align:center;color:#fbf6ea;font-size:48px;line-height:1.52;font-weight:700;direction:rtl;text-shadow:0 2px 8px rgba(0,0,0,.75)}}
.sub-box .hl{{color:#f7cc6f;font-family:"KufiBlack"}}

/* Scene 1 Hero Title */
.hero-wrap{{position:absolute;left:60px;right:60px;top:210px;text-align:center;z-index:35;pointer-events:none}}
.hero-eyebrow{{display:inline-flex;align-items:center;gap:14px;padding:10px 28px;border-radius:999px;background:rgba(18,11,5,.72);border:1.5px solid rgba(228,175,76,.6);color:#f8dfa5;font-size:32px;letter-spacing:0.5px;opacity:0}}
.hero-title{{margin-top:24px;font-family:"KufiBlack";font-size:146px;line-height:1.1;color:#fff4dc;text-shadow:0 10px 40px rgba(0,0,0,.9),0 2px 10px rgba(217,154,54,.35);opacity:0}}
.hero-rule{{width:420px;height:4px;margin:24px auto 22px;background:linear-gradient(90deg,transparent,#f2c15e,transparent);opacity:0}}
.hero-sub{{display:inline-block;font-size:42px;color:#ffffff;padding:10px 26px;border-radius:18px;background:rgba(10,7,4,.62);border:1px solid rgba(217,164,65,.30);text-shadow:0 4px 18px rgba(0,0,0,.95);opacity:0}}

/* Documentary callout cards & badges */
.card-glass{{position:absolute;background:rgba(14,10,6,.82);border:2px solid rgba(218,166,68,.58);border-radius:24px;padding:18px 34px;box-shadow:0 14px 36px rgba(0,0,0,.6);backdrop-filter:blur(10px);opacity:0;z-index:36}}
.card-title{{font-family:"KufiBlack";font-size:40px;color:#f7cc6f;line-height:1.35}}
.card-desc{{font-size:32px;color:#f5ecda;margin-top:6px;line-height:1.4}}
.badge-gold{{display:inline-flex;align-items:center;gap:12px;background:rgba(20,12,6,.84);border:2px solid #dfa945;border-radius:999px;padding:12px 30px;font-size:34px;color:#ffeab8;box-shadow:0 10px 28px rgba(0,0,0,.55);opacity:0;position:absolute;z-index:36}}

/* Scene 9 two-city chips */
.city-chip{{position:absolute;display:inline-flex;align-items:center;gap:16px;padding:14px 30px;border-radius:20px;background:rgba(14,10,6,.86);border:2px solid rgba(218,166,68,.6);font-family:"KufiBlack";font-size:38px;color:#fff3d6;z-index:36;opacity:0;box-shadow:0 12px 30px rgba(0,0,0,.55)}}
.city-num{{width:48px;height:48px;border-radius:50%;background:linear-gradient(135deg,#e2ad47,#b0741c);color:#120b05;font-size:28px;display:flex;align-items:center;justify-content:center;flex-shrink:0}}

/* Scene 10 Closing Credits */
.sources-card{{position:absolute;left:70px;right:70px;top:470px;background:rgba(12,8,5,.86);border:2px solid rgba(217,164,65,.55);border-radius:28px;padding:28px 34px;text-align:center;z-index:38;opacity:0;box-shadow:0 18px 46px rgba(0,0,0,.72)}}
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="1080" data-height="1920">
<div class="letter-top"></div>
<div class="letter-bot"></div>
<div id="prog-wrap"><div id="prog-bar"></div></div>
"""
)

# Scene HTML generation
for i, s, e in scenes:
    s0 = max(0.0, s - 0.45) if i > 1 else 0.0
    dur_clip = (e - s0 + 0.45) if i < 10 else (e - s0)
    chap_num, chap_name = CHAPTERS[i]
    chap_html = (
        f'<div class="chap-pill" id="ch{i}">'
        f'<span class="chap-num">{chap_num}</span><span class="chap-dot"></span><span>{chap_name}</span>'
        f"</div>"
    )

    extra = ""
    if i == 1:
        extra = (
            '<div class="hero-wrap">'
            '<div class="hero-eyebrow" id="h1-eye">٧١١ م · ٩٢ هـ · المضيق</div>'
            '<div class="hero-title" id="t1">طارق بن زياد</div>'
            '<div class="hero-rule" id="t1-rule"></div>'
            '<div class="hero-sub" id="t1b">سبعة آلاف مقاتل، معظمهم من البربر</div>'
            "</div>"
        )
    elif i == 2:
        extra = (
            '<div class="badge-gold" id="sc2-loc" style="top:150px;left:50%;transform:translateX(-50%);white-space:nowrap">المضيق · عبور ليلاً</div>'
            '<div class="card-glass" id="sc2-card" style="top:250px;left:60px;right:60px;text-align:center">'
            '<div class="card-title">جبل طارق</div>'
            '<div class="card-desc">الصخرة الكبيرة اللي حملت اسمه من يومها</div>'
            "</div>"
        )
    elif i == 3:
        extra = (
            '<div class="card-glass" id="sc3-quote" style="top:150px;left:48px;right:48px;text-align:center">'
            '<div class="card-title" style="font-size:56px;line-height:1.45">«أين المفر؟»</div>'
            '<div class="card-desc" style="font-size:36px">البحر من ورائكم والعدو أمامكم</div>'
            "</div>"
            '<div class="badge-gold" id="sc3-src" style="top:410px;left:50%;transform:translateX(-50%);white-space:nowrap">يُروى أنه قالها · رواية المصادر المتأخرة</div>'
        )
    elif i == 4:
        extra = (
            '<div class="badge-gold" id="sc4-num" style="top:150px;left:50%;transform:translateX(-50%);white-space:nowrap">٥٬٠٠٠ مدد من موسى</div>'
            '<div class="card-glass" id="sc4-card" style="top:250px;left:64px;right:64px;text-align:center">'
            '<div class="card-title">الجيش يصير حوالي ١٢٬٠٠٠</div>'
            '<div class="card-desc">أكبر من قبل، ولسا أصغر من جيش القوط</div>'
            "</div>"
        )
    elif i == 5:
        extra = (
            '<div class="badge-gold" id="sc5-king" style="top:150px;left:50%;transform:translateX(-50%);white-space:nowrap">لذريق · ملك القوط</div>'
            '<div class="card-glass" id="sc5-card" style="top:250px;left:64px;right:64px;text-align:center">'
            '<div class="card-title">زحف من الشمال</div>'
            '<div class="card-desc">بجيش أكبر بكثير من جيش طارق</div>'
            "</div>"
        )
    elif i == 6:
        extra = (
            '<div class="card-glass" id="sc6-place" style="top:150px;left:60px;right:60px;text-align:center">'
            '<div class="card-title">وادي لكة · تموز ٧١١</div>'
            '<div class="card-desc">المواجهة اللي قررت مصير أيبيريا</div>'
            "</div>"
            '<div class="badge-gold" id="sc6-days" style="top:350px;left:50%;transform:translateX(-50%);white-space:nowrap">ثمانية أيام من القتال</div>'
        )
    elif i == 7:
        extra = (
            '<div class="card-glass" id="sc7-card" style="top:150px;left:56px;right:56px;text-align:center">'
            '<div class="card-title">جناحين من جيش القوط ينسحبون</div>'
            '<div class="card-desc">تحت قيادة ولاد ويتيزا · الرواية التقليدية</div>'
            "</div>"
            '<div class="badge-gold" id="sc7-crack" style="top:350px;left:50%;transform:translateX(-50%);white-space:nowrap">صفوف لذريق تنكسر</div>'
        )
    elif i == 8:
        extra = (
            '<div class="card-glass" id="sc8-card" style="top:150px;left:60px;right:60px;text-align:center">'
            '<div class="card-title">لذريق يُقتل في المعركة</div>'
            '<div class="card-desc">حصان بلا راكب · جزمة عند النهر</div>'
            "</div>"
        )
    elif i == 9:
        extra = (
            '<div class="city-chip" id="sc9-c1" style="top:170px;right:60px"><span class="city-num">١</span><span>قرطبة</span></div>'
            '<div class="city-chip" id="sc9-c2" style="top:262px;right:60px"><span class="city-num">٢</span><span>طليطلة · العاصمة</span></div>'
            '<div class="badge-gold" id="sc9-fast" style="top:370px;left:50%;transform:translateX(-50%);white-space:nowrap">مملكة كاملة بأقل من سنة</div>'
        )
    elif i == 10:
        extra = (
            '<div class="hero-wrap" style="top:150px">'
            '<div class="hero-eyebrow" id="sc10-eye">أيبيريا · ٧١١ م · ٩٢ هـ</div>'
            '<div class="hero-title" id="sc10-title" style="font-size:118px;margin-top:18px">باب الأندلس</div>'
            '<div class="hero-rule" id="sc10-rule" style="margin:18px auto 16px"></div>'
            '<div class="hero-sub" id="sc10-sub" style="font-size:38px">قرون من الحكم الإسلامي في أيبيريا</div>'
            "</div>"
            '<div class="sources-card" id="sc10-src">'
            '<div class="card-title" style="font-size:34px">المصادر</div>'
            '<div class="card-desc" style="font-size:28px;line-height:1.6;color:#f3e8d2">'
            "روايات الفتح الأولى والمتأخرة · الأرقام كما وصلتنا"
            "</div>"
            "</div>"
        )

    H.append(
        f'<div class="scene clip" id="sc{i}" data-start="{s0:.2f}" data-duration="{dur_clip:.2f}" data-track-index="{i}">'
        f'<img class="bg" id="bg{i}" src="assets/img/s{i}.jpg" />'
        f'<div class="shade-top"></div><div class="shade-bot"></div><div class="vig"></div>{extra}{chap_html}'
        f"</div>"
    )

# Canvas atmospheric FX layer (deterministic via tl.time())
H.append('<canvas id="fx" width="1080" height="1920"></canvas>')

# Subtitles — always at the bottom, no scene gets a top position any more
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

# Global progress bar tween
H.append(f'tl.fromTo("#prog-bar",{{width:"0%"}},{{width:"100%",duration:{TOTAL:.2f},ease:"none"}},0);')

# Scene transitions + tailored Ken Burns choreography + chapter pills
cam_motions = {
    1: {"sx": 1.0, "ex": 1.09, "fx": 0, "tx": -22, "fy": 10, "ty": -26},
    2: {"sx": 1.02, "ex": 1.11, "fx": -24, "tx": 24, "fy": 12, "ty": -14},
    3: {"sx": 1.0, "ex": 1.07, "fx": 0, "tx": 0, "fy": 14, "ty": -20},
    4: {"sx": 1.0, "ex": 1.09, "fx": 16, "tx": -14, "fy": 18, "ty": -20},
    5: {"sx": 1.04, "ex": 1.12, "fx": 28, "tx": -30, "fy": -10, "ty": 14},
    6: {"sx": 1.01, "ex": 1.11, "fx": -18, "tx": 18, "fy": 18, "ty": -18},
    7: {"sx": 1.02, "ex": 1.10, "fx": 12, "tx": -12, "fy": 26, "ty": -22},
    8: {"sx": 1.0, "ex": 1.12, "fx": -16, "tx": 16, "fy": 20, "ty": -24},
    9: {"sx": 1.01, "ex": 1.08, "fx": 0, "tx": 0, "fy": 12, "ty": -12},
    10: {"sx": 1.10, "ex": 1.01, "fx": 14, "tx": -10, "fy": -14, "ty": 10},  # pull back at the end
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
    # Chapter badge in/out
    ch_in = s + 0.25 if i > 1 else 0.5
    ch_out = e - 0.45
    if i > 1:
        H.append(f'tl.fromTo("#ch{i}",{{opacity:0,y:-14}},{{opacity:1,y:0,duration:0.45,ease:"power2.out"}},{ch_in:.2f});')
        H.append(f'tl.to("#ch{i}",{{opacity:0,y:-10,duration:0.35}},{ch_out:.2f});')

# Subtitles smooth fade & subtle rise
for k, (st, d, _c, _si) in enumerate(subs):
    fade_out_t = max(st + 0.15, st + d - 0.16)
    H.append(f'tl.fromTo("#sb{k}",{{opacity:0,y:16}},{{opacity:1,y:0,duration:0.22,ease:"power2.out"}},{st:.2f});')
    H.append(f'tl.to("#sb{k}",{{opacity:0,y:-6,duration:0.16,ease:"power1.in"}},{fade_out_t:.2f});')

# Scene 1 Hero animation
s1_end = starts[1] + dur[1] - 0.35
H.append(
    f'tl.fromTo("#h1-eye",{{opacity:0,y:18}},{{opacity:1,y:0,duration:0.7,ease:"power2.out"}},0.25);'
    f'tl.fromTo("#t1",{{opacity:0,y:34,scale:0.95}},{{opacity:1,y:0,scale:1,duration:0.95,ease:"power3.out"}},0.45);'
    f'tl.fromTo("#t1-rule",{{opacity:0,scaleX:0}},{{opacity:1,scaleX:1,duration:0.8,ease:"power2.out"}},0.85);'
    f'tl.fromTo("#t1b",{{opacity:0,y:16}},{{opacity:1,y:0,duration:0.75,ease:"power2.out"}},1.1);'
    f'tl.to(["#h1-eye","#t1","#t1-rule","#t1b"],{{opacity:0,y:-14,duration:0.7,ease:"power2.in"}},{s1_end - 0.5:.2f});'
)

# Scene 2 — the strait at night, then the rock that carries his name
t_rock = find_chunk_time(2, "جبل طارق", 0.72)
H.append(
    f'tl.fromTo("#sc2-loc",{{opacity:0,y:-14}},{{opacity:1,y:0,duration:0.5,ease:"power2.out"}},{starts[2] + 0.5:.2f});'
    f'tl.fromTo("#sc2-card",{{opacity:0,y:-18}},{{opacity:1,y:0,duration:0.55,ease:"power2.out"}},{t_rock:.2f});'
    f'tl.to(["#sc2-loc","#sc2-card"],{{opacity:0,duration:0.4}},{starts[2] + dur[2] - 0.4:.2f});'
)

# Scene 3 — the reported speech, marked as a report
t_speech = find_chunk_time(3, "أين المفر", 0.22)
t_reported = find_chunk_time(3, "المتأخرة", 0.62)
H.append(
    f'tl.fromTo("#sc3-quote",{{opacity:0,scale:0.96,y:-14}},{{opacity:1,scale:1,y:0,duration:0.6,ease:"power2.out"}},{t_speech:.2f});'
    f'tl.fromTo("#sc3-src",{{opacity:0,y:12}},{{opacity:1,y:0,duration:0.5,ease:"power2.out"}},{t_reported:.2f});'
    f'tl.to(["#sc3-quote","#sc3-src"],{{opacity:0,duration:0.4}},{starts[3] + dur[3] - 0.4:.2f});'
)

# Scene 4 — the 5,000 reinforcements, and the new total
t_5k = find_chunk_time(4, "٥ آلاف", 0.12)
t_12k = find_chunk_time(4, "١٢ ألف", 0.5)
H.append(
    f'tl.fromTo("#sc4-num",{{opacity:0,y:-14}},{{opacity:1,y:0,duration:0.5,ease:"power2.out"}},{t_5k:.2f});'
    f'tl.fromTo("#sc4-card",{{opacity:0,y:16,scale:0.97}},{{opacity:1,y:0,scale:1,duration:0.55,ease:"power2.out"}},{t_12k + 0.3:.2f});'
    f'tl.to(["#sc4-num","#sc4-card"],{{opacity:0,duration:0.4}},{starts[4] + dur[4] - 0.4:.2f});'
)

# Scene 5 — Roderic marches from the north
t_king5 = find_chunk_time(5, "لذريق", 0.18)
t_north5 = find_chunk_time(5, "الشمال", 0.55)
H.append(
    f'tl.fromTo("#sc5-king",{{opacity:0,y:-14}},{{opacity:1,y:0,duration:0.5,ease:"power2.out"}},{t_king5:.2f});'
    f'tl.fromTo("#sc5-card",{{opacity:0,y:16}},{{opacity:1,y:0,duration:0.55,ease:"power2.out"}},{t_north5:.2f});'
    f'tl.to(["#sc5-king","#sc5-card"],{{opacity:0,duration:0.4}},{starts[5] + dur[5] - 0.4:.2f});'
)

# Scene 6 — the place and the eight days
t_place6 = find_chunk_time(6, "وادي لكة", 0.2)
t_days6 = find_chunk_time(6, "تمانية", 0.62)
H.append(
    f'tl.fromTo("#sc6-place",{{opacity:0,y:-16}},{{opacity:1,y:0,duration:0.55,ease:"power2.out"}},{t_place6:.2f});'
    f'tl.fromTo("#sc6-days",{{opacity:0,y:12}},{{opacity:1,y:0,duration:0.5,ease:"power2.out"}},{t_days6:.2f});'
    f'tl.to(["#sc6-place","#sc6-days"],{{opacity:0,duration:0.4}},{starts[6] + dur[6] - 0.4:.2f});'
)

# Scene 7 — the two wings leave the field
t_wings7 = find_chunk_time(7, "ولاد ويتيزا", 0.3)
t_crack7 = find_chunk_time(7, "كسر", 0.72)
H.append(
    f'tl.fromTo("#sc7-card",{{opacity:0,y:-16}},{{opacity:1,y:0,duration:0.55,ease:"power2.out"}},{t_wings7:.2f});'
    f'tl.fromTo("#sc7-crack",{{opacity:0,y:12}},{{opacity:1,y:0,duration:0.5,ease:"power2.out"}},{t_crack7:.2f});'
    f'tl.to(["#sc7-card","#sc7-crack"],{{opacity:0,duration:0.4}},{starts[7] + dur[7] - 0.4:.2f});'
)

# Scene 8 — the riderless horse and the boot
t_horse8 = find_chunk_time(8, "حصان", 0.5)
H.append(
    f'tl.fromTo("#sc8-card",{{opacity:0,y:-16}},{{opacity:1,y:0,duration:0.55,ease:"power2.out"}},{t_horse8:.2f});'
    f'tl.to("#sc8-card",{{opacity:0,duration:0.42}},{starts[8] + dur[8] - 0.35:.2f});'
)

# Scene 9 — two cities fall in one year
t_cord9 = find_chunk_time(9, "قرطبة", 0.28)
t_tol9 = find_chunk_time(9, "طليطلة", 0.46)
t_fast9 = find_chunk_time(9, "مملكة كاملة", 0.78)
H.append(
    f'tl.fromTo("#sc9-c1",{{opacity:0,x:-24}},{{opacity:1,x:0,duration:0.45,ease:"power2.out"}},{t_cord9:.2f});'
    f'tl.fromTo("#sc9-c2",{{opacity:0,x:-24}},{{opacity:1,x:0,duration:0.45,ease:"power2.out"}},{t_tol9:.2f});'
    f'tl.fromTo("#sc9-fast",{{opacity:0,y:14}},{{opacity:1,y:0,duration:0.5,ease:"power2.out"}},{t_fast9:.2f});'
    f'tl.to(["#sc9-c1","#sc9-c2","#sc9-fast"],{{opacity:0,duration:0.4}},{starts[9] + dur[9] - 0.35:.2f});'
)

# Scene 10 Finale & Sources
t_door10 = find_chunk_time(10, "الباب", 0.12)
t_src10 = TOTAL - 5.0
H.append(
    f'tl.fromTo("#sc10-eye",{{opacity:0,y:14}},{{opacity:1,y:0,duration:0.55}},{starts[10] + 0.4:.2f});'
    f'tl.fromTo("#sc10-title",{{opacity:0,scale:0.93,y:18}},{{opacity:1,scale:1,y:0,duration:0.75,ease:"power3.out"}},{t_door10:.2f});'
    f'tl.fromTo("#sc10-rule",{{opacity:0,scaleX:0}},{{opacity:1,scaleX:1,duration:0.6}},{t_door10 + 0.3:.2f});'
    f'tl.fromTo("#sc10-sub",{{opacity:0}},{{opacity:1,duration:0.6}},{t_door10 + 0.5:.2f});'
    f'tl.fromTo("#sc10-src",{{opacity:0,y:22}},{{opacity:1,y:0,duration:0.75,ease:"power2.out"}},{t_src10:.2f});'
)

# Deterministic Canvas Particle Engine synced to tl.time()
s1_s, s2_s, s3_s, s4_s, s5_s, s6_s, s7_s, s8_s, s9_s, s10_s = [starts[k] for k in range(1, 11)]
H.append(f"""
const fxCanvas=document.getElementById("fx");
const ctx=fxCanvas.getContext("2d");
function rng(seed){{let s=seed>>>0;return function(){{s=(s*1664525+1013904223)>>>0;return s/4294967296;}};}}
const R=rng(7111);
const MOTES=Array.from({{length:46}},()=>({{x:R()*1080,y:R()*1920,r:1.4+R()*3.2,vx:(R()-0.5)*18,vy:-12-R()*26,ph:R()*6.28,a:0.25+R()*0.45}}));
const STARS=Array.from({{length:60}},()=>({{x:R()*1080,y:40+R()*760,r:1.1+R()*2.2,ph:R()*6.28,sp:1.6+R()*2.8}}));
const EMBERS=Array.from({{length:40}},()=>({{x:300+R()*480,y:1120+R()*420,r:1.8+R()*3.6,vx:(R()-0.5)*36,vy:-45-R()*85,ph:R()*6.28,life:2.2+R()*2.4}}));

function renderFX(t){{
  ctx.clearRect(0,0,1080,1920);
  const night=(t>={s2_s:.2f} && t<{s3_s + dur[3] + GAP:.2f});
  const battle=(t>={s5_s:.2f} && t<{s9_s:.2f});
  const warm=(t<{s2_s:.2f} || t>={s9_s:.2f});

  if(warm){{
    const grd=ctx.createRadialGradient(840,420,40,840,420,820);
    const pulse=0.11+0.04*Math.sin(t*1.1);
    grd.addColorStop(0,`rgba(255,216,130,${{pulse.toFixed(3)}})`);
    grd.addColorStop(1,"rgba(255,200,100,0)");
    ctx.fillStyle=grd;
    ctx.fillRect(0,0,1080,1920);
  }}

  // Night crossing: a star field over the black water (scenes 2-3)
  if(night){{
    const lt=t-{s2_s:.2f};
    const fade=Math.min(1,lt/0.8);
    for(const st of STARS){{
      const al=(0.25+0.65*(0.5+0.5*Math.sin(lt*st.sp+st.ph)))*fade;
      ctx.fillStyle=`rgba(235,244,255,${{al.toFixed(3)}})`;
      ctx.beginPath();ctx.arc(st.x,st.y,st.r,0,6.283);ctx.fill();
    }}
  }}

  // Battle dust and embers (scenes 5-8)
  if(battle){{
    const lt=t-{s5_s:.2f};
    for(const em of EMBERS){{
      const age=((lt+em.ph)%em.life)/em.life;
      const ex=em.x+em.vx*age*em.life+Math.sin(age*9+em.ph)*16;
      const ey=em.y+em.vy*age*em.life;
      const al=Math.sin(age*Math.PI)*0.8;
      ctx.fillStyle=`rgba(255,${{Math.round(140+90*(1-age))}},58,${{al.toFixed(3)}})`;
      ctx.beginPath();ctx.arc(ex,ey,em.r*(1-age*0.5),0,6.283);ctx.fill();
    }}
  }}

  for(const m of MOTES){{
    const px=((m.x+m.vx*t)%1080+1080)%1080;
    const py=((m.y+m.vy*t)%1920+1920)%1920;
    const tw=0.55+0.45*Math.sin(t*1.7+m.ph);
    const al=m.a*tw;
    ctx.fillStyle=battle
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
