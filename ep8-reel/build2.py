"""قصص المعارك v2: beats (38 images), word-by-word gold highlight, hard cuts, smooth camera, continuous master audio.
  python build2.py --still N      # preview PNG for beat N (out/still-NN.png)
  python build2.py --stills       # all beats
  python build2.py --audio        # out/master.wav (continuous narration)
  python build2.py --beat N       # video-only segment seg/bNN.mp4
  python build2.py --concat       # stream-copy join + mux master audio -> out/film.mp4
"""
import os, sys, json, subprocess
from PIL import Image, ImageDraw
import config as C
import build as B
from beats import BEATS, IMG
from scenes import SCENES
os.chdir(os.path.dirname(os.path.abspath(__file__)))
W,H,FPS=C.W,C.H,C.FPS
T=json.load(open("timeline.json"))
FF=B.FF
def sub_state(lines, gold_idx, first_idx):
    f=B.font(C.FONT_SUB,C.SIZE_SUB); s=Image.new("RGBA",(W,H),(0,0,0,0)); g=ImageDraw.Draw(s)
    asc,desc=f.getmetrics(); lh=asc+desc
    th=len(lines)*lh+(len(lines)-1)*C.SUB_LINE_GAP; y=C.SUB_BOTTOM_EDGE-th; y0=y-40-C.SUB_BACK_PAD_TOP-4
    ml=max(sum(B.tw(g,w,f) for w in l.split())+B.tw(g," ",f)*(len(l.split())-1) for l in lines)
    g.rounded_rectangle([W/2-ml/2-C.SUB_BACK_PAD_X,y-40-C.SUB_BACK_PAD_TOP,W/2+ml/2+C.SUB_BACK_PAD_X,C.SUB_BOTTOM_EDGE+C.SUB_BACK_PAD_BOTTOM],radius=C.SUB_BACK_RADIUS,fill=(0,0,0,C.SUB_BACK_ALPHA))
    g.line([(W/2-C.ACCENT_LINE_HALF,y-40),(W/2+C.ACCENT_LINE_HALF,y-40)],fill=C.GOLD,width=4)
    k=first_idx
    for l in lines:
        words=l.split(); sp=B.tw(g," ",f); ws=[B.tw(g,w,f) for w in words]
        x=W/2+(sum(ws)+sp*(len(words)-1))/2
        for w,wd in zip(words,ws):
            x-=wd; g.text((x,y),w,font=f,fill=C.GOLD if k==gold_idx else C.WHITE,direction="rtl",language="ar"); x-=sp; k+=1
        y+=lh+C.SUB_LINE_GAP
    box=(0,y0,W,C.SUB_BOTTOM_EDGE+C.SUB_BACK_PAD_BOTTOM+6); return s.crop(box), y0
def scene_words(s):
    return [w for w in T["words"] if w["scene"]==s]
def chunk_plan(s):
    """returns list of (lines, [global word idx range], words) for scene s"""
    sc=SCENES[s-1]; d=ImageDraw.Draw(Image.new("RGBA",(10,10))); f=B.font(C.FONT_SUB,C.SIZE_SUB)
    ch=B.chunks(d,f,B.strip(sc["narr"])); ws=scene_words(s); out=[]; k=0
    for c in ch:
        n=len(c.split()); out.append((B.wrap(d,c,f,W-2*C.SUB_MARGIN),ws[k:k+n])); k+=n
    assert k==len(ws),(s,k,len(ws))
    return out
def beat_overlays(b):
    """list of (png_image, y, t_start, t_end) in beat-local seconds"""
    t0=b["f0"]/FPS; t1=b["f1"]/FPS; res=[]
    plan=chunk_plan(b["scene"])
    for ci,(lines,ws) in enumerate(plan):
        nxt=plan[ci+1][1][0]["a"] if ci+1<len(plan) else None
        for k,w in enumerate(ws):
            a=w["a"]; e=ws[k+1]["a"] if k+1<len(ws) else min(w["b"]+0.35,(nxt if nxt else 1e9))
            if a>=t1 or e<=t0: continue
            img,y=sub_state(lines,k,0); res.append((img,y,max(a,t0)-t0,min(e,t1)-t0))
    return res
def header_for(b):
    return B.header_png(SCENES[b["scene"]-1])
def still(i):
    b=T["beats"][i-1]; base=Image.open(IMG.format(b["img"])).convert("RGBA").resize((W,H),Image.LANCZOS)
    out=base
    if b["first"]: out=Image.alpha_composite(out,header_for(b))
    out=Image.alpha_composite(out,B.bottom_png())
    ov=beat_overlays(b); mid=[o for o in ov if o[2]<=1.6<o[3]] or ov[:1]
    im,y,_,_=mid[0]; layer=Image.new("RGBA",(W,H),(0,0,0,0)); layer.paste(im,(0,int(y)))
    out=Image.alpha_composite(out,layer); os.makedirs("out",exist_ok=True); p=f"out/still-{i:02d}.png"; out.convert("RGB").save(p); print(p)
def master():
    os.makedirs("out",exist_ok=True); parts=[]
    NS=len(T['scenes'])
    for s in range(1,NS+1):
        gap=(T['gap'] if s<NS else T['tail']); parts.append((s,gap))
    ins=[]; fl=[]
    for k,(s,gap) in enumerate(parts):
        ins+=["-i",C.AUDIO_PATTERN.format(s)]; fl.append(f"[{k}:a]aformat=sample_rates=44100:channel_layouts=stereo,apad=pad_dur={gap}[a{k}]")
    fl.append("".join(f"[a{k}]" for k in range(len(parts)))+f"concat=n={len(parts)}:v=0:a=1[o0];[o0]adelay=200:all=1[o]")
    subprocess.check_call([FF,"-y","-v","error"]+ins+["-filter_complex",";".join(fl),"-map","[o]","out/master.wav"])
    print("master", subprocess.check_output([B.FP,"-v","error","-show_entries","format=duration","-of","csv=p=0","out/master.wav"]).decode().strip(), "expected", T["total"])
def render_beat(i):
    os.makedirs("ov",exist_ok=True); os.makedirs("seg",exist_ok=True); b=T["beats"][i-1]
    nf=b["f1"]-b["f0"]; D=nf/FPS
    B.bottom_png().save("ov/bottom.png"); inputs=["-loop","1","-framerate",str(FPS),"-t",f"{D:.3f}","-i",IMG.format(b["img"])]
    hasH=b["first"]
    if hasH: header_for(b).save(f"ov/h{i:02d}.png"); inputs+=["-loop","1","-t",f"{D:.3f}","-i",f"ov/h{i:02d}.png"]
    inputs+=["-loop","1","-t",f"{D:.3f}","-i","ov/bottom.png"]
    zi=(i%2==1); Z=C.ZOOM; nfr=max(nf,1)
    zexpr=f"1.0+{Z}*on/{nfr}" if zi else f"1.0+{Z}-{Z}*on/{nfr}"
    # camera modes cycle: centered zoom, zoom + gentle lateral drift, zoom + opposite drift
    mode=i%3
    if mode==0: xexpr="(iw-iw/zoom)/2"
    elif mode==1: xexpr=f"(iw-iw/zoom)/2 + (iw-iw/zoom)*0.25*(2*on/{nfr}-1)"
    else: xexpr=f"(iw-iw/zoom)/2 - (iw-iw/zoom)*0.25*(2*on/{nfr}-1)"
    # upscale 4x first so zoompan integer rounding is sub-pixel (no jitter)
    chain=[f"[0:v]scale={W*4}:{H*4}:flags=lanczos,zoompan=z='{zexpr}':x='{xexpr}':y='(ih-ih/zoom)/2':d=1:s={W}x{H}:fps={FPS},format=yuv420p[b]"]
    k=1; last="b"
    if hasH:
        chain.append(f"[{k}:v]format=rgba,fade=t=out:st={C.HEADER_SHOW}:d={C.HEADER_FADE}:alpha=1[hd]"); chain.append(f"[{last}][hd]overlay[c0]"); last="c0"; k+=1
    chain.append(f"[{last}][{k}:v]overlay[g0]"); last="g0"; k+=1
    ov=beat_overlays(b)
    for j,(im,y,ts,te) in enumerate(ov):
        p=f"ov/s{i:02d}_{j:02d}.png"; im.save(p); inputs+=["-loop","1","-t",f"{D:.3f}","-i",p]
        chain.append(f"[{last}][{k}:v]overlay=0:{int(y)}:enable='between(t,{ts:.3f},{te:.3f})'[g{j+1}]"); last=f"g{j+1}"; k+=1
    if i==1: chain.append(f"[{last}]fade=t=in:d=0.5[v]")
    elif i==len(T["beats"]): chain.append(f"[{last}]fade=t=out:st={D-1.2:.3f}:d=1.2[v]")
    else: chain.append(f"[{last}]null[v]")
    cmd=[FF,"-y","-v","error"]+inputs+["-filter_complex",";".join(chain),"-map","[v]","-frames:v",str(nf),"-r",str(FPS),"-an","-c:v","libx264","-preset","veryfast","-crf",str(C.CRF),"-pix_fmt","yuv420p","-f","mp4",f"seg/t{i:02d}.mp4"]
    subprocess.check_call(cmd); os.replace(f"seg/t{i:02d}.mp4",f"seg/b{i:02d}.mp4"); print("beat",i,f"{D:.2f}s",nf,"frames")
def concat():
    n=len(T["beats"]); open("seg/list.txt","w").write("".join(f"file '{os.path.abspath(f'seg/b{i:02d}.mp4')}'\n" for i in range(0,n+1) if os.path.exists(f'seg/b{i:02d}.mp4')))
    subprocess.check_call([FF,"-y","-v","error","-f","concat","-safe","0","-i","seg/list.txt","-i","out/master.wav","-map","0:v","-map","1:a","-c:v","copy","-c:a","aac","-b:a","192k","-shortest","out/film.mp4"]); print("done out/film.mp4")
if __name__=="__main__":
    a=sys.argv
    if a[1]=="--still": still(int(a[2]))
    elif a[1]=="--stills":
        for i in range(1,len(T["beats"])+1): still(i)
    elif a[1]=="--audio": master()
    elif a[1]=="--beat": render_beat(int(a[2]))
    elif a[1]=="--concat": concat()
