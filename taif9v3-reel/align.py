import re, subprocess, unicodedata, json
from scenes import SCENES
def strip(t): return "".join(c for c in t if unicodedata.category(c)!="Mn" and c!="ـ")
def weight(w):  # letters + diacritic marks as syllable hint
    return sum(1 for c in w if unicodedata.category(c)=="Mn" and c not in "ّ")+ 0.6*sum(1 for c in strip(w) if c.isalpha())
def sil(i):
    o=subprocess.run(["ffmpeg","-v","info","-i",f"audio/a{i:02d}.wav","-af","silencedetect=noise=-38dB:d=0.25","-f","null","-"],capture_output=True,text=True).stderr
    s=[float(x) for x in re.findall(r"silence_start: ([0-9.]+)",o)]; e=[float(x) for x in re.findall(r"silence_end: ([0-9.]+)",o)]
    return list(zip(s,e))
def dur(i): return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",f"audio/a{i:02d}.wav"]))
def align(i):
    sc=SCENES[i-1]; D=dur(i); S=sil(i)
    # speech intervals
    sp=[]; t=0.0
    for s,e in S:
        if s>t+0.05: sp.append((t,s))
        t=max(t,e)
    if t<D-0.05: sp.append((t,D))
    tot=sum(b-a for a,b in sp)
    def to_time(frac):  # speech fraction -> time
        x=frac*tot
        for a,b in sp:
            if x<=b-a: return a+x
            x-=b-a
        return sp[-1][1]
    phrases=[p.strip() for p in re.findall(r"[^،.:؟]+[،.:؟]?",sc["narr"]) if p.strip()]
    words=[]; 
    for pi,p in enumerate(phrases):
        for w in p.split(): words.append((w,pi,weight(w)))
    W=sum(w[2] for w in words); cum=0; out=[]
    for w,pi,wt in words:
        a=to_time(cum/W); cum+=wt; b=to_time(cum/W); out.append((w,pi,round(a,3),round(b,3)))
    return D,sp,phrases,out
if __name__=="__main__":
    res={}
    import scenes as _SC
    for i in range(1,len(_SC.SCENES)+1):
        D,sp,ph,out=align(i); res[i]={"dur":D,"speech":sp,"words":out}
        print(f"== {i} dur {D:.1f}")
        for pi,p in enumerate(ph):
            ws=[w for w in out if w[1]==pi]; print(f"  [{pi}] {ws[0][2]:.1f}-{ws[-1][3]:.1f} {strip(p)}")
    json.dump(res,open("align.json","w"),ensure_ascii=False)
