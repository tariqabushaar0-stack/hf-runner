# -*- coding: utf-8 -*-
"""Compose demo-style beat frames: product base image + callout card -> images2/bNN.png"""
import os
from PIL import Image, ImageDraw, ImageFont, ImageFilter, ImageEnhance
W,H=1080,1920
FB="fonts/Amiri-Bold.ttf"; FS="fonts/Amiri-Bold.ttf"
RAQM=ImageFont.Layout.RAQM
GOLD=(236,200,122,255); CREAM=(250,246,238,255); MUT=(215,200,170,255)
def font(p,s): return ImageFont.truetype(p,s,layout_engine=RAQM)
def rtl(t): return dict(direction="rtl",language="ar")
def tw(d,t,f): return d.textlength(t,font=f,**rtl(t))
def base(path,darken=1.0,tint=None,crop=None):
    im=Image.open(path).convert("RGB")
    if crop:  # crop: fractional box (l,t,r,b) of source, then fill 1080x1920
        w,h=im.size; box=(int(w*crop[0]),int(h*crop[1]),int(w*crop[2]),int(h*crop[3])); im=im.crop(box)
    w,h=im.size; s=max(W/w,H/h); im=im.resize((int(w*s)+1,int(h*s)+1),Image.LANCZOS)
    l=(im.size[0]-W)//2; t=(im.size[1]-H)//2; im=im.crop((l,t,l+W,t+H))
    if darken!=1.0: im=ImageEnhance.Brightness(im).enhance(darken)
    if tint:
        ov=Image.new("RGB",(W,H),tint[0]); im=Image.blend(im,ov,tint[1])
    return im.convert("RGBA")
def shadow(layer,blur=8,alpha=0.9):
    a=layer.split()[3].filter(ImageFilter.GaussianBlur(blur)).point(lambda v:int(v*alpha))
    s=Image.new("RGBA",layer.size,(0,0,0,0)); s.putalpha(a); return Image.alpha_composite(s,layer)
def card(im,title,sub=None,chip=None,y=230):
    layer=Image.new("RGBA",(W,H),(0,0,0,0)); d=ImageDraw.Draw(layer)
    ft=font(FB,84); fs=font(FS,54)
    twt=tw(d,title,ft); tws=tw(d,sub,fs) if sub else 0
    chipw=0
    if chip:
        fc=font(FB,64); chipw=tw(d,chip,fc)+56
    pad=44; gap=26
    inner=max(twt,tws)+chipw+(gap if chip else 0)
    x0=W/2-inner/2-pad; x1=W/2+inner/2+pad
    hcard=120+(86 if sub else 0)
    y1=y+hcard
    d.rounded_rectangle([x0,y,x1,y1],radius=34,fill=(8,9,14,185),outline=(236,200,122,110),width=2)
    x=x1-pad
    ty=y+6 if sub else y+hcard//2-56
    if chip:
        fc=font(FB,64); cwd=tw(d,chip,fc)
        d.rounded_rectangle([x-24-cwd-28,y+hcard/2-40-(40 if sub else 0)+10,x-24,y+hcard/2+40-(40 if sub else 0)+10],radius=20,fill=(236,200,122,235))
        d.text((x-24-14-cwd,y+hcard/2-30-(40 if sub else 0)+10),chip,font=fc,fill=(20,18,12,255),**rtl(chip))
        x=x-24-cwd-28-gap
    d.text((x-twt,ty),title,font=ft,fill=CREAM,**rtl(title))
    if sub:
        d.text((W/2-tws/2,y+hcard-82),sub,font=fs,fill=MUT,**rtl(sub))
    return Image.alpha_composite(im,shadow(layer))
def graphic(title,rows=None,sub=None):
    im=Image.new("RGBA",(W,H),(0,0,0,0)); d=ImageDraw.Draw(im)
    for yy in range(H):
        u=yy/H; c=(int(10+10*u),int(11+9*u),int(18+14*u)); d.line([(0,yy),(W,yy)],fill=c+(255,))
    # subtle radial glow
    g=Image.new("L",(W,H),0); gd=ImageDraw.Draw(g); gd.ellipse([W/2-500,H/2-620,W/2+500,H/2+380],fill=46); g=g.filter(ImageFilter.GaussianBlur(180))
    glow=Image.new("RGBA",(W,H),(120,96,48,255)); im=Image.composite(glow,im,g)
    layer=Image.new("RGBA",(W,H),(0,0,0,0)); d=ImageDraw.Draw(layer)
    ft=font(FB,120); fs=font(FS,58)
    y=H/2-470
    twt=tw(d,title,ft); d.text((W/2-twt/2,y),title,font=ft,fill=CREAM,**rtl(title)); y+=150
    d.line([(W/2-150,y),(W/2+150,y)],fill=GOLD,width=4); y+=70
    if rows:
        fr=font(FB,72)
        for i,r in enumerate(rows):
            twr=tw(d,r,fr)
            bw=200+ i*140
            d.rounded_rectangle([W/2-bw/2,y-14,W/2+bw/2,y+86],radius=24,fill=(236,200,122,40+i*30),outline=(236,200,122,90),width=2)
            d.text((W/2-twr/2,y),r,font=fr,fill=GOLD if i==len(rows)-1 else CREAM,**rtl(r)); y+=140
    if sub:
        tws=tw(d,sub,fs); d.text((W/2-tws/2,y+10),sub,font=fs,fill=MUT,**rtl(sub))
    return Image.alpha_composite(im,shadow(layer))
B="base"
plan={
 1:(f"{B}/psu-01-hero.png",{}),
 2:(f"{B}/psu-02-rear.png",{"title":"من كهرباء البيت","sub":"إلى جهود منخفضة ثابتة"}),
 3:(f"{B}/psu-05-internals.png",{"title":"12V ، 5V ، 3.3V","sub":"توزيع منتظم لكل قطعة"}),
 4:(f"{B}/psu-07-flatlay.png",{"title":"احسب الواط أولًا","sub":"معالج وكرت شاشة وهامش أمان","chip":"١"}),
 5:(f"{B}/psu-04-installed.png",{"title":"قطعك ٤٠٠ واط؟","sub":"خذ ٦٥٠ إلى ٧٥٠ واط"}),
 6:("graphic",{"title":"حاسبات الواط","sub":"أدخل قطعك وخذ الرقم المناسب"}),
 7:(f"{B}/psu-05-internals.png",{"title":"شهادة 80 بلس","chip":"٢","crop":(0.15,0.1,0.95,0.9)}),
 8:("graphic",{"title":"80 بلس","rows":["برونز","ذهبي","بلاتينيوم"],"sub":"كفاءة أعلى، حرارة وضجيج أقل"}),
 9:(f"{B}/psu-03-modular.png",{"title":"موديولر","sub":"ركّب الكابلات التي تحتاجها فقط","chip":"٣"}),
 10:(f"{B}/psu-02-rear.png",{"title":"الحمايات","sub":"جهد، تيار، قصر","chip":"٤","crop":(0.1,0.15,1.0,0.95)}),
 11:("graphic",{"title":"حمايات أساسية","rows":["OVP","OCP","SCP"],"sub":"خط الدفاع الأول عن قطعك"}),
 12:(f"{B}/psu-06-connector.png",{"title":"كرت من الجيل الحديث؟","sub":"ابحث عن معيار ATX 3"}),
 13:(f"{B}/psu-06-connector.png",{"title":"منفذ 12VHPWR أصلي","sub":"توصيلة آمنة ومستقرة","crop":(0.2,0.2,1.0,1.0)}),
 14:(f"{B}/psu-04-installed.png",{"title":"ضمان طويل","sub":"علامة ثقة الصانع بجودته","crop":(0.0,0.25,0.85,1.0)}),
 15:(f"{B}/psu-01-hero.png",{"title":"لا تقتصد هنا","sub":"الجودة حماية، وليست رفاهية","darken":0.72,"tint":((60,14,14),0.28)}),
 16:(f"{B}/psu-08-fan.png",{"title":"اختر بحكمة","sub":"وارتاح لسنوات"}),
}
os.makedirs("images2",exist_ok=True)
for i in range(1,17):
    src,cfg=plan[i]
    if src=="graphic":
        im=graphic(cfg["title"],cfg.get("rows"),cfg.get("sub"))
    else:
        kw={k:v for k,v in cfg.items() if k in ("darken","tint","crop")}
        im=base(src,**kw)
        if cfg.get("title"): im=card(im,cfg["title"],cfg.get("sub"),cfg.get("chip"))
    im.convert("RGB").save("images2/b%02d.png"%i,quality=95)
    print("b%02d"%i, src)
