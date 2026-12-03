#!/usr/bin/env python3
"""Stills composition: Liney-grammar stat cards + dotted timeline beat.
Snapshot only — no render. Scenes: A 100,000 card (0-4), B 3,000 card (4-8),
C dotted timeline (8-12)."""
import pathlib

INK = "#3a2415"

HELMET = f"""
<svg viewBox="0 0 420 360" width="470" height="403" xmlns="http://www.w3.org/2000/svg">
  <path d="M322,232 Q392,252 388,318 Q330,300 306,258 Z" fill="#b3863f" stroke="{INK}" stroke-width="9" stroke-linejoin="round"/>
  <path d="M64,236 L64,212 Q64,84 210,84 Q356,84 356,212 L356,236 Q210,206 64,236 Z" fill="#c79a5b" stroke="{INK}" stroke-width="10" stroke-linejoin="round"/>
  <path d="M64,206 Q210,178 356,206 L356,234 Q210,206 64,234 Z" fill="#b3863f"/>
  <path d="M96,238 Q84,308 128,336 Q168,306 156,244 Q124,228 96,238 Z" fill="#c79a5b" stroke="{INK}" stroke-width="9" stroke-linejoin="round"/>
  <path d="M78,128 Q90,50 210,36 Q330,50 344,120 Q300,82 214,78 Q130,82 78,128 Z" fill="#a8261a" stroke="{INK}" stroke-width="9" stroke-linejoin="round"/>
</svg>"""

BANNER = f"""
<svg viewBox="0 0 380 360" width="430" height="408" xmlns="http://www.w3.org/2000/svg">
  <path d="M75,52 Q170,30 268,58 Q316,72 348,54 Q330,96 350,138 Q300,118 250,128 Q160,142 75,128 Z" fill="#201d1a" stroke="{INK}" stroke-width="9" stroke-linejoin="round"/>
  <rect x="60" y="36" width="15" height="300" rx="6" fill="#6b4a2a" stroke="{INK}" stroke-width="6"/>
  <circle cx="67" cy="24" r="15" fill="#c8a24a" stroke="{INK}" stroke-width="6"/>
</svg>"""

CALENDAR = f"""
<svg viewBox="0 0 200 190" width="118" height="112" xmlns="http://www.w3.org/2000/svg">
  <rect x="14" y="34" width="172" height="142" rx="16" fill="#fdfbf4" stroke="{INK}" stroke-width="8"/>
  <path d="M14,50 Q14,34 30,34 L170,34 Q186,34 186,50 L186,78 L14,78 Z" fill="#c23b2a"/>
  <rect x="52" y="14" width="14" height="36" rx="7" fill="#8a8a8a" stroke="{INK}" stroke-width="5"/>
  <rect x="134" y="14" width="14" height="36" rx="7" fill="#8a8a8a" stroke="{INK}" stroke-width="5"/>
  <circle cx="52" cy="108" r="9" fill="#7a9a4d"/><circle cx="100" cy="108" r="9" fill="#7a9a4d"/><circle cx="148" cy="108" r="9" fill="#7a9a4d"/>
  <circle cx="52" cy="146" r="9" fill="#7a9a4d"/><circle cx="100" cy="146" r="9" fill="#c23b2a"/><circle cx="148" cy="146" r="9" fill="#7a9a4d"/>
</svg>"""

FOOT = f"""
<svg viewBox="0 0 64 104" width="46" height="75" xmlns="http://www.w3.org/2000/svg">
  <circle cx="15" cy="15" r="6.5" fill="#8a6844" stroke="{INK}" stroke-width="4"/>
  <circle cx="32" cy="9" r="7.5" fill="#8a6844" stroke="{INK}" stroke-width="4"/>
  <circle cx="49" cy="15" r="6.5" fill="#8a6844" stroke="{INK}" stroke-width="4"/>
  <path d="M32,28 Q52,28 52,52 Q52,76 44,90 Q32,102 20,90 Q12,76 12,52 Q12,28 32,28 Z" fill="#8a6844" stroke="{INK}" stroke-width="5" stroke-linejoin="round"/>
</svg>"""

LEAF = """
<svg viewBox="0 0 200 160" width="330" height="264" xmlns="http://www.w3.org/2000/svg">
  <path d="M14,146 Q30,50 150,14 Q176,90 96,138 Q46,162 14,146 Z" fill="none" stroke="#b7c69c" stroke-width="4"/>
  <path d="M26,140 Q80,84 148,22" fill="none" stroke="#b7c69c" stroke-width="3"/>
</svg>"""

CSS = """
@font-face{font-family:"Anton";src:url("assets/fonts/anton-latin-400-normal.woff2");font-weight:400}
@font-face{font-family:"Nunito";src:url("assets/fonts/nunito-latin-700-normal.woff2");font-weight:700}
@font-face{font-family:"Nunito";src:url("assets/fonts/nunito-latin-900-normal.woff2");font-weight:900}
*{margin:0;padding:0;box-sizing:border-box}
html,body{width:1920px;height:1080px;overflow:hidden;background:#000}
#root{position:relative;width:1920px;height:1080px;overflow:hidden;background:#000;font-family:"Nunito",sans-serif}
.scene{position:absolute;left:0;top:0;width:1920px;height:1080px;overflow:hidden}
.card{background:radial-gradient(120% 90% at 50% 30%,#f7efdb 0%,#efe3c2 55%,#e3d1a0 100%)}
.bignum{position:absolute;left:150px;top:330px;font-family:"Anton";font-size:330px;color:#7a1f14;letter-spacing:2px;line-height:1}
.cardword{position:absolute;left:158px;top:730px;font-weight:900;font-size:58px;letter-spacing:7px;color:#5a4020}
.cardicon{position:absolute;right:170px;top:300px;will-change:transform}
.tl-bg{background:linear-gradient(180deg,#f2f4e4 0%,#e9eed6 60%,#e2e8cc 100%)}
.tl-title{position:absolute;left:0;top:78px;width:1920px;text-align:center;font-family:"Anton";font-size:98px;letter-spacing:3px;color:#37401f}
.leaf{position:absolute;opacity:.55}
.node{position:absolute;width:36px;height:36px;border-radius:50%;background:#84b04d;border:5px solid #4c6b2a;will-change:transform}
.node.active{width:48px;height:48px;background:#a8261a;border-color:#6d130b}
.ring{position:absolute;width:84px;height:84px;border-radius:50%;border:5px solid rgba(168,38,26,.55)}
.fp{position:absolute;will-change:transform}
.cal{position:absolute;will-change:transform}
.counter{position:absolute;font-family:"Anton";font-size:92px;color:#37401f;text-align:center;will-change:transform}
.counter small{display:block;font-family:"Nunito";font-weight:900;font-size:27px;letter-spacing:6px;color:#6b7a45;margin-top:2px}
"""

# timeline node x positions
NX = [180, 570, 960, 1350, 1740]
nodes = "".join(
    f'<div class="node{" active" if i == 3 else ""}" id="nd{i}" style="left:{x - (24 if i == 3 else 18)}px;top:{560 - (24 if i == 3 else 18)}px"></div>'
    for i, x in enumerate(NX))
feet = "".join(
    f'<div class="fp" id="fp{i}" style="left:{NX[i] - 23}px;top:436px;transform:rotate({"-13" if i % 2 else "13"}deg)">{FOOT}</div>'
    for i in range(1, 5))
dots_svg = ('<svg width="1560" height="12" viewBox="0 0 1560 12" xmlns="http://www.w3.org/2000/svg">'
            '<line x1="4" y1="6" x2="1556" y2="6" stroke="#8f8f60" stroke-width="7" '
            'stroke-linecap="round" stroke-dasharray="0.1 17"/></svg>')

HTML = f"""<!doctype html>
<html lang="en" data-resolution="landscape">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=1920, height=1080" />
<script src="assets/gsap.min.js"></script>
<style>{CSS}</style>
</head>
<body>
<div id="root" data-composition-id="mutah-cards" data-width="1920" data-height="1080" data-duration="12" data-fps="30">

  <div class="scene card clip" data-start="0" data-duration="4" data-track-index="1">
    <div class="bignum" id="numA">0</div>
    <div class="cardword" id="wordA">ROMANS &amp; ALLIES</div>
    <div class="cardicon" id="iconA">{HELMET}</div>
  </div>

  <div class="scene card clip" data-start="4" data-duration="4" data-track-index="1">
    <div class="bignum" id="numB">0</div>
    <div class="cardword" id="wordB">MEN OF MEDINA</div>
    <div class="cardicon" id="iconB" style="top:270px">{BANNER}</div>
  </div>

  <div class="scene tl-bg clip" data-start="8" data-duration="4" data-track-index="1">
    <div class="leaf" style="left:-40px;top:-30px">{LEAF}</div>
    <div class="leaf" style="right:-40px;bottom:-40px;transform:rotate(180deg)">{LEAF}</div>
    <div class="tl-title">DAY AFTER DAY</div>
    <div id="linewrap" style="position:absolute;left:180px;top:554px;width:1560px;height:12px;overflow:hidden">{dots_svg}</div>
    <div class="cal" id="cal" style="left:121px;top:392px">{CALENDAR}</div>
    {feet}
    {nodes}
    <div class="ring" id="ring" style="left:1308px;top:518px"></div>
    <div class="counter" id="counter" style="left:1270px;top:648px;width:160px">14<small>DAYS</small></div>
  </div>

</div>
<script>
window.__timelines = window.__timelines || {{}};
const tl = gsap.timeline({{ paused: true }});
function count(id, end, at, dur) {{
  const el = document.getElementById(id); const o = {{ v: 0 }};
  tl.to(o, {{ v: end, duration: dur, ease: "power2.out",
    onUpdate: () => el.textContent = Math.round(o.v).toLocaleString("en-US") }}, at);
}}
count("numA", 100000, 0.25, 1.9);
count("numB", 3000, 4.25, 1.5);
tl.from("#iconA", {{ scale: 0.4, opacity: 0, duration: 0.55, ease: "back.out(1.8)" }}, 0.9);
tl.from("#wordA", {{ y: 34, opacity: 0, duration: 0.5, ease: "power2.out" }}, 1.25);
tl.from("#iconB", {{ scale: 0.4, opacity: 0, duration: 0.55, ease: "back.out(1.8)" }}, 4.9);
tl.from("#wordB", {{ y: 34, opacity: 0, duration: 0.5, ease: "power2.out" }}, 5.25);
tl.fromTo("#linewrap", {{ width: 0 }}, {{ width: 1560, duration: 2.8, ease: "none" }}, 8.5);
tl.from("#cal", {{ scale: 0.3, opacity: 0, duration: 0.45, ease: "back.out(2)" }}, 8.6);
[0,1,2,3,4].forEach(i => tl.from("#nd" + i, {{ scale: 0, duration: 0.35, ease: "back.out(2.2)" }}, 8.5 + i * 0.7));
[1,2,3,4].forEach(i => tl.from("#fp" + i, {{ scale: 0, opacity: 0, duration: 0.35, ease: "back.out(2)" }}, 8.62 + i * 0.7));
tl.from("#ring", {{ scale: 0.4, opacity: 0, duration: 0.5, ease: "power1.out" }}, 10.6);
tl.from("#counter", {{ scale: 0.4, opacity: 0, duration: 0.45, ease: "back.out(1.9)" }}, 10.7);
tl.to("#ring", {{ scale: 1.35, opacity: 0, duration: 0.9, ease: "power1.out", repeat: 1 }}, 11.0);
window.__timelines["mutah-cards"] = tl;
</script>
</body>
</html>"""

out = pathlib.Path(__file__).with_name("index.html")
out.write_text(HTML, encoding="utf-8")
print("built", out, len(HTML), "bytes")
