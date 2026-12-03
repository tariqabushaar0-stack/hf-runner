#!/usr/bin/env python3
"""Task scratch: 6-frame 2x3 contact strip per project (900 px wide, JPEG)."""
import json, os, subprocess, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = "/home/tariq/.hermes/profiles/reels-instinct/demo-template"
TILES, COLS, ROWS = 6, 2, 3
TW, TH = 440, 782          # 9:16 tile
GAP, PAD = 8, 8
BAR = 58                   # title bar height

FONT_R = "/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf"
FONT_L = "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf"
for f in (FONT_R, FONT_L):
    if not os.path.exists(f):
        sys.exit(f"missing font {f}")

VIDEOS = [
    ("vaccines",   "1 \u00b7 Vaccines: immune memory"),
    ("mutah",      "2 \u00b7 \u0645\u0639\u0631\u0643\u0629 \u0645\u0624\u062a\u0629 (Arabic)"),
    ("cloudflare", "3 \u00b7 cloudflare.com live capture"),
    ("logos",      "4 \u00b7 Four official logos"),
]

def dur(p):
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration",
         "-of", "csv=p=0", p]).strip())

def ts(t):
    return f"{int(t // 60)}:{t % 60:04.1f}"

for name, title in VIDEOS:
    mp4 = f"{ROOT}/projects/{name}/video_720.mp4"
    D = dur(mp4)
    times = [round(D * (i + 0.5) / TILES, 3) for i in range(TILES)]
    tiles = []
    for i, t in enumerate(times):
        tmp = f"/home/tariq/.hermes/profiles/reels-instinct/cache/scratch/strip-{name}-{i}.png"
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.3f}",
                        "-i", mp4, "-frames:v", "1",
                        "-vf", f"scale={TW}:{TH}:flags=lanczos", tmp], check=True)
        tiles.append(Image.open(tmp).convert("RGB"))

    W = COLS * TW + (COLS - 1) * GAP + 2 * PAD
    H = BAR + ROWS * TH + (ROWS - 1) * GAP + 2 * PAD
    sheet = Image.new("RGB", (W, H), (10, 12, 16))
    d = ImageDraw.Draw(sheet)
    f_title = ImageFont.truetype(FONT_R, 26)
    while d.textlength(f"{title}  \u00b7  {D:.2f} s  \u00b7  6 frames", font=f_title) > W - 2 * PAD and f_title.size > 14:
        f_title = ImageFont.truetype(FONT_R, f_title.size - 1)
    f_ts = ImageFont.truetype(FONT_L, 20)
    d.text((PAD + 2, 16), f"{title}  \u00b7  {D:.2f} s  \u00b7  6 frames", font=f_title, fill=(240, 243, 248))
    for i, (t, im) in enumerate(zip(times, tiles)):
        r, c = divmod(i, COLS)
        x = PAD + c * (TW + GAP)
        y = BAR + PAD + r * (TH + GAP)
        sheet.paste(im, (x, y))
        lab = ts(t)
        tw = d.textlength(lab, font=f_ts)
        bx = x + TW - tw - 16
        d.rectangle([bx, y + 8, x + TW - 4, y + 36], fill=(0, 0, 0))
        d.text((bx + 6, y + 11), lab, font=f_ts, fill=(255, 255, 255))
    out = f"{ROOT}/projects/{name}/contact-strip.jpg"
    sheet.save(out, "JPEG", quality=76, optimize=True)
    print(f"{name:11s} {D:7.3f}s  {W}x{H}  {os.path.getsize(out)/1024:.0f} KB  times={[ts(t) for t in times]}")
    for i in range(TILES):
        os.remove(f"/home/tariq/.hermes/profiles/reels-instinct/cache/scratch/strip-{name}-{i}.png")
