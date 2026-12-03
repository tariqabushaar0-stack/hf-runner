#!/usr/bin/env python3
"""Create one neural voice clip per subtitle, then use measured samples for scene timing."""
import asyncio, json, pathlib, subprocess as sp, wave, os
import edge_tts
R=pathlib.Path(__file__).resolve().parents[1]; A=R/'assets/audio'; scenes=json.loads((R/'src/scenes.json').read_text()); voice='ar-EG-ShakirNeural'; rate='-3%'; SR=48000
sem=asyncio.Semaphore(3)
def run(*args):sp.run(args,check=True,stdout=sp.DEVNULL,stderr=sp.PIPE)
async def one(i,j,line):
 p=A/'original'/f'{i:02d}-{j:02d}.mp3'
 async with sem:
  if not p.exists() or p.stat().st_size<1000:
   for attempt in range(3):
    try:
     await edge_tts.Communicate(line,voice,rate=rate).save(str(p));break
    except Exception:
     if attempt==2:raise
     await asyncio.sleep(1+attempt)
 print('VOICE',i,j,p.stat().st_size,flush=True)
async def main():
 await asyncio.gather(*(one(i,j,line) for i,s in enumerate(scenes) for j,line in enumerate(s['lines'])))
 # All times based on exact decoded PCM length, not character counts.
 sample=0; timeline=[]
 with wave.open(str(A/'vo.wav'),'wb') as out:
  out.setparams((1,2,SR,0,'NONE','not compressed'))
  def silence(sec):
   nonlocal sample
   n=round(sec*SR);out.writeframes(b'\0'*(n*2));sample+=n
  silence(.45)
  for i,s in enumerate(scenes):
   start=0 if i==0 else sample/SR; caps=[]
   for j,line in enumerate(s['lines']):
    pcm=sp.check_output(['ffmpeg','-v','error','-i',str(A/'original'/f'{i:02d}-{j:02d}.mp3'),'-ar',str(SR),'-ac','1','-f','s16le','-'])
    a=sample/SR;out.writeframes(pcm);sample+=len(pcm)//2;caps.append(dict(start=a,end=sample/SR,text=line));silence(.20 if j==0 else .48)
   if i==len(scenes)-1:silence(1.4)
   timeline.append(dict(**s,start=start,end=sample/SR,captions=caps))
 total=sample/SR
 (R/'src/timing.json').write_text(json.dumps(dict(duration=total,voice=voice,rate=rate,scenes=timeline),ensure_ascii=False,indent=2))
 # Original generative music: restrained harmonic bed, fade and duck under narration.
 import numpy as np
 t=np.arange(sample,dtype=np.float32)/SR; bed=np.zeros(sample,np.float32); rng=np.random.default_rng(629)
 for s in timeline:
  a=round(s['start']*SR);b=round(s['end']*SR); n=b-a; x=np.arange(n,dtype=np.float32)/SR; env=np.minimum(1,x/1.8)*np.minimum(1,(n/SR-x)/1.8)
  notes=[73.42,110,146.83,174.61] if s['kind'] not in ('quake','dive') else [65.41,98,130.81,155.56]
  z=sum((np.sin(2*np.pi*f*x+.15*np.sin(2*np.pi*.2*x))+0.12*np.sin(2*np.pi*2*f*x))/(k+2) for k,f in enumerate(notes))
  bed[a:b]+=(z*env*.033).astype(np.float32)
  if s['kind'] in ('quake','beacon','dive'):
   n=min(n,round(1.6*SR));x=np.arange(n,dtype=np.float32)/SR; noise=rng.normal(0,1,n).astype(np.float32); noise=np.convolve(noise,np.ones(65,dtype=np.float32)/65,'same');bed[a:a+n]+=noise*np.sin(np.pi*x/(n/SR))**2*.10
 with wave.open(str(A/'score.wav'),'wb') as out:
  out.setparams((1,2,SR,0,'NONE','not compressed'));out.writeframes((np.clip(bed,-1,1)*32767).astype('<i2').tobytes())
 run('ffmpeg','-v','error','-y','-i',str(A/'vo.wav'),'-b:a','192k',str(A/'vo.mp3'))
 run('ffmpeg','-v','error','-y','-i',str(A/'score.wav'),'-b:a','128k',str(A/'music.mp3'))
 run('ffmpeg','-v','error','-y','-i',str(A/'vo.wav'),'-i',str(A/'score.wav'),'-filter_complex','[0:a]highpass=f=65,acompressor=threshold=0.14:ratio=2:attack=15:release=180,asplit=2[v][key];[1:a][key]sidechaincompress=threshold=0.035:ratio=5:attack=20:release=250[m];[v][m]amix=inputs=2:normalize=0,alimiter=limit=0.93:level=false[out]','-map','[out]','-ac','2','-b:a','192k',str(A/'mix.mp3'))
 (A/'vo.wav').unlink();(A/'score.wav').unlink();print('COMPLETE',total,flush=True)
asyncio.run(main())
