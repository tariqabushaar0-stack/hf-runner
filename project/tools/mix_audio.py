#!/usr/bin/env python3
"""Deterministic score and restrained nonliteral sound design, using original narration unchanged in timing."""
import numpy as np, subprocess as sp, pathlib, wave, json
R=pathlib.Path(__file__).resolve().parents[1]; A=R/'assets/audio'; SR=48000; T=180.06; N=round(T*SR)
rng=np.random.default_rng(629); bed=np.zeros(N,np.float32)
def add(start,x,gain=1):
 i=round(start*SR); n=min(len(x),N-i)
 if n>0:bed[i:i+n]+=x[:n]*gain
# Four slowly evolving modal chords; soft additive strings and airy harmonics.
for start,notes,length in [(0,[73.42,110,146.83,174.61],38),(34,[65.41,98,130.81,164.81],43),(72,[58.27,87.31,116.54,146.83],44),(110,[65.41,98,130.81,155.56],42),(148,[73.42,110,146.83,174.61],32.06)]:
 t=np.arange(round(length*SR),dtype=np.float32)/SR; env=np.minimum(1,t/5)*np.minimum(1,(length-t)/6); chord=np.zeros_like(t)
 for j,f in enumerate(notes):
  chord+=(np.sin(2*np.pi*f*t+.23*np.sin(2*np.pi*.19*t+j))+.19*np.sin(2*np.pi*f*2.003*t+j)+.06*np.sin(2*np.pi*f*3*t))*(.72+.28*np.sin(2*np.pi*(.10+j*.02)*t+j))/(j+2)
 add(start,chord*env,.033)
# Soft frame-drum-like pulses in the central narrative, no explicit battle sound effects.
for start in np.arange(74,142,2.35):
 t=np.arange(round(.65*SR),dtype=np.float32)/SR; x=np.sin(2*np.pi*(61*t+8*(1-np.exp(-15*t))))*np.exp(-8*t)*np.minimum(1,t/.012)
 add(float(start),x,.045*(.75+.25*np.sin(start)))
# Transition swells and atmospheric wind, low-pass shaped noise.
for start in [16.35,36.7,54.2,73.15,93.85,123,144.3,164.25]:
 t=np.arange(round(1.8*SR),dtype=np.float32)/SR; z=rng.normal(0,1,len(t)).astype(np.float32); z=np.convolve(z,np.ones(47,dtype=np.float32)/47,mode='same');env=np.sin(np.pi*t/1.8)**2
 add(max(0,start-.8),z*env,.055)
# Small amber chimes for the closing sequence.
for start,f in [(170.6,293.66),(174,220),(176.7,146.83)]:
 t=np.arange(round(3*SR),dtype=np.float32)/SR;add(start,(np.sin(2*np.pi*f*t)+.25*np.sin(2*np.pi*f*2.01*t))*np.exp(-1.7*t)*np.minimum(1,t/.04),.012)
with wave.open(str(A/'score.wav'),'wb') as f:f.setparams((1,2,SR,0,'NONE','not compressed'));f.writeframes((np.clip(bed,-1,1)*32767).astype('<i2').tobytes())
# Narration remains the primary signal. Sidechain attenuation, gentle compression, no speed change.
fc=f'[0:a]aresample=48000,apad,atrim=duration={T},highpass=f=65,acompressor=threshold=0.15:ratio=2:attack=12:release=160,volume=1.1,asplit=2[v][key];[1:a]aresample=48000,volume=1.4[s];[s][key]sidechaincompress=threshold=0.035:ratio=5:attack=25:release=300[bed];[v][bed]amix=inputs=2:normalize=0,alimiter=limit=0.92:level=false,atrim=duration={T}[out]'
sp.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-i',str(A/'vo.mp3'),'-i',str(A/'score.wav'),'-filter_complex',fc,'-map','[out]','-ac','2','-ar','48000','-b:a','192k',str(A/'mix.mp3')],check=True)
(A/'score.wav').unlink(); print('Mixed narration and original synthesized score.')
