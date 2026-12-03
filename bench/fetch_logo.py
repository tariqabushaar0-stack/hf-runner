#!/usr/bin/env python3
"""Download an official logo and trim empty margins. Usage: fetch_logo.py URL assets/name.png
Use the brand's own press-kit/brand page or its Wikimedia Commons file (SVG/PNG). SVG is rasterized at 1600px wide (needs rsvg-convert or inkscape)."""
import sys, subprocess, os
from PIL import Image
url, out = sys.argv[1], sys.argv[2]; tmp = '/tmp/_logo_dl'
subprocess.check_call(['curl','-sL','-A','Mozilla/5.0','-o',tmp,url])
if url.lower().split('?')[0].endswith('.svg'):
    subprocess.check_call(['rsvg-convert','-w','1600','-o','/tmp/_logo.png',tmp]); tmp = '/tmp/_logo.png'
im = Image.open(tmp).convert('RGBA'); bb = im.getbbox()
if bb: im = im.crop(bb)
im.save(out); print(out, im.size)
