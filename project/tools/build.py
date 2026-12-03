#!/usr/bin/env python3
"""Rebuild the deterministic HyperFrames composition from the supplied narration and artwork."""
import json, html, re, subprocess, pathlib
R=pathlib.Path(__file__).resolve().parent.parent
TOTAL=180.06
original=json.loads((R/'src/captions_original.json').read_text())
# Refine original phrase estimates against actual acoustic gaps, conservatively.
log=subprocess.run(['ffmpeg','-hide_banner','-i',str(R/'assets/audio/vo.mp3'),'-af','silencedetect=n=-34dB:d=0.20','-f','null','-'],capture_output=True,text=True,check=True).stderr
pauses=[]; left=None
for line in log.splitlines():
 m=re.search(r'silence_start: ([\d.]+)',line)
 if m:left=float(m[1])
 m=re.search(r'silence_end: ([\d.]+)',line)
 if m and left is not None: pauses.append((left,float(m[1])));left=None
caps=[]
for i,c in enumerate(original):
 if i==10:continue
 c=dict(c)
 if i==11:c['start']=original[10]['start'];c['text']='وقال: '+c['text']
 if i==31:continue
 if i==30:c['end']=original[31]['end'];c['text']+=' '+original[31]['text']
 caps.append(c)
for i,c in enumerate(caps):
 if i and abs(c['start']-caps[i-1]['end'])<.06:
  t=c['start']; nearby=[((a+b)/2,a,b) for a,b in pauses if abs((a+b)/2-t)<.65]
  if nearby:
   m,a,b=min(nearby,key=lambda x:abs(x[0]-t)-.12*(x[2]-x[1]))
   if m-caps[i-1]['start']>1.15 and c['end']-m>1.15: caps[i-1]['end']=c['start']=round(m,3)
(R/'src/captions.json').write_text(json.dumps(caps,ensure_ascii=False,indent=2))
# Start, image, chapter, framing (wide/detail/side), graphic and title (no extra historical assertions).
plan=[
(0,1,1,'wide','title','معركة مؤتة'),(5.6,1,1,'detail','',''),(11.1,5,1,'wide','label','مواجهة مع البيزنطيين'),
(16.35,2,2,'wide','label','قبل المعركة'),(22.8,2,2,'detail','',''),(30.0,2,2,'side','label','الحارث بن عمير'),
(36.7,3,3,'map','map','من المدينة إلى مؤتة'),(42.0,6,3,'wide','commander','زيد بن حارثة'),(46.8,6,3,'detail','commander','جعفر بن أبي طالب'),(50.0,6,3,'side','commander','عبد الله بن رواحة'),
(54.2,4,4,'wide','label','معان'),(59.7,4,4,'detail','',''),(64.8,4,4,'side','label','قرار مواصلة المسير'),(70.2,1,4,'wide','',''),
(73.15,5,5,'wide','label','مشارف'),(78.6,5,5,'detail','',''),(82.4,1,5,'side','label','وادي مؤتة'),(88.0,5,5,'wide','number','العدد الدقيق غير معروف'),
(93.85,6,6,'wide','commander','زيد بن حارثة'),(96.85,6,6,'detail','commander','جعفر بن أبي طالب'),(99.6,7,6,'wide','commander','عبد الله بن رواحة'),(103.1,7,6,'detail','label','صحيح البخاري · ٤٢٦٢'),
(108.0,7,7,'wide','',''),(113.8,7,7,'detail','label','عشرات الجراح'),(118.3,7,7,'side','label','رواية عبد الله بن عمر'),
(123.0,8,8,'wide','label','خالد بن الوليد'),(129.0,8,8,'detail','label','ثابت بن أقرم'),(133.55,8,8,'side','swords','تسعة سيوف'),(139.4,3,8,'map','return','العودة إلى المدينة'),
(144.3,9,9,'wide','compare','اختلاف الروايات'),(150.0,9,9,'detail','compare','اختلاف الروايات'),(154.5,9,9,'side','count','١٢ شهيدًا بحسب المصادر الإسلامية'),(160.0,9,9,'wide','label','العدد محل خلاف'),
(164.25,10,10,'wide','',''),(170.6,8,10,'wide','label','سيف من سيوف الله'),(174.0,10,10,'detail','end','مؤتة · الأردن')]
chapters=['مقدمة','خلفية الأحداث','المسير إلى الشام','عند معان','المواجهة','القادة الثلاثة','بعد القتال','خالد بن الوليد','الروايات التاريخية','أثر مؤتة']
shots=[]
for j,(st,im,ch,fr,kind,title) in enumerate(plan):
 end=plan[j+1][0] if j+1<len(plan) else TOTAL
 shots.append(dict(start=st,end=end,image=im,chapter=ch,framing=fr,kind=kind,title=title))
(R/'src/shots.json').write_text(json.dumps(shots,ensure_ascii=False,indent=2))
route=json.loads((R/'src/route.json').read_text())
path='M '+' L '.join(f'{x} {y}' for x,y in route['route'])
E=html.escape
css=(R/'src/style.css').read_text(); js=(R/'src/motion.js').read_text()
def graphic(i,s):
 k=s['kind']; t=E(s['title']);
 if k=='title':return '<div class="intro graphic"><div class="kicker">من صفحات التاريخ</div><div class="hero">معركة مؤتة</div><div class="rule"></div><div class="date">٨ هـ &nbsp; | &nbsp; ٦٢٩ م</div></div>'
 if k in ('map','return'):
  rev='1' if k=='return' else '0'
  return f'<div class="map graphic"><h2>{t}</h2><div class="mapframe"><img src="assets/img/s3.jpg"/><svg viewBox="0 0 1080 1920"><path class="routebase" d="{path}"/><path class="routeactive" d="{path}"/><circle class="routepoint" data-reverse="{rev}" r="17" cx="853" cy="1639"/></svg></div><small>مسار توضيحي تقريبي — لا يمثل طريقًا تاريخيًا موثقًا</small></div>'
 if k=='commander':return f'<div class="graphic info commander"><span class="eyebrow">القادة الثلاثة</span><div class="flag"><svg viewBox="0 0 100 80"><path d="M20 75V5" fill="none" stroke="#d6b27a" stroke-width="3"/><path class="flagcloth" d="M22 7Q56 1 90 12L84 48Q53 38 22 46Z" fill="#1b2021" stroke="#b99a66" stroke-width="1.5"/></svg></div><h2>{t}</h2></div>'
 if k=='swords':return f'<div class="graphic info"><span class="eyebrow">رواية خالد · البخاري ٤٢٦٥</span><div class="swordrow">'+''.join('<svg viewBox="0 0 44 100"><path d="M20 6L26 17L23 55L18 51L20 33Z M18 63L23 57L25 76L20 81Z" fill="#e2c28f"/><path d="M9 75H33M21 75V94" stroke="#e2c28f" stroke-width="4"/></svg>' for _ in range(9))+'</div><h2>'+t+'</h2></div>'
 if k=='compare':return '<div class="graphic comparison"><span class="eyebrow">اختلاف الروايات</span><div class="comparebox"><div><b>رواية البخاري</b><small>فتح الله على خالد</small></div><div><b>رواية بيزنطية</b><small>هزيمة المسلمين</small></div></div></div>'
 if k=='count':return '<div class="graphic info"><span class="eyebrow">بحسب المصادر الإسلامية</span><div class="big">١٢</div><h2>شهيدًا</h2><div class="mini">٤ من المهاجرين &nbsp; · &nbsp; ٨ من الأنصار</div></div>'
 if k=='number':return '<div class="graphic info"><span class="eyebrow">الجيش البيزنطي</span><div class="big">؟</div><h2>العدد الدقيق غير معروف</h2></div>'
 if k=='end':return '<div class="graphic closing"><div class="kicker">ذاكرة المكان</div><h2>مؤتة</h2><div class="rule"></div><div class="date">الأردن</div></div>'
 if k=='label':return f'<div class="graphic placard"><span></span>{t}</div>'
 return ''
parts=[f'<!doctype html><html lang="ar" dir="rtl" data-resolution="portrait"><head><meta charset="utf-8"><meta name="viewport" content="width=1080,height=1920"><script src="assets/gsap.min.js"></script><style>{css}</style></head><body><div id="root" data-composition-id="main" data-start="0" data-duration="{TOTAL}" data-width="1080" data-height="1920">']
for i,s in enumerate(shots):
 st=s['start']; end=s['end']; fade=.34 if i<len(shots)-1 else 0
 parts.append(f'<div class="scene clip {s["framing"]}" id="shot{i}" style="z-index:{i+1}" data-start="{st:.3f}" data-duration="{end-st+fade:.3f}" data-track-index="{1+i%2}" data-frame="{s["framing"]}" data-image="{s["image"]}">')
 parts.append(f'<div class="camera"><img class="bg" src="assets/img/s{s["image"]}.jpg" alt=""/></div><div class="grade"></div><div class="vignette"></div><div class="haze"></div><div class="dust"></div>')
 if s['kind'] in ('map','return'):parts.append('<div class="mapback"></div>')
 parts.append(graphic(i,s));parts.append(f'<div class="chapter"><span class="chapter-num">{s["chapter"]:02d}</span><span>{chapters[s["chapter"]-1]}</span></div></div>')
for i,c in enumerate(caps):
 parts.append(f'<div id="cap{i}" class="sub clip" data-start="{c["start"]:.3f}" data-duration="{c["end"]-c["start"]:.3f}" data-track-index="20"><span>{E(c["text"])}</span></div>')
parts.append(f'<div class="progress clip" data-start="0" data-duration="{TOTAL}" data-track-index="21"><div id="progressfill"></div></div>')
parts.append(f'<audio id="mix" src="assets/audio/mix.mp3" data-start="0" data-duration="{TOTAL}" data-track-index="30" data-volume="1"></audio></div><script>{js}</script></body></html>')
(R/'index.html').write_text('\n'.join(parts))
print(f'{len(shots)} shots, {len(caps)} captions, {TOTAL}s')
