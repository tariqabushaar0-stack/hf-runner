#!/usr/bin/env python3
"""TEMPLATE BUILDER v1 — the data-driven HyperFrames builder (owner order
2026-12-03, template plan steps 2–3).

ONE builder for every BASE-01 film. The film's author writes NO code: all
film-specific data lives in <project>/scenes.json —

  {
    "series":  "معركة أحد",          // kicker shown beside the scene counter
    "serial":  "UHUD",               // footer serial (left)
    "year":    "625 CE",             // footer year (right)
    "highlight_terms": ["قريش", ...],// gold-highlight vocabulary (bare forms)
    "fx": {"profile": "warm-dust", "battle_from": 4, "battle_to": 10,
           "warm_before": 2, "warm_from": 10},
    "scenes": [
      {"title": "خروج قريش", "fact": "أبو سفيان بن حرب يقود الجيش",
       "kicker": null,               // null = the series name
       "notice": null,               // null = no .notice line this scene
       "cam": {"sx":1.0,"ex":1.09,"fx":0,"tx":-22,"fy":10,"ty":-26},
       "device": null}               // or a named device object (see below)
    ]
  }

Inputs read from the project: scenes.json, src/subtitles.json (the narration
per scene, keyed "1".."N"), src/durations.json (optional; estimated if absent).
Output: index.html + src/timing.json — the same contract as the hand builders.

Named devices (data only; the drawing/motion mechanism lives here):
  map-route   {"type":"map-route","route":[[x,y],...],"pin_mid":[x,y],
               "pin_end":[x,y],
               "commanders":[{"name","role","cue","at"}...]}
  martyr-row  {"type":"martyr-row","cards":[{"order","name","tag"}...],
               "cues":["زيد","جعفر","رواحة"], "notice_cue":"البخاري"}
  swords      {"type":"swords","count":9,"cue_name":"خالد","cue_count":"تسع سيوف"}
  split       {"type":"split","panels":[{"head","quote","color","side"}...],
               "cues":["البخاري","بيزنطية","١٢"]}
  sources     {"type":"sources","title":"المصادر التاريخية","lines":["...", "..."]}

FX profiles: "warm-dust" (Uhud) and "mutah-night" (base: map-skip + night
campfire). Parameters are scene indexes into the film's own starts table.

The pharos distribution grid (constitution rule 27) is mechanical here: one
heading slot per scene, the .notice slot, the footer strip, the bottom
caption pill. No floating text furniture is emitted by this builder.
"""
import html
import json
import os
import re
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TABLE = json.load(open(f"{ROOT}/scenes.json"))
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

SCENES = TABLE["scenes"]
N = len(SCENES)
SERIES = TABLE["series"]
SERIAL = TABLE["serial"]
YEAR = TABLE["year"]

starts = {}
t = LEAD
for i in range(1, N + 1):
    starts[i] = t
    t += dur[i] + GAP
TOTAL = round(t - GAP + TAIL, 2)


def ai(n: int) -> str:
    """Arabic-Indic numerals, zero-padded to 2 (٠١ … ١٠)."""
    out = "".join("٠١٢٣٤٥٦٧٨٩"[int(c)] for c in str(n))
    return "٠" + out if len(out) == 1 else out


def ai_total(n: int) -> str:
    return "".join("٠١٢٣٤٥٦٧٨٩"[int(c)] for c in str(n))


# Per-scene heading data from the table: (kicker, title, fact).
HEADINGS = {}
NOTICES = {}
for idx, sc in enumerate(SCENES, start=1):
    HEADINGS[idx] = (sc.get("kicker") or SERIES, sc["title"], sc.get("fact") or "")
    if sc.get("notice"):
        NOTICES[idx] = sc["notice"]

HIGHLIGHT_TERMS = sorted(TABLE.get("highlight_terms", []), key=len, reverse=True)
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
        if unicodedata.category(ch) == "Mn" or ch == "ـ":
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
for i in range(1, N + 1):
    s = starts[i]
    d = dur[i]
    end = starts[i + 1] if i < N else TOTAL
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


# SVG sword icon helper for the swords device (from BASE-01)
SWORD_SVG = (
    '<svg viewBox="0 0 36 80" width="34" height="72" class="sword-ico">'
    '<path d="M18 3 L23 14 L21 52 L28 54 L28 58 L20 58 L20 71 L24 75 L12 75 L16 71 L16 58 L8 58 L8 54 L15 52 L13 14 Z" '
    'fill="currentColor" stroke="rgba(255,235,190,0.45)" stroke-width="1.4"/>'
    '<path d="M10 34 L26 27" stroke="#180d07" stroke-width="3.2" stroke-linecap="round" class="crack"/>'
    "</svg>"
)

# ---------------------------------------------------------------- devices
DEVICES_USED = {
    (SCENES[i].get("device") or {}).get("type")
    for i in range(N)
} - {None}

DEVICE_CSS = {
    "shared": """
/* Shared device typography (in-scene diagrams only — no floating cards) */
.card-title{font-family:"KufiBlack";font-size:40px;color:#f7cc6f;line-height:1.35}
.card-desc{font-size:32px;color:#f5ecda;margin-top:6px;line-height:1.4}
""",
    "map-route": """
/* Map Route & Commander Chain device */
#route-svg{position:absolute;left:0;top:0;width:1080px;height:1920px;z-index:15}
.cmd-stack{position:absolute;left:44px;bottom:450px;width:460px;display:flex;flex-direction:column;gap:12px;z-index:38}
.cmd-item{display:flex;align-items:center;gap:16px;padding:12px 20px;border-radius:20px;background:rgba(18,12,7,.88);border:2px solid rgba(217,164,65,.65);box-shadow:0 10px 24px rgba(0,0,0,.45);opacity:0}
.cmd-num{width:44px;height:44px;border-radius:50%;background:linear-gradient(135deg,#e2ad47,#b0741c);color:#120b05;font-family:"KufiBlack";font-size:28px;display:flex;align-items:center;justify-content:center;flex-shrink:0}
.cmd-name{font-size:34px;color:#fff3d6;font-family:"KufiBlack"}
.cmd-role{font-size:24px;color:#dfc38a}
""",
    "martyr-row": """
/* Martyrdom Sequence device */
.martyr-row{position:absolute;left:54px;right:54px;top:440px;display:grid;grid-template-columns:repeat(3,1fr);gap:18px;z-index:38}
.martyr-card{background:rgba(16,10,7,.84);border:2px solid rgba(217,164,65,.42);border-radius:22px;padding:18px 16px;text-align:center;box-shadow:0 12px 28px rgba(0,0,0,.55);opacity:0}
.martyr-card.active{border-color:#c94536;background:rgba(32,12,10,.88)}
.martyr-order{font-size:24px;color:#e5b458}
.martyr-name{font-family:"KufiBlack";font-size:33px;color:#fff5e0;margin:8px 0 10px;line-height:1.3}
.martyr-tag{display:inline-block;padding:5px 18px;border-radius:999px;background:rgba(176,46,34,.85);color:#ffe4df;font-size:24px;opacity:0}
""",
    "swords": """
/* Broken Swords device */
.swords-panel{position:absolute;left:54px;right:54px;top:440px;background:rgba(14,9,6,.84);border:2px solid rgba(218,165,66,.58);border-radius:24px;padding:20px 28px;text-align:center;z-index:38;opacity:0;box-shadow:0 14px 34px rgba(0,0,0,.6)}
.swords-row{display:flex;justify-content:center;align-items:center;gap:14px;direction:ltr}
.sword-ico{color:#e8be68;opacity:0.22}
""",
    "split": """
/* Split Comparison device */
.split-panel{position:absolute;top:440px;width:468px;background:rgba(14,10,7,.85);border-radius:24px;padding:22px 24px;text-align:center;z-index:38;opacity:0;box-shadow:0 14px 36px rgba(0,0,0,.62)}
.split-right{right:36px;border:2px solid rgba(226,174,72,.7)}
.split-left{left:36px;border:2px solid rgba(154,184,214,.6)}
.split-head{font-family:"KufiBlack";font-size:38px;margin-bottom:8px}
.split-quote{font-size:32px;line-height:1.45;color:#f6eee0}
""",
    "sources": """
/* Closing Sources device */
.sources-card{position:absolute;left:70px;right:70px;top:520px;background:rgba(12,8,5,.86);border:2px solid rgba(217,164,65,.55);border-radius:28px;padding:28px 34px;text-align:center;z-index:38;opacity:0;box-shadow:0 18px 46px rgba(0,0,0,.72)}
""",
}


def device_html(i: int, dev: dict) -> str:
    t = dev["type"]
    if t == "map-route":
        pts_d = " L ".join(f"{x} {y}" for x, y in dev["route"])
        sx0, sy0 = dev["route"][0]
        mx, my = dev["pin_mid"]
        ktx, kty = dev["pin_end"]
        cmds = "".join(
            f'<div class="cmd-item" id="cmd{i}-{k + 1}"><div class="cmd-num">{ai(k + 1)}</div>'
            f'<div><div class="cmd-name">{c["name"]}</div><div class="cmd-role">{c["role"]}</div></div></div>'
            for k, c in enumerate(dev["commanders"])
        )
        return (
            f'<svg id="route-svg" viewBox="0 0 1080 1920">'
            f"<defs>"
            f'<filter id="glow"><feGaussianBlur stdDeviation="6" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>'
            f"</defs>"
            f'<path id="rpathGlow" d="M {pts_d}" fill="none" stroke="rgba(218,148,46,0.5)" stroke-width="20" stroke-linecap="round" filter="url(#glow)" opacity="0"/>'
            f'<path id="rpath" d="M {pts_d}" fill="none" stroke="#9e261c" stroke-width="10" stroke-dasharray="22 14" stroke-linecap="round" opacity="0"/>'
            f'<circle id="pin-mid" cx="{mx:.1f}" cy="{my:.1f}" r="14" fill="#d9a441" stroke="#fff" stroke-width="3" opacity="0"/>'
            f'<circle id="pin-end-ring" cx="{ktx:.1f}" cy="{kty:.1f}" r="18" fill="none" stroke="#b92a1e" stroke-width="4" opacity="0"/>'
            f'<circle id="dot-halo" cx="{sx0}" cy="{sy0}" r="34" fill="rgba(217,164,65,0.32)" opacity="0"/>'
            f'<circle id="dot" cx="{sx0}" cy="{sy0}" r="16" fill="#a8281c" stroke="#fff5dc" stroke-width="4" opacity="0"/>'
            f"</svg>"
            f'<div class="cmd-stack">{cmds}</div>'
        )
    if t == "martyr-row":
        cards = "".join(
            f'<div class="martyr-card" id="m{i}-{k + 1}"><div class="martyr-order">{c["order"]}</div>'
            f'<div class="martyr-name">{c["name"]}</div><div class="martyr-tag" id="mt{i}-{k + 1}">{c["tag"]}</div></div>'
            for k, c in enumerate(dev["cards"])
        )
        return f'<div class="martyr-row">{cards}</div>'
    if t == "swords":
        swords_html = "".join(
            f'<span id="sw{i}-{k}" style="display:inline-flex">{SWORD_SVG}</span>'
            for k in range(1, dev.get("count", 9) + 1)
        )
        return (
            f'<div class="swords-panel" id="sc{i}-panel">'
            f'<div class="swords-row">{swords_html}</div>'
            "</div>"
        )
    if t == "split":
        out = []
        for k, p in enumerate(dev["panels"]):
            side = "split-right" if p.get("side", "right") == "right" else "split-left"
            letter = "AB"[k]
            out.append(
                f'<div class="split-panel {side}" id="chip{i}{letter}">'
                f'<div class="split-head" style="color:{p["color"]}">{p["head"]}</div>'
                f'<div class="split-quote">{p["quote"]}</div>'
                "</div>"
            )
        return "".join(out)
    if t == "sources":
        lines = "<br/>".join(dev["lines"])
        return (
            f'<div class="sources-card" id="sc{i}-src" style="top:560px">'
            f'<div class="card-title" style="font-size:34px">{dev["title"]}</div>'
            f'<div class="card-desc" style="font-size:27px;line-height:1.65;color:#e6dac2">'
            f"{lines}"
            "</div>"
            "</div>"
        )
    raise ValueError(f"unknown device type: {t}")


def device_motion(i: int, dev: dict, H: list) -> None:
    t = dev["type"]
    s_i = starts[i]
    d_i = dur[i]
    if t == "map-route":
        cues = [
            find_chunk_time(i, c["cue"], c.get("at", 0.38 + 0.17 * k))
            for k, c in enumerate(dev["commanders"])
        ]
        H.append(
            'const rp=document.getElementById("rpath");const rpg=document.getElementById("rpathGlow");'
            'const rl=rp.getTotalLength();const dot=document.getElementById("dot");const halo=document.getElementById("dot-halo");'
            'const prog={p:0};'
            'rpg.style.strokeDasharray=rl; rpg.style.strokeDashoffset=rl;'
            f'tl.fromTo(["#rpath","#rpathGlow","#dot","#dot-halo"],{{opacity:0}},{{opacity:1,duration:0.45}},{s_i + 0.3:.2f});'
            f'tl.fromTo(prog,{{p:0}},{{p:1,duration:{d_i * 0.72:.2f},ease:"power1.inOut",onUpdate:function(){{'
            'const pt=rp.getPointAtLength(prog.p*rl);dot.setAttribute("cx",pt.x);dot.setAttribute("cy",pt.y);'
            'halo.setAttribute("cx",pt.x);halo.setAttribute("cy",pt.y);'
            'rpg.style.strokeDashoffset=(1-prog.p)*rl;'
            f'}}}},{s_i + 0.5:.2f});'
            f'tl.fromTo("#pin-mid",{{opacity:0,scale:0.4}},{{opacity:1,scale:1,duration:0.4,ease:"back.out(2)"}},{s_i + d_i * 0.48:.2f});'
            f'tl.fromTo("#pin-end-ring",{{opacity:0,scale:0.6}},{{opacity:0.9,scale:1.4,duration:0.7,repeat:2,yoyo:true}},{s_i + d_i * 0.72:.2f});'
            + "".join(
                f'tl.fromTo("#cmd{i}-{k + 1}",{{opacity:0,x:-32}},{{opacity:1,x:0,duration:0.48,ease:"power2.out"}},{cues[k]:.2f});'
                for k in range(len(dev["commanders"]))
            )
        )
    elif t == "martyr-row":
        fracs = dev.get("fracs", [0.08, 0.35, 0.60])
        cues = [
            find_chunk_time(i, dev["cues"][k], fracs[k])
            for k in range(len(dev["cards"]))
        ]
        parts = [
            f'tl.fromTo(["#m{i}-1","#m{i}-2","#m{i}-3"],{{opacity:0,y:-16}},{{opacity:1,y:0,stagger:0.12,duration:0.45,ease:"power2.out"}},{s_i + 0.15:.2f});'
        ]
        for k, cue_t in enumerate(cues):
            parts.append(
                f'tl.to("#m{i}-{k + 1}",{{borderColor:"#c94536",background:"rgba(40,12,10,0.9)",duration:0.25}},{cue_t + 0.4:.2f});'
                f'tl.fromTo("#mt{i}-{k + 1}",{{opacity:0,scale:0.8}},{{opacity:1,scale:1,duration:0.35,ease:"back.out(1.7)"}},{cue_t + 0.7:.2f});'
            )
        if dev.get("notice_cue"):
            t_n = find_chunk_time(i, dev["notice_cue"], dev.get("notice_at", 0.78))
            parts.append(
                f'tl.fromTo("#nt{i}",{{opacity:0,y:12}},{{opacity:1,y:0,duration:0.45}},{t_n:.2f});'
            )
        H.append("".join(parts))
    elif t == "swords":
        t_name = find_chunk_time(i, dev["cue_name"], dev.get("at_name", 0.15))
        t_count = find_chunk_time(i, dev["cue_count"], dev.get("at_count", 0.52))
        H.append(
            f'tl.fromTo("#sc{i}-panel",{{opacity:0,y:-18}},{{opacity:1,y:0,duration:0.55,ease:"power2.out"}},{t_name:.2f});'
        )
        for k in range(1, dev.get("count", 9) + 1):
            sw_t = t_count + (k - 1) * 0.24
            H.append(
                f'tl.fromTo("#sw{i}-{k} .sword-ico",{{opacity:0.22,scale:0.82}},'
                f'{{opacity:1,scale:1,color:"#f4c76b",duration:0.25,ease:"back.out(1.8)"}},{sw_t:.2f});'
            )
        H.append(f'tl.to("#sc{i}-panel",{{opacity:0,duration:0.4}},{s_i + d_i - 0.3:.2f});')
    elif t == "split":
        fracs = dev.get("fracs", [0.20, 0.42, 0.65])
        t_a = find_chunk_time(i, dev["cues"][0], fracs[0])
        t_b = find_chunk_time(i, dev["cues"][1], fracs[1])
        parts = [
            f'tl.fromTo("#chip{i}A",{{opacity:0,x:22}},{{opacity:1,x:0,duration:0.5,ease:"power2.out"}},{t_a:.2f});',
            f'tl.fromTo("#chip{i}B",{{opacity:0,x:-22}},{{opacity:1,x:0,duration:0.5,ease:"power2.out"}},{t_b:.2f});',
        ]
        if len(dev["cues"]) > 2:
            t_n = find_chunk_time(i, dev["cues"][2], fracs[2])
            parts.append(
                f'tl.fromTo("#nt{i}",{{opacity:0,y:16}},{{opacity:1,y:0,duration:0.5,ease:"power2.out"}},{t_n:.2f});'
            )
        parts.append(
            f'tl.to(["#chip{i}A","#chip{i}B"],{{opacity:0,duration:0.4}},{s_i + d_i - 0.3:.2f});'
        )
        H.append("".join(parts))
    elif t == "sources":
        t_src = s_i + d_i - 2.0
        H.append(
            f'tl.fromTo("#sc{i}-src",{{opacity:0,y:22}},{{opacity:1,y:0,duration:0.75,ease:"power2.out"}},{t_src:.2f});'
        )

# ---------------------------------------------------------------- page head
def _head() -> str:
    device_css = ""
    if DEVICES_USED:
        device_css = DEVICE_CSS["shared"]
        for name in ("map-route", "martyr-row", "swords", "split", "sources"):
            if name in DEVICES_USED:
                device_css += DEVICE_CSS[name]
    return (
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
"""
        + (
            ".scene.map-scene img.bg{left:0;top:0;width:1080px;height:1920px;transform-origin:50% 45%}\n"
            if "map-route" in DEVICES_USED
            else ""
        )
        + """
/* Cinematic lighting, vignette & gradient scrims */
.vig{position:absolute;inset:0;pointer-events:none;background:radial-gradient(ellipse at 50% 44%,rgba(0,0,0,0) 48%,rgba(8,5,3,.58) 100%)}
.topshade{position:absolute;inset:0;pointer-events:none;z-index:20;background:linear-gradient(180deg,rgba(7,5,3,.93),rgba(7,5,3,0) 29%,rgba(7,5,3,0) 61%,rgba(7,5,3,.86) 88%,rgba(7,5,3,.98))}

/* Subtle letterbox & film grain */
.letter-top,.letter-bot{position:absolute;left:0;right:0;height:32px;background:#050403;z-index:60;pointer-events:none}
.letter-top{top:0}.letter-bot{bottom:0}
#fx{position:absolute;inset:0;width:1080px;height:1920px;z-index:25;pointer-events:none}

/* Pharos distribution grid — fixed heading zone (owner order 2026-12-03) */
.heading{position:absolute;top:80px;right:76px;left:76px;display:flex;flex-direction:column;align-items:flex-start;gap:8px;text-align:right;pointer-events:none;z-index:40;opacity:0}
.heading .chapter{font-size:28px;display:flex;align-items:center;gap:14px;color:#f4d09b}
.heading .ccount{font-weight:700;color:#f1d39b;border-right:3px solid #daae70;padding-right:13px}
.heading h2{font-family:"KufiBlack";font-size:69px;line-height:1.35;color:#fff1d6;text-shadow:0 4px 18px rgba(0,0,0,.72)}
.heading .bar{width:90px;height:4px;background:#d9aa68;margin:1px 0 4px}
.heading small{font-size:32px;line-height:1.6;color:#f5d8a6}
.heading.open-h,.heading.final-h{top:125px}
.heading.open-h h2,.heading.final-h h2{font-size:95px;line-height:1.3}
.notice{position:absolute;left:80px;right:80px;bottom:450px;color:#f8e3ba;font-size:28px;text-align:center;background:rgba(10,7,4,.78);padding:6px 15px;border-radius:7px;z-index:40;opacity:0}
.footer{position:absolute;z-index:65;left:76px;right:76px;bottom:72px;display:flex;align-items:center;gap:16px;direction:ltr;color:#b8a989;font:700 28px Arial,sans-serif}
.footer .track{height:3px;background:rgba(211,193,163,.2);flex:1}
.footer .fill{height:100%;background:#e9b878;transform-origin:left;transform:scaleX(0)}
.footer .serial{letter-spacing:2px}

/* Subtitles — pharos caption pill, fixed bottom zone */
.sub{position:absolute;left:54px;right:54px;bottom:154px;display:flex;justify-content:center;align-items:center;z-index:55;opacity:0;pointer-events:none}
.sub-box{display:inline-block;max-width:960px;padding:18px 24px 21px;border-radius:12px;background:rgba(10,7,4,.88);border-bottom:3px solid #cda772;box-shadow:0 14px 36px rgba(0,0,0,.5);text-align:center;color:#fffaf0;font-size:50px;line-height:1.65;font-weight:700;direction:rtl;text-shadow:0 2px 5px rgba(0,0,0,.45)}
.sub-box .hl{color:#f7cc6f;font-family:"KufiBlack"}
"""
        + device_css
        + f"""
</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="1080" data-height="1920">
<div class="letter-top"></div>
<div class="letter-bot"></div>
"""
    )


H = []
H.append(_head())

# Scene HTML generation
for i, s, e in scenes:
    s0 = max(0.0, s - 0.45) if i > 1 else 0.0
    dur_clip = (e - s0 + 0.45) if i < N else (e - s0)
    kick, htitle, hsub = HEADINGS[i]
    hcls = "heading open-h" if i == 1 else ("heading final-h" if i == N else "heading")
    small_html = f"<small>{hsub}</small>" if hsub else ""
    heading_html = (
        f'<div class="{hcls}" id="hd{i}">'
        f'<div class="chapter"><span class="ccount">{ai(i)} / {ai_total(N)}</span><span>{kick}</span></div>'
        f"<h2>{htitle}</h2>"
        f'<div class="bar"></div>'
        f"{small_html}"
        f"</div>"
    )
    notice_html = f'<div class="notice" id="nt{i}">{NOTICES[i]}</div>' if i in NOTICES else ""

    dev = SCENES[i - 1].get("device")
    extra = device_html(i, dev) if dev else ""

    scene_cls = "scene clip map-scene" if dev and dev["type"] == "map-route" else "scene clip"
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
    f'<div class="footer"><span class="serial">{SERIAL}</span>'
    '<div class="track"><div class="fill" id="prog-fill"></div></div>'
    f"<span>{YEAR}</span></div>"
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

DEFAULT_CAM = {"sx": 1.0, "ex": 1.08, "fx": 0, "tx": 0, "fy": 10, "ty": -16}

for i, s, e in scenes:
    s0 = max(0.0, s - 0.45) if i > 1 else 0.0
    L = (e - s0 + 0.45) if i < N else (e - s0)
    cm = SCENES[i - 1].get("cam") or DEFAULT_CAM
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
    if i < N:
        H.append(f'tl.to("#hd{i}",{{opacity:0,y:-10,duration:0.35}},{e - 0.45:.2f});')

# Subtitles smooth fade & subtle rise
for k, (st, d, _c, _si) in enumerate(subs):
    fade_out_t = max(st + 0.15, st + d - 0.16)
    H.append(f'tl.fromTo("#sb{k}",{{opacity:0,y:16}},{{opacity:1,y:0,duration:0.22,ease:"power2.out"}},{st:.2f});')
    H.append(f'tl.to("#sb{k}",{{opacity:0,y:-6,duration:0.16,ease:"power1.in"}},{fade_out_t:.2f});')

# Device motion (named devices only; no floating furniture otherwise)
for i, s, e in scenes:
    dev = SCENES[i - 1].get("device")
    if dev:
        device_motion(i, dev, H)

# ---------------------------------------------------------------- FX layer
FX_WARM_DUST = """
const fxCanvas=document.getElementById("fx");
const ctx=fxCanvas.getContext("2d");
function rng(seed){let s=seed>>>0;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
const R=rng(7719);
const MOTES=Array.from({length:46},()=>({x:R()*1080,y:R()*1920,r:1.4+R()*3.2,vx:(R()-0.5)*18,vy:-12-R()*26,ph:R()*6.28,a:0.25+R()*0.45}));

function renderFX(t){
  ctx.clearRect(0,0,1080,1920);
  // Warm golden dust motes / battle embers for all other scenes
  const isBattle=(t>=@@BF@@ && t<@@BT@@);
  const isWarmSun=(t<@@WB@@ || t>=@@WF@@);
  if(isWarmSun){
    const grd=ctx.createRadialGradient(840,420,40,840,420,820);
    const pulse=0.11+0.04*Math.sin(t*1.1);
    grd.addColorStop(0,`rgba(255,216,130,${pulse.toFixed(3)})`);
    grd.addColorStop(1,"rgba(255,200,100,0)");
    ctx.fillStyle=grd;
    ctx.fillRect(0,0,1080,1920);
  }
  for(const m of MOTES){
    const px=((m.x+m.vx*t)%1080+1080)%1080;
    const py=((m.y+m.vy*t)%1920+1920)%1920;
    const tw=0.55+0.45*Math.sin(t*1.7+m.ph);
    const al=m.a*tw;
    ctx.fillStyle=isBattle
      ? `rgba(255,176,98,${(al*0.9).toFixed(3)})`
      : `rgba(255,228,168,${(al*0.75).toFixed(3)})`;
    ctx.beginPath();ctx.arc(px,py,m.r,0,6.283);ctx.fill();
  }
}
tl.eventCallback("onUpdate",function(){renderFX(tl.time());});
renderFX(0);
window.__timelines["main"]=tl;tl.seek(0);
</script>
</body></html>"""

FX_MUTAH_NIGHT = """
const fxCanvas=document.getElementById("fx");
const ctx=fxCanvas.getContext("2d");
function rng(seed){let s=seed>>>0;return function(){s=(s*1664525+1013904223)>>>0;return s/4294967296;};}
const R=rng(7719);
const MOTES=Array.from({length:46},()=>({x:R()*1080,y:R()*1920,r:1.4+R()*3.2,vx:(R()-0.5)*18,vy:-12-R()*26,ph:R()*6.28,a:0.25+R()*0.45}));
const STARS=Array.from({length:52},()=>({x:R()*1080,y:50+R()*620,r:1.1+R()*2.1,ph:R()*6.28,sp:1.6+R()*2.8}));
const EMBERS=Array.from({length:38},()=>({x:360+R()*360,y:1220+R()*340,r:1.8+R()*3.6,vx:(R()-0.5)*36,vy:-45-R()*85,ph:R()*6.28,life:2.2+R()*2.4}));

function renderFX(t){
  ctx.clearRect(0,0,1080,1920);
  // Skip particles on the map scene so cartography stays razor clean
  if(t>=@@MAP_S@@ && t<@@MAP_E@@) return;

  // Night campfire embers & twinkling stars
  if(t>=@@NIGHT_S@@ && t<@@NIGHT_E@@){
    const lt=t-@@NIGHT_S@@;
    const fade=Math.min(1,lt/0.6)*Math.min(1,(@@NIGHT_E@@-t)/0.5);
    for(const st of STARS){
      const al=(0.25+0.65*(0.5+0.5*Math.sin(lt*st.sp+st.ph)))*fade;
      ctx.fillStyle=`rgba(235,244,255,${al.toFixed(3)})`;
      ctx.beginPath();ctx.arc(st.x,st.y,st.r,0,6.283);ctx.fill();
    }
    for(const em of EMBERS){
      const age=((lt+em.ph)%em.life)/em.life;
      const ex=em.x+em.vx*age*em.life+Math.sin(age*9+em.ph)*16;
      const ey=em.y+em.vy*age*em.life;
      const al=Math.sin(age*Math.PI)*0.85*fade;
      ctx.fillStyle=`rgba(255,${Math.round(145+85*(1-age))},60,${al.toFixed(3)})`;
      ctx.beginPath();ctx.arc(ex,ey,em.r*(1-age*0.5),0,6.283);ctx.fill();
    }
    return;
  }

  // Warm golden dust motes / battle embers for all other scenes
  const isBattle=(t>=@@BF@@ && t<@@BT@@);
  const isWarmSun=(t<@@WB@@ || t>=@@WF@@);
  if(isWarmSun){
    const grd=ctx.createRadialGradient(840,420,40,840,420,820);
    const pulse=0.11+0.04*Math.sin(t*1.1);
    grd.addColorStop(0,`rgba(255,216,130,${pulse.toFixed(3)})`);
    grd.addColorStop(1,"rgba(255,200,100,0)");
    ctx.fillStyle=grd;
    ctx.fillRect(0,0,1080,1920);
  }
  for(const m of MOTES){
    const px=((m.x+m.vx*t)%1080+1080)%1080;
    const py=((m.y+m.vy*t)%1920+1920)%1920;
    const tw=0.55+0.45*Math.sin(t*1.7+m.ph);
    const al=m.a*tw;
    ctx.fillStyle=isBattle
      ? `rgba(255,176,98,${(al*0.9).toFixed(3)})`
      : `rgba(255,228,168,${(al*0.75).toFixed(3)})`;
    ctx.beginPath();ctx.arc(px,py,m.r,0,6.283);ctx.fill();
  }
}
tl.eventCallback("onUpdate",function(){renderFX(tl.time());});
renderFX(0);
window.__timelines["main"]=tl;tl.seek(0);
</script>
</body></html>"""


def _fx_block() -> str:
    fx = TABLE.get("fx") or {"profile": "warm-dust", "battle_from": 2, "battle_to": N,
                             "warm_before": 2, "warm_from": N}

    def st(idx):
        return f"{starts.get(int(idx), TOTAL):.2f}"

    if fx["profile"] == "mutah-night":
        block = FX_MUTAH_NIGHT
        block = block.replace("@@MAP_S@@", st(fx["map_scene"]))
        block = block.replace("@@MAP_E@@", st(int(fx["map_scene"]) + 1))
        block = block.replace("@@NIGHT_S@@", st(fx["night_scene"]))
        block = block.replace("@@NIGHT_E@@", st(int(fx["night_scene"]) + 1))
    else:
        block = FX_WARM_DUST
    block = block.replace("@@BF@@", st(fx["battle_from"]))
    block = block.replace("@@BT@@", st(fx["battle_to"]))
    block = block.replace("@@WB@@", st(fx["warm_before"]))
    block = block.replace("@@WF@@", st(fx["warm_from"]))
    return block


H.append(_fx_block())

out_html = f"{ROOT}/index.html"
with open(out_html, "w") as f:
    f.write("\n".join(H))

json.dump(
    {"starts": starts, "durations": dur, "total": TOTAL, "estimated": est},
    open(f"{ROOT}/src/timing.json", "w"),
    indent=1,
)
print("Built index.html | total:", TOTAL, "| est:", est)
