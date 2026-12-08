import json, re, unicodedata, difflib
from beats import BEATS
import align as A
import scenes as _SC
FPS=30; GAP=1.3; TAIL=2.0; NS=len(_SC.SCENES)
asr=json.load(open("asr.json"))
def norm(w):
    w="".join(c for c in w if unicodedata.category(c)!="Mn" and c!="ـ")
    w=re.sub(r"[،.:؟!;«»\u06d4]","",w)
    for a,b in [("أ","ا"),("إ","ا"),("آ","ا"),("ٱ","ا"),("ى","ي"),("ة","ه"),("ؤ","و"),("ئ","ي")]:
        w=w.replace(a,b)
    return w
off=0; sc={}; words=[]; info={}
for s in range(1,NS+1):
    D,sp,ph,out=A.align(s)
    sil=A.sil(s)
    sw=[(w,pi) for w,pi,a,b in out]
    aw=asr[str(s)]
    A_=[norm(w) for w,pi in sw]; B_=[norm(x[0]) for x in aw]
    sm=difflib.SequenceMatcher(None,A_,B_,autojunk=False)
    times=[None]*len(sw)
    for tag,i1,i2,j1,j2 in sm.get_opcodes():
        if tag=="equal" or (tag=="replace" and i2-i1==j2-j1):
            for k in range(i2-i1): times[i1+k]=(aw[j1+k][1],aw[j1+k][2])
    # interpolation pass for unmatched runs
    i=0
    while i<len(sw):
        if times[i] is not None: i+=1; continue
        j=i
        while j<len(sw) and times[j] is None: j+=1
        t0=times[i-1][1] if i>0 else 0.0
        t1=times[j][0] if j<len(sw) else D
        n=j-i
        for k in range(n): times[i+k]=(t0+(t1-t0)*k/n, t0+(t1-t0)*(k+1)/n)
        i=j
    def snapw(a,b):
        for x,y in sil:
            if x-0.2<=a<y: a=y
            if x<b<=y+0.2: b=x
        return a,max(b,a+0.08)
    ws=[]
    for (w,pi),(a,b) in zip(sw,times):
        a2,b2=snapw(a,b)
        ws.append({"scene":s,"w":w,"a":off+a2,"b":off+b2,"phr":pi,"la":a2,"lb":b2})
    matched=sum(1 for t in times if t in [(x["la"],x["lb"]) for x in ws])
    info[s]={"off":off,"dur":D,"ws":ws,"sil":sil}; words+=ws; sc[s]={"off":off,"dur":D}
    nmatch=sum(1 for x,y in zip(A_,B_) if x==y)
    print(f"scene {s}: dur {D:.1f} script {len(sw)} asr {len(aw)}")
    off+=D+(GAP if s<NS else TAIL)
total=off
def gapmid(s,p_prev,p_next):
    ws=info[s]["ws"]; e=[w for w in ws if w["phr"]==p_prev][-1]["lb"]; n=[w for w in ws if w["phr"]==p_next][0]["la"]
    return (e+n)/2
COUNTS=[3,2,2,3,1,1,1,1,1,1,1,1]
beats=[]; n_img=0
for s in range(1,NS+1):
    si=info[s]; ws=si["ws"]; n=COUNTS[s-1]
    Dd=si["dur"]+(GAP if s<NS else TAIL)
    cuts=[0.0]
    for k in range(1,n):
        j=min(range(len(ws)-1),key=lambda j:abs((ws[j]["lb"]+ws[j+1]["la"])/2-Dd*k/n))
        cuts.append((ws[j]["lb"]+ws[j+1]["la"])/2)
    cuts.append(Dd)
    for k in range(n):
        n_img+=1
        beats.append({"scene":s,"img":"%02d"%n_img,"first":False,"t0":si["off"]+cuts[k],"t1":si["off"]+cuts[k+1],"i":n_img})
fr=[0]+[round(b["t1"]*FPS) for b in beats]
for i,b in enumerate(beats): b["f0"]=fr[i]; b["f1"]=fr[i+1]
json.dump({"gap":GAP,"tail":TAIL,"total":total,"scenes":sc,"beats":beats,"words":words},open("timeline.json","w"),ensure_ascii=False)
print("total",round(total,2),"beats",len(beats),"words",len(words))
for b in beats: print(b["i"],b["img"],round(b["t0"],2),round(b["t1"],2),b["f1"]-b["f0"])
