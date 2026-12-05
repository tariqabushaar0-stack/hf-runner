import os, sys
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageChops
import config as C
C.FONT_TITLE="fonts/Amiri-Bold.ttf"; C.SIZE_TITLE=100
C.FONT_SUB="fonts/Amiri-Bold.ttf"; C.SIZE_SUB=60
C.FONT_LINE="fonts/Amiri-Regular.ttf"; C.SIZE_LINE=46
C.FONT_DATE="fonts/Amiri-Regular.ttf"; C.SIZE_DATE=44
C.GOLD=(236,200,122,255); CREAM=(250,244,232,255)
C.SUB_BACK_ALPHA=150; C.SUB_LINE_GAP=14
import build as B
import build2 as X
W,H=C.W,C.H
def grade(im):
    im=im.convert("RGB")
    im=ImageEnhance.Color(im).enhance(0.88); im=ImageEnhance.Contrast(im).enhance(1.07); im=ImageEnhance.Brightness(im).enhance(0.97)
    r,g,b=im.split(); r=r.point(lambda v:min(255,int(v*1.03+2))); b=b.point(lambda v:int(v*0.96))
    im=Image.merge("RGB",(r,g,b))
    # vignette
    v=Image.new("L",(W,H),0); d=ImageDraw.Draw(v); d.ellipse([-W*0.35,-H*0.2,W*1.35,H*1.2],fill=255); v=v.filter(ImageFilter.GaussianBlur(220))
    dark=Image.new("RGB",(W,H),(6,6,10)); im=Image.composite(im,Image.blend(im,dark,0.55),v)
    return im
def grade_big(im):
    W2,H2=im.size
    im=ImageEnhance.Color(im).enhance(0.88); im=ImageEnhance.Contrast(im).enhance(1.07); im=ImageEnhance.Brightness(im).enhance(0.97)
    r,g,b=im.split(); r=r.point(lambda v:min(255,int(v*1.03+2))); b=b.point(lambda v:int(v*0.96))
    im=Image.merge("RGB",(r,g,b))
    v=Image.new("L",(W,H),0); d=ImageDraw.Draw(v); d.ellipse([-W*0.35,-H*0.2,W*1.35,H*1.2],fill=255); v=v.filter(ImageFilter.GaussianBlur(220)).resize((W2,H2),Image.BILINEAR)
    dark=Image.new("RGB",(W2,H2),(6,6,10)); return Image.composite(im,Image.blend(im,dark,0.55),v)
def shadow(layer,blur,alpha):
    a=layer.split()[3].filter(ImageFilter.GaussianBlur(blur)).point(lambda v:int(v*alpha))
    s=Image.new("RGBA",layer.size,(0,0,0,0)); s.putalpha(a); return Image.alpha_composite(s,layer)
def header_png(sc):
    f_t=B.font(C.FONT_TITLE,C.SIZE_TITLE); f_l=B.font(C.FONT_LINE,C.SIZE_LINE); f_d=B.font(C.FONT_DATE,C.SIZE_DATE)
    base=Image.new("RGBA",(W,H),(0,0,0,0)); g=ImageDraw.Draw(base)
    for y in range(C.TOP_GRADIENT_H):
        g.line([(0,y),(W,y)],fill=(0,0,0,int(205*(1-y/C.TOP_GRADIENT_H)**1.2)))
    t=Image.new("RGBA",(W,H),(0,0,0,0)); g=ImageDraw.Draw(t)
    MUT=(240,206,130,255)
    g.text((W/2-B.tw(g,sc["date"],f_d)/2,C.DATE_Y),sc["date"],font=f_d,fill=MUT,direction="rtl",language="ar")
    y=B.draw_lines(g,B.wrap(g,sc["title"],f_t,W-200),f_t,W/2,C.TITLE_Y,CREAM,0)
    cy=y+46
    g.line([(W/2-120,cy),(W/2-14,cy)],fill=(236,200,122,200),width=2); g.line([(W/2+14,cy),(W/2+120,cy)],fill=(236,200,122,200),width=2)
    g.polygon([(W/2,cy-7),(W/2+7,cy),(W/2,cy+7),(W/2-7,cy)],fill=(236,200,122,255))
    g.text((W/2-B.tw(g,sc["source"],f_l)/2,cy+30),sc["source"],font=f_l,fill=(250,244,232,235),direction="rtl",language="ar")
    return Image.alpha_composite(base,shadow(t,7,0.95))
def sub_state(lines,gold_idx,first_idx):
    f=B.font(C.FONT_SUB,C.SIZE_SUB); s=Image.new("RGBA",(W,H),(0,0,0,0)); g=ImageDraw.Draw(s)
    asc,desc=f.getmetrics(); lh=asc+desc
    th=len(lines)*lh+(len(lines)-1)*C.SUB_LINE_GAP; y=C.SUB_BOTTOM_EDGE-th
    ml=max(sum(B.tw(g,w,f) for w in l.split())+B.tw(g," ",f)*(len(l.split())-1) for l in lines)
    box=[W/2-ml/2-44,y-30,W/2+ml/2+44,C.SUB_BOTTOM_EDGE+26]
    g.rounded_rectangle(box,radius=36,fill=(8,8,12,C.SUB_BACK_ALPHA),outline=(236,200,122,70),width=1)
    t=Image.new("RGBA",(W,H),(0,0,0,0)); tg=ImageDraw.Draw(t); k=first_idx
    for l in lines:
        words=l.split(); sp=B.tw(tg," ",f); ws=[B.tw(tg,w,f) for w in words]; x=W/2+(sum(ws)+sp*(len(words)-1))/2
        for w,wd in zip(words,ws):
            x-=wd; tg.text((x,y),w,font=f,fill=C.GOLD if k==gold_idx else CREAM,direction="rtl",language="ar"); x-=sp; k+=1
        y+=lh+C.SUB_LINE_GAP
    s=Image.alpha_composite(s,shadow(t,4,0.6)); y0=int(box[1])-4
    return s.crop((0,y0,W,int(box[3])+4)),y0
B.header_png=header_png; X.sub_state=sub_state
def bottom():
    b=Image.new("RGBA",(W,H),(0,0,0,0)); g=ImageDraw.Draw(b)
    for y in range(1250,H): g.line([(0,y),(W,y)],fill=(0,0,0,int(170*((y-1250)/(H-1250))**1.3)))
    return b
B.bottom_png=bottom
def still(i,tsel,name,img=None):
    b=X.T["beats"][i-1]; base=grade(Image.open(img or X.IMG.format(b["img"])).resize((W,H),Image.LANCZOS)).convert("RGBA")
    out=base
    if b["first"] or img: out=Image.alpha_composite(out,header_png(X.SCENES[b["scene"]-1]))
    out=Image.alpha_composite(out,bottom())
    ov=X.beat_overlays(b); mid=[o for o in ov if o[2]<=tsel<o[3]] or ov[:1]
    im,y,_,_=mid[0]; L=Image.new("RGBA",(W,H),(0,0,0,0)); L.paste(im,(0,int(y))); out=Image.alpha_composite(out,L)
    out.convert("RGB").save(name); print(name)
if __name__=="__main__":
    os.makedirs("out",exist_ok=True)
    still(1,1.6,"out/p1.png"); still(5,1.6,"out/p2.png"); still(9,1.6,"out/p3.png")
    sc=X.SCENES[10]; b=X.T["beats"][21]
    still(21,1.6,"out/p4.png")
