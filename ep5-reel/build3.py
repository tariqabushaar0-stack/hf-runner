"""Premium render: Amiri type, glass subtitle panel, colour grade, crossfade inside scenes, dip between scenes.
  python build3.py --beat N | --audio | --concat"""
import os, sys, subprocess
from PIL import Image
import premium as P
import build as B
import build2 as X
import config as C
W,H,FPS=C.W,C.H,C.FPS; T=X.T; FF=B.FF
Z=0.06; XF=0.8; DIP=0.5
def graded(src,dst):
    P.grade(Image.open(src).convert("RGB").resize((W*2,H*2) if False else (W,H),Image.LANCZOS)) if False else None
    im=Image.open(src).convert("RGB"); im=im.resize((1620,2880),Image.LANCZOS)
    g=P.grade_big(im); g.save(dst,quality=97,subsampling=0)
def render_beat(i):
    os.makedirs("ov",exist_ok=True); os.makedirs("seg",exist_ok=True)
    bt=T["beats"]; b=bt[i-1]; nf=b["f1"]-b["f0"]; D=nf/FPS
    prev=bt[i-2] if i>1 else None; nxt=bt[i] if i<len(bt) else None
    newscene = prev is None or prev["scene"]!=b["scene"]
    graded(X.IMG.format(b["img"]),f"ov/g{i:02d}.jpg")
    inputs=["-loop","1","-framerate",str(FPS),"-t",f"{D:.3f}","-i",f"ov/g{i:02d}.jpg"]; k=1
    zi=(i%2==1); nfr=max(nf,1)
    zexpr=f"1.0+{Z}*on/{nfr}" if zi else f"1.0+{Z}-{Z}*on/{nfr}"
    ch=[f"[0:v]scale={W*4}:{H*4}:flags=lanczos,zoompan=z='{zexpr}':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=1:s={W}x{H}:fps={FPS},format=yuv420p[b0]"]
    last="b0"
    if not newscene:
        graded(X.IMG.format(prev["img"]),f"ov/p{i:02d}.jpg"); zf=1+Z if (i-1)%2==1 else 1.0
        inputs+=["-loop","1","-framerate",str(FPS),"-t",f"{D:.3f}","-i",f"ov/p{i:02d}.jpg"]
        ch.append(f"[{k}:v]scale={int(W*zf)}:{int(H*zf)}:flags=lanczos,crop={W}:{H},format=rgba,fade=t=out:st=0:d={XF}:alpha=1[pf]"); ch.append(f"[{last}][pf]overlay=format=auto,format=yuv420p[b1]"); last="b1"; k+=1
    else:
        if prev is None: ch.append(f"[{last}]null[b1]"); last="b1"
        else: ch.append(f"[{last}]fade=t=in:st=0:d={DIP}[b1]"); last="b1"
    if nxt is not None and nxt["scene"]!=b["scene"]:
        ch.append(f"[{last}]fade=t=out:st={D-DIP:.3f}:d={DIP}[b2]"); last="b2"
    if b["first"]:
        P.header_png(X.SCENES[b["scene"]-1]).save(f"ov/h{i:02d}.png"); inputs+=["-loop","1","-framerate",str(FPS),"-t",f"{D:.3f}","-i",f"ov/h{i:02d}.png"]
        ch.append(f"[{k}:v]format=rgba,fade=t=in:st=0.2:d=0.6:alpha=1,fade=t=out:st={C.HEADER_SHOW}:d={C.HEADER_FADE}:alpha=1[hd]"); ch.append(f"[{last}][hd]overlay[c0]"); last="c0"; k+=1
    P.bottom().save("ov/bottom.png"); inputs+=["-loop","1","-framerate",str(FPS),"-t",f"{D:.3f}","-i","ov/bottom.png"]
    ch.append(f"[{last}][{k}:v]overlay[g0]"); last="g0"; k+=1
    for j,(im,y,ts,te) in enumerate(X.beat_overlays(b)):
        p=f"ov/s{i:02d}_{j:02d}.png"; im.save(p); inputs+=["-loop","1","-framerate",str(FPS),"-t",f"{D:.3f}","-i",p]
        ch.append(f"[{last}][{k}:v]overlay=0:{int(y)}:enable='between(t,{ts:.3f},{te:.3f})'[g{j+1}]"); last=f"g{j+1}"; k+=1
    if nxt is None: ch.append(f"[{last}]fade=t=out:st={D-1.2:.3f}:d=1.2[v]")
    else: ch.append(f"[{last}]null[v]")
    cmd=[FF,"-y","-v","error"]+inputs+["-filter_complex",";".join(ch),"-map","[v]","-frames:v",str(nf),"-r",str(FPS),"-an","-c:v","libx264","-preset","veryfast","-crf","16","-pix_fmt","yuv420p","-f","mp4",f"seg/t{i:02d}.mp4"]
    subprocess.check_call(cmd); os.replace(f"seg/t{i:02d}.mp4",f"seg/b{i:02d}.mp4"); print("beat",i,f"{D:.2f}s",nf,"frames")
def cover():
    os.makedirs("seg",exist_ok=True)
    subprocess.check_call([FF,"-y","-v","error","-loop","1","-framerate",str(FPS),"-t","0.2","-i","cover.png","-vf",f"scale={W}:{H}:flags=lanczos,format=yuv420p","-frames:v","6","-r",str(FPS),"-an","-c:v","libx264","-preset","veryfast","-crf","16","-pix_fmt","yuv420p","-f","mp4","seg/b00.mp4"]); print("cover 6 frames")
if __name__=="__main__":
    a=sys.argv
    if a[1]=="--cover": cover()
    elif a[1]=="--beat": render_beat(int(a[2]))
    elif a[1]=="--audio": X.master()
    elif a[1]=="--concat": X.concat()
