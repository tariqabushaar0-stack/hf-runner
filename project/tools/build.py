#!/usr/bin/env python3
import json,pathlib,re,html
R=pathlib.Path(__file__).resolve().parents[1];data=json.loads((R/'src/timing.json').read_text());total=data['duration'];scenes=data['scenes'];esc=html.escape
css=(R/'src/style.css').read_text();js=(R/'src/motion.js').read_text()
parts=[f'<!doctype html><html lang="ar" dir="rtl" data-resolution="portrait"><head><meta charset="utf-8"><meta name="viewport" content="width=1080,height=1920"><title>منارة الإسكندرية</title><script src="assets/gsap.min.js"></script><style>{css}</style></head><body><div id="root" data-composition-id="main" data-start="0" data-duration="{total:.6f}" data-width="1080" data-height="1920">']
for i,s in enumerate(scenes):
 st=s['start'];d=s['end']-st+(.28 if i+1<len(scenes) else 0);kind=s['kind'];art=(R/'assets/img'/f's{i+1:02d}.svg').read_text()
 # Inline graphics have unique definition IDs; transforms never depend on a different scene's defs.
 ids=re.findall(r'\bid="([^"]+)"',art)
 for k in ids:
  art=art.replace(f'id="{k}"',f'id="s{i}-{k}"').replace(f'url(#{k})',f'url(#s{i}-{k})')
 cls='open' if i==0 else 'final' if i==len(scenes)-1 else ''
 parts.append(f'<div id="shot{i}" class="clip scene {cls}" data-kind="{kind}" data-start="{st:.6f}" data-duration="{d:.6f}" data-track-index="{1+i%2}" style="z-index:{i+1}">{art}<div class="topshade"></div><header class="heading"><div class="chapter"><span>{i+1:02d} / {len(scenes):02d}</span><span>عجائب العالم القديم</span></div><h2>{esc(s["title"])}</h2><div class="bar"></div><small>{esc(s["label"])}</small></header>')
 if kind in ('night','beacon','final'):parts.append('<div class="notice">تصوير فني افتراضي للمنارة</div>')
 if kind=='mirror':parts.append('<div class="notice">رواية تاريخية غير محسومة</div>')
 parts.append('</div>')
 for j,c in enumerate(s['captions']):
  # Longer phrases receive a smaller caption font, never a different vertical position.
  size=48 if len(c['text'])<88 else 44
  parts.append(f'<div id="caption{i}-{j}" class="clip caption" data-start="{c["start"]:.6f}" data-duration="{c["end"]-c["start"]:.6f}" data-track-index="20"><span style="font-size:{size}px">{esc(c["text"])}</span></div>')
parts.append(f'<div id="footer" class="clip footer" data-start="0" data-duration="{total:.6f}" data-track-index="21"><div class="serial">PHAROS</div><div class="track"><div class="fill"></div></div><div class="serial">01</div></div><audio id="audio" src="assets/audio/mix.mp3" data-start="0" data-duration="{total:.6f}" data-track-index="30" data-volume="1"></audio></div><script>{js}</script></body></html>')
(R/'index.html').write_text('\n'.join(parts))
print(f'Built {len(scenes)} scenes, {sum(len(s["captions"]) for s in scenes)} captions, {total:.2f}s')
