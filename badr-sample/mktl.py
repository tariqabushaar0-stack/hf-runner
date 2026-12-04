import json, re, subprocess, unicodedata
from beats import BEATS
from scenes import SCENES
import align as A
FPS=30; GAP=0.5; TAIL=1.0; NS=3
asr=json.load(open("asr_1_2_3.json"))
off=0; sc={}; words=[]; info={}
for s in range(1,NS+1):
    D,sp,ph,out=A.align(s)   # out has phrase idx per word
    sil=A.sil(s)
    def snapw(a,b):
        for x,y in sil:
            if x-0.2<=a<y: a=y
            if x<b<=y+0.2: b=x
        return a,max(b,a+0.08)
    w=asr[str(s)]; assert len(w)==len(out),(s,len(w),len(out))
    ws=[]
    for (txt,a,b),o in zip(w,out):
        a2,b2=snapw(a,b); ws.append({"scene":s,"w":o[0],"a":off+a2,"b":off+b2,"phr":o[1],"la":a2,"lb":b2})
    info[s]={"off":off,"dur":D,"ws":ws,"sil":sil}; words+=ws; sc[s]={"off":off,"dur":D}
    off+=D+(GAP if s<NS else TAIL)
total=off
def gapmid(s,p_prev,p_next):
    ws=info[s]["ws"]; e=[w for w in ws if w["phr"]==p_prev][-1]["lb"]; n=[w for w in ws if w["phr"]==p_next][0]["la"]
    return (e+n)/2
beats=[]
for i,(s,p0,p1,img) in enumerate(BEATS,1):
    si=info[s]; maxp=max(w["phr"] for w in si["ws"])
    t0=0.0 if p0==0 else gapmid(s,p0-1,p0)
    t1=si["dur"]+(GAP if s<NS else TAIL) if p1==maxp else gapmid(s,p1,p1+1)
    beats.append({"scene":s,"img":img,"first":p0==0,"t0":si["off"]+t0,"t1":si["off"]+t1,"i":i})
fr=[0]+[round(b["t1"]*FPS) for b in beats]
for i,b in enumerate(beats): b["f0"]=fr[i]; b["f1"]=fr[i+1]
json.dump({"total":total,"scenes":sc,"beats":beats,"words":words},open("timeline.json","w"),ensure_ascii=False)
print("total",total)
for b in beats: print(b["i"],b["img"],round(b["t0"],2),round(b["t1"],2),b["f1"]-b["f0"])
