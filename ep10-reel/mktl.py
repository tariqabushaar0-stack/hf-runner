import json, re, unicodedata, difflib
from beats import BEATS
import align as A
FPS=30; GAP=0.2; TAIL=0.5; NS=11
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
    if s==1 and max(x['phr'] for x in ws)<2:
        p1=[x for x in ws if x['phr']==1]; h=len(p1)//2
        for x in p1[h:]: x['phr']=2
    matched=sum(1 for t in times if t in [(x["la"],x["lb"]) for x in ws])
    info[s]={"off":off,"dur":D,"ws":ws,"sil":sil}; words+=ws; sc[s]={"off":off,"dur":D}
    nmatch=sum(1 for x,y in zip(A_,B_) if x==y)
    print(f"scene {s}: dur {D:.1f} script {len(sw)} asr {len(aw)}")
    off+=D+(GAP if s<NS else TAIL)
total=off
def gapmid(s,p_prev,p_next):
    ws=info[s]["ws"]; e=[w for w in ws if w["phr"]==p_prev][-1]["lb"]; n=[w for w in ws if w["phr"]==p_next][0]["la"]
    return (e+n)/2
BEATS=[]; splits={}
for s in range(1,NS+1):
    si=info[s]; maxp=max(w["phr"] for w in si["ws"]); k=min(range(maxp),key=lambda k:abs(gapmid(s,k,k+1)-si["dur"]/2)) if maxp else 0
    D=si["dur"]+(GAP if s<NS else TAIL); tk=gapmid(s,k,k+1) if maxp else D/2
    if maxp==0 or min(tk,D-tk)<2.2:
        ws=si["ws"]; j=min(range(len(ws)-1),key=lambda j:abs((ws[j]["lb"]+ws[j+1]["la"])/2-D/2)); splits[s]=(ws[j]["lb"]+ws[j+1]["la"])/2
    if s==1: BEATS+=[(1,0,0,'1h'),(1,1,1,'1a'),(1,2,99,'1b')]; splits.pop(1,None)
    else: BEATS+=[(s,0,k,f"{s}a"),(s,k+1,99,f"{s}b")]
beats=[]
for i,(s,p0,p1,img) in enumerate(BEATS,1):
    si=info[s]; maxp=max(w["phr"] for w in si["ws"])
    t0=0.0 if (p0==0 or maxp==0) else gapmid(s,p0-1,p0)
    t1=si["dur"]+(GAP if s<NS else TAIL) if p1>=maxp else gapmid(s,p1,p1+1)
    if s in splits:
        if img.endswith("a"): t1=si["dur"]+(GAP if s<NS else TAIL) if False else splits[s]
        else: t0=splits[s]
    beats.append({"scene":s,"img":img,"first":(p0==(1 if s==1 else 0)),"t0":si["off"]+t0,"t1":si["off"]+t1,"i":i})
fr=[0]+[round(b["t1"]*FPS) for b in beats]
for i,b in enumerate(beats): b["f0"]=fr[i]; b["f1"]=fr[i+1]
json.dump({"gap":GAP,"tail":TAIL,"total":total,"scenes":sc,"beats":beats,"words":words},open("timeline.json","w"),ensure_ascii=False)
print("total",round(total,2),"beats",len(beats),"words",len(words))
for b in beats: print(b["i"],b["img"],round(b["t0"],2),round(b["t1"],2),b["f1"]-b["f0"])
