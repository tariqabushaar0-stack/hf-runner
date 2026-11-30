from PIL import Image, ImageDraw, ImageFont, ImageFilter
import math, subprocess
W,H=1080,1920
lon0,lon1,lat0,lat1=33.0,41.0,23.3,34.4
sy=(H-200)/(lat1-lat0); sx=(W-120)/(lon1-lon0)
def P(lon,lat): return (60+(lon-lon0)*sx, 100+(lat1-lat)*sy)
im=Image.new('RGB',(W,H),(236,218,176)); d=ImageDraw.Draw(im)
# parchment noise
import random; random.seed(3)
for _ in range(9000):
    x,y=random.randrange(W),random.randrange(H); c=random.randint(-10,6)
    d.point((x,y),(236+c,218+c,176+c))
sea=(120,170,190); seaedge=(70,110,130)
def poly(pts,fill=sea): 
    q=[P(*p) for p in pts]; d.polygon(q,fill=fill); d.line(q+[q[0]],fill=seaedge,width=4)
# Mediterranean
poly([(32.5,31.1),(34.2,31.3),(34.5,31.6),(34.75,32.0),(35.0,32.8),(35.2,33.3),(35.5,33.9),(35.85,34.5),(32.5,34.5)])
# Red Sea + gulfs of Suez and Aqaba
poly([(32.55,30.0),(32.9,29.4),(33.3,28.5),(33.8,27.6),(34.0,26.8),(32.5,25.5),(32.5,22.5),(39.2,22.5),(38.8,23.3),(38.0,24.1),(37.2,25.0),(36.5,26.0),(35.5,27.2),(34.95,28.3),(34.95,29.4),(35.0,29.53),(34.9,29.5),(34.65,29.0),(34.5,28.5),(34.25,27.75),(33.9,28.3),(33.4,28.9),(32.9,29.6),(32.6,29.95)])
# Dead Sea, Galilee, Jordan river
poly([(35.47,31.77),(35.55,31.7),(35.52,31.35),(35.47,31.0),(35.38,31.05),(35.42,31.45),(35.43,31.7)])
poly([(35.55,32.9),(35.65,32.85),(35.62,32.7),(35.52,32.72)])
d.line([P(35.6,32.7),P(35.55,32.3),P(35.52,31.9),P(35.5,31.77)],fill=(70,130,170),width=6)
# route
def curve(pts,n=60):
    out=[]
    for i in range(len(pts)-1):
        for t in range(n):
            u=t/n; out.append((pts[i][0]*(1-u)+pts[i+1][0]*u,pts[i][1]*(1-u)+pts[i+1][1]*u))
    out.append(pts[-1]); return out
med=(39.61,24.47); maan=(35.74,30.20); mutah=(35.70,31.09); busra=(36.48,32.52)
r=[P(*p) for p in curve([med,(37.6,27.6),maan,mutah])]
import json; json.dump({'route':[(round(x),round(y)) for x,y in r[::6]],'maan':P(*maan),'mutah':P(*mutah),'medina':P(*med)},open('/downloads/mutah-hf/src/route.json','w'))
# arrowhead
f=ImageFont.truetype('/usr/share/fonts/truetype/noto/NotoKufiArabic-Bold.ttf',46) if False else None
import glob
cands=glob.glob('/usr/share/fonts/**/NotoKufiArabic*',recursive=True)+glob.glob('/usr/share/fonts/**/NotoSansArabic*',recursive=True)
print(cands[:4])
fp=[c for c in cands if 'Bold' in c or 'wght' in c or 'Variable' in c] or cands
f=ImageFont.truetype(fp[1] if len(fp)>1 else fp[0],50); fs=ImageFont.truetype(fp[0],34)
def city(p,label,col=(60,30,20),dx=0,dy=-70,big=False):
    x,y=P(*p); rr=18 if big else 13
    d.ellipse([x-rr,y-rr,x+rr,y+rr],fill=col,outline=(255,255,255),width=4)
    ft=f if big else fs
    tw=d.textlength(label,font=ft,direction='rtl',language='ar')
    d.text((x-tw/2+dx,y+dy),label,font=ft,fill=(50,25,15),direction='rtl',language='ar',stroke_width=6,stroke_fill=(236,218,176))
    d.text((x-tw/2+dx,y+dy),label,font=ft,fill=(50,25,15),direction='rtl',language='ar')
city(med,'المدينة المنورة',dy=26)
city(maan,'معان',dx=-70,dy=-12)
city(mutah,'مؤتة',col=(150,40,30),big=True,dx=-90,dy=-24)
city(busra,'بصرى',dx=80,dy=-18)
tw=d.textlength('البحر الأحمر',font=fs,direction='rtl',language='ar')
d.text((P(37.6,24.4)[0]-300,P(37.6,24.4)[1]+330),'البحر الأحمر',font=fs,fill=(40,80,100),direction='rtl',language='ar')
d.text((P(33.1,32.7)[0],P(33.1,32.7)[1]),'البحر المتوسط',font=fs,fill=(40,80,100),direction='rtl',language='ar')
d.text((P(35.9,31.45)[0]+10,P(35.9,31.45)[1]-10),'البحر الميت',font=fs,fill=(40,80,100),direction='rtl',language='ar')
tt=''
d.text((70,H-120),tt,font=fs,fill=(100,60,40),direction='rtl',language='ar')
# border
d.rectangle([30,30,W-30,H-30],outline=(110,70,40),width=8); d.rectangle([48,48,W-48,H-48],outline=(110,70,40),width=2)
im=im.filter(ImageFilter.GaussianBlur(0.6)); im.convert('RGB').save('/downloads/mutah-hf/assets/img/s3.jpg',quality=92)
