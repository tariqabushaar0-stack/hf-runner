#!/usr/bin/env python3
"""Original layered SVG illustrations. All animations are created by the composition, not raster video."""
import random, math, html, json, pathlib
R=pathlib.Path(__file__).resolve().parents[1]
def group(s,cls='',transform=''):
 return f'<g class="{cls}" transform="{transform or "translate(0 0)"}">{s}</g>'
def rect(x,y,w,h,c,extra=''):return f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="{c}" {extra}/>'
def path(d,c,extra=''):return f'<path d="{d}" fill="{c}" {extra}/>'
def circ(x,y,r,c,extra=''):return f'<circle cx="{x}" cy="{y}" r="{r}" fill="{c}" {extra}/>'
def txt(x,y,t,size=34,c='#f4dfab',extra=''):return f'<text x="{x}" y="{y}" fill="{c}" font-size="{size}" text-anchor="middle" {extra}>{html.escape(t)}</text>'
def line(x1,y1,x2,y2,c='#ddc797',w=3,extra=''):return f'<path d="M{x1} {y1}L{x2} {y2}" fill="none" stroke="{c}" stroke-width="{w}" {extra}/>'
def poly(p,c,extra=''):return f'<polygon points="{p}" fill="{c}" {extra}/>'
def masonry(x,y,w,h,seed=1):
 r=random.Random(seed); out=''
 for row in range(int(h/41)):
  yy=y+row*41
  out+=line(x,yy,x+w,yy,'#80674d',1.4,'opacity=".32"')
  for col in range(int(w/72)+1):
   xx=x+col*72+(36 if row%2 else 0)
   if x+4<xx<x+w-4:out+=line(xx,yy,xx,yy+41,'#80674d',1.2,'opacity=".28"')
 return out
def tower(x,y,scale=1,ruined=False,scaffold=False):
 # Local origin top of tower; bottom 1000. Historic silhouette is explicitly a hypothesis.
 base=path('M-220 990V410H220V990Z','url(#stone)')+poly('220,410 295,460 295,990 220,990','#9e7952')+masonry(-220,410,440,580,2)
 base+=rect(-245,390,490,32,'#e2c49a')+poly('245,390 315,433 315,455 245,422','#b28c61')
 for j in range(4):
  for i in [-138,138]:base+=path(f'M{i-13} {480+j*104}v-42q13 -23 26 0v42Z','#504739')
 base+=path('M-46 990V900Q0 842 46 900V990Z','#4a4036')
 mid=poly('-155,190 155,190 220,410 -220,410','#d9b88b')+poly('155,190 208,222 295,410 220,410','#a08058')+masonry(-155,205,310,185,3)+rect(-175,177,350,24,'#ead0a6')+rect(-223,386,446,26,'#e2c498')
 upper=rect(-102,39,204,144,'#d6bd94')+path('M-102 183V39Q0 -1 102 39V183Z','#d7bc94')+rect(-115,25,230,24,'#f4d5a0')
 for i in [-72,-24,24,72]:upper+=rect(i-11,53,22,108,'#72573e')+rect(i-6,53,8,106,'#a68b65')
 upper+=path('M-126 26L0 -33 126 26Z','#ead4ac')
 if ruined:
  mid=poly('-155,235 -106,197 -54,261 6,221 62,272 112,218 155,270 220,410 -220,410','#b29472')+path('M-60 270l18 34 -25 40 35 40','none','stroke="#513e33" stroke-width="8"')
  upper=''
 result=group(base,'tower-base')+group(mid,'tower-mid')+group(upper,'tower-upper')
 if scaffold:
  for i in range(-250,275,95):result+=line(i,370,i,1010,'#6d4c37',10)
  for j in range(410,1010,125):
   result+=line(-270,j,280,j,'#6d4c37',9)+line(-250,j,-155,j+110,'#8e6949',5)+line(20,j,115,j+110,'#8e6949',5)
  result+=group(line(320,260,320,575,'#ac8257',13)+line(260,260,440,260,'#ac8257',13)+line(420,260,420,440,'#ac8257',4)+rect(380,440,80,45,'#c09c70'),'hoist')
 return group(result,'tower',f'translate({x} {y}) scale({scale})')
def sailboat(x,y,scale=1,flip=1):
 b=path('M-142 5 Q-110 69 86 60 L147 3 L120 18 L-122 18Z','#7c492e','stroke="#c5a36a" stroke-width="3"')+line(-2,3,-2,-164,'#ae8b62',5)+path('M-6 -154 Q-84 -113 -105 -19 L-6 -34Z','#e7d8b2')+path('M4 -153 Q86 -100 107 -16 L4 -28Z','#c5a46d')+line(-2,-151,123,8,'#c6ad82',2)+line(-2,-150,-116,10,'#c6ad82',2)
 return group(group(b,'boat'),'',f'translate({x} {y}) scale({scale*flip} {scale})')
def person(x,y,scale=1,robe='#c7a276',diver=False):
 if diver:
  p=path('M-62 -16Q0 -48 68 -11L77 24 3 35 -68 10Z','#30484b','stroke="#0c2029" stroke-width="4"')+circ(79,-1,28,'#e7ebdc','stroke="#142e38" stroke-width="5"')+rect(73,-19,25,26,'#34525c','rx="8"')+rect(-47,-35,77,23,'#b29d66','rx="8"')+path('M-54 9L-113 24 -158 7 -166 35 -120 46 -48 29Z','#34474c')+path('M-60 1L-114 -7 -157 -37 -170 -8 -122 19Z','#45636a')+path('M28 24L65 58 112 35','none','stroke="#425b5e" stroke-width="17" stroke-linecap="round"')
 else:
  p=path('M-34 -100Q0 -118 34 -100L56 12 -54 12Z',robe,'stroke="#55473b" stroke-width="4"')+path('M-32 -92L-73 -32 -58 -22 -17 -65M32 -92L70 -37 56 -25 17 -66',robe,'stroke="#55473b" stroke-width="5" stroke-linecap="round"')+path('M-30 12L-30 43M29 12L29 43','none','stroke="#5b4838" stroke-width="12" stroke-linecap="round"')+circ(0,-130,29,'#fffaf0','stroke="#5a5046" stroke-width="3"')+circ(-9,-132,2.4,'#333')+circ(9,-132,2.4,'#333')+path('M-5 -119h10','none','stroke="#333" stroke-width="2"')+path('M-32 -146Q0 -168 32 -146L25 -136H-25Z','#bea27a')+rect(-33,-48,66,10,'#8f6747')
 return group(group(p,'swimmer' if diver else 'person'),'',f'translate({x} {y}) scale({scale})')
def horizon(kind,seed=1):
 r=random.Random(seed); night=kind in ('night','beacon','mirror','final'); under=kind=='dive'
 if under:
  o=rect(0,0,1080,1920,'url(#deep)')+path('M0 0L420 0 1000 1540 460 1540Z','#a6e0d2','opacity=".07"')+path('M580 0H790L1040 1400 820 1430Z','#dbf7d9','opacity=".06"')
  o+=group(''.join(circ(r.randrange(1080),r.randrange(200,1700),r.randrange(1,5),'#b4dbc6','opacity=".45"') for _ in range(85)),'bubbles')
  return o
 o=rect(0,0,1080,1920,'url(#night)' if night else 'url(#sky)')
 if night:
  o+=group(''.join(circ(r.randrange(1080),r.randrange(180,740),r.choice([1.4,2.1,3.3]),'#fae6bf','opacity=".72"') for _ in range(75)),'stars')+circ(795,420,64,'#f1d19b','opacity=".83"')
 else:
  o+=circ(825,500,100,'#ffe0a7','opacity=".72"')+group(''.join(path(f'M{x} {y}q100 -55 240 0t310 0q-145 35 -310 0t-240 0Z','#f8d6a0','opacity=".12"') for x,y in [(-150,410),(350,560),(680,340)]),'clouds')
 o+=path('M0 1030Q160 960 320 1020T650 1005T1080 990V1270H0Z','#637777' if not night else '#253d4d')
 o+=rect(0,1040,1080,880,'url(#seaNight)' if night else 'url(#sea)')
 for layer in range(3):
  w=''
  for n in range(14):
   y=1080+layer*140+n*41; x=r.randrange(-140,960); l=r.randrange(90,290)
   w+=path(f'M{x} {y}q{l*.5:.1f} -12 {l} 0','none',f'stroke="#a5c1b7" stroke-width="{2+layer}" opacity="{.15+layer*.06}" stroke-linecap="round"')
  o+=group(w,'waves')
 return o
def land():
 return path('M-100 1500Q55 1240 285 1200L800 1190 1080 1290V1920H0Z','#a98963')+path('M0 1500Q180 1310 440 1320L870 1290 1080 1400V1920H0Z','#745f4d')+path('M0 1600L380 1510 1080 1460V1920H0Z','#4e534c')
def ancient_city():
 a=''
 for i in range(10):
  x=35+i*105;y=1150-(i%3)*55;w=85;h=92+(i%4)*24
  a+=rect(x,y-h,w,h,'#b99a72')+poly(f'{x-8},{y-h} {x+w/2},{y-h-31} {x+w+8},{y-h}','#d1b087')+rect(x+31,y-55,18,55,'#665340')
 return a
def fort():
 a=rect(155,850,770,480,'#c5a677')+poly('925,850 1000,925 1000,1330 925,1330','#9f805b')+masonry(155,850,770,480)
 for x in [150,790]:a+=rect(x,690,148,640,'#d9bc91')+masonry(x,690,148,640)+''.join(rect(x+k*39,650,24,45,'#dcc095') for k in range(4))
 for x in range(310,775,65):a+=rect(x,810,32,45,'#d9bc91')
 a+=path('M465 1330V1195Q540 1080 615 1195V1330Z','#564538')
 return group(a,'fort')
def mapart():
 data=json.loads((R/'src/map_paths.json').read_text());o=rect(0,0,1080,1920,'#102831')
 o+=rect(55,380,970,1020,'#23515e','rx="25" stroke="#b99a6d" stroke-width="3"')
 o+='<g clip-path="url(#mapclip)">'
 for d in data['paths']:o+=path(d,'#c7b48d','stroke="#80775d" stroke-width="1.3"')
 o+='</g>'
 x,y=data['alex'];o+=group(circ(x,y,30,'none','stroke="#ffe0a1" stroke-width="4"')+circ(x,y,12,'#df8753','stroke="#fff4d6" stroke-width="3"'),'mapmarker')
 o+=line(x,y,x-115,y-102,'#e8d6ae',3)+txt(x-150,y-120,'الإسكندرية',43,'#f8e2aa')
 o+=txt(545,570,'البحر المتوسط',35,'#d8e9df')+txt(610,1220,'مصر',50,'#4c493a')+txt(540,1455,'ساحل حديث للتوضيح الجغرافي، وليس خريطة سياسية قديمة',25)
 return o
def defs():
 return '''<defs>
 <linearGradient id="sky" x2="0" y2="1"><stop stop-color="#254c62"/><stop offset=".56" stop-color="#91a9a2"/><stop offset="1" stop-color="#f2c38e"/></linearGradient>
 <linearGradient id="night" x2="0" y2="1"><stop stop-color="#071721"/><stop offset=".56" stop-color="#1c4355"/><stop offset="1" stop-color="#735c50"/></linearGradient>
 <linearGradient id="sea" x2="0" y2="1"><stop stop-color="#6a9c9b"/><stop offset="1" stop-color="#153e49"/></linearGradient>
 <linearGradient id="seaNight" x2="0" y2="1"><stop stop-color="#315c6c"/><stop offset="1" stop-color="#071e2c"/></linearGradient>
 <linearGradient id="stone" x2="1" y2=".1"><stop stop-color="#e5caa0"/><stop offset=".62" stop-color="#b5946b"/><stop offset="1" stop-color="#9d7e5b"/></linearGradient>
 <radialGradient id="glow"><stop stop-color="#fff1b2" stop-opacity=".9"/><stop offset=".35" stop-color="#ffce76" stop-opacity=".4"/><stop offset="1" stop-color="#ffb95f" stop-opacity="0"/></radialGradient>
 <linearGradient id="beam" x2="1" y2="0"><stop stop-color="#ffe7a6" stop-opacity=".6"/><stop offset="1" stop-color="#ffe7a6" stop-opacity="0"/></linearGradient>
 <linearGradient id="deep" x2="0" y2="1"><stop stop-color="#406f74"/><stop offset=".4" stop-color="#1a4657"/><stop offset="1" stop-color="#091e2c"/></linearGradient>
 <radialGradient id="vignette"><stop offset=".5" stop-color="#07141b" stop-opacity="0"/><stop offset="1" stop-color="#07141b" stop-opacity=".55"/></radialGradient>
 <clipPath id="mapclip"><rect x="55" y="380" width="970" height="1020" rx="25"/></clipPath>
 </defs>'''
def scene(kind,idx):
 if kind=='map':o=mapart()
 else:
  o=horizon(kind,idx)
  if kind in ('night','beacon','final'):
   o+=path('M590 1280Q720 1180 1080 1150V1510L700 1460Z','#88765d')
   o+=tower(780,365,.83)+group(circ(780,408,238,'url(#glow)')+poly('780,410 0,160 0,780','url(#beam)','opacity=".38"')+circ(780,407,28,'#ffdf85'),'light')
   o+=sailboat(285,1300,1.3)+sailboat(100,1130,.40)
   if kind=='beacon':o+=group(path('M135 1230Q240 1120 430 1090','none','stroke="#f3cc8b" stroke-width="5" stroke-dasharray="13 13"')+circ(430,1090,9,'#f3cc8b'),'route')
  elif kind=='build':
   o+=land()+tower(540,280,.85,scaffold=True)+person(275,1410,1.05)+person(820,1460,.95,'#9b7758')+rect(330,1375,120,90,'#c8a77b')+rect(450,1405,95,60,'#bda17b')
  elif kind=='diagram':
   o=rect(0,0,1080,1920,'#172e38')+''.join(line(70,y,1010,y,'#3d6267',1,'opacity=".5"') for y in range(350,1490,60))
   o+=tower(485,430,.90)+group(line(590,500,860,500,'#e5bc80',3)+txt(865,468,'دائري',38)+line(635,710,900,710,'#e5bc80',3)+txt(850,677,'متعدد الأضلاع',34)+line(680,1090,935,1090,'#e5bc80',3)+txt(850,1055,'مربع',42),'diagramlabels')
   o+=txt(540,1480,'إعادة بناء افتراضية · ليست قياسات نهائية',28)
  elif kind=='mirror':
   o+=tower(530,305,.87)
   o+=group(circ(540,875,245,'#142a34','stroke="#bb9b68" stroke-width="6"')+circ(540,875,190,'#ccb27a','stroke="#e9d39e" stroke-width="8"')+circ(540,875,171,'#799a9c')+path('M405 825Q500 690 665 790L615 835Q500 770 405 900Z','#d5ece0','opacity=".45"')+txt(540,935,'؟',138,'#fff5d6'),'mirror')
  elif kind=='centuries':
   o+=land()+ancient_city()+tower(570,315,.82)+person(220,1390,1.35,'#8d8061')+group(rect(110,1160,220,145,'#d3bc91','rx="12"')+''.join(line(140,y,300,y,'#796243',5) for y in range(1190,1280,23)),'manuscript')
  elif kind=='quake':
   o+=land()+group(tower(580,330,.85,ruined=True)+path('M580 720l-80 120 55 70 -35 135 65 95','none','stroke="#503e34" stroke-width="9"'),'shaking')
   r=random.Random(1303);o+=group(''.join(poly(f'{r.randint(360,750)},{r.randint(460,980)} {r.randint(400,790)},{r.randint(990,1100)} {r.randint(360,780)},{r.randint(1120,1260)}','#a58c6a','opacity=".6"') for _ in range(5)),'debris')
  elif kind=='fort':
   o+=land()+fort()+sailboat(145,1370,.65)
  elif kind=='dive':
   o+=path('M0 1450Q200 1380 470 1500T1080 1410V1920H0Z','#656d5c')
   for x,y,w,h in [(160,1280,280,130),(460,1360,365,165),(800,1280,180,110),(60,1480,310,130)]:
    o+=group(poly(f'{x},{y} {x+w},{y-35} {x+w+25},{y+h} {x+20},{y+h+25}','#a49d7d','stroke="#625f50" stroke-width="4"')+line(x+12,y+18,x+w-10,y-8,'#c3bb98',6),'stone')
   o+=group(path('M555 1300L555 1010Q605 945 655 1010V1300Z','#aaa58c')+circ(605,962,61,'#aca68d')+path('M570 946L590 914 627 919 645 949','none','stroke="#777361" stroke-width="7"'),'statue')
   o+=person(295,880,1.32,diver=True)+person(795,720,.84,diver=True)
  else:o+=land()+ancient_city()
 return f'<svg class="art" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 1920" width="1080" height="1920">{defs()}{group(o,"world")}{rect(0,0,1080,1920,"url(#vignette)")}</svg>'
if __name__=='__main__':
 scenes=json.loads((R/'src/scenes.json').read_text())
 for i,s in enumerate(scenes): (R/'assets/img'/f's{i+1:02d}.svg').write_text(scene(s['kind'],i))
 print('Generated',len(scenes),'original SVG illustrations')
