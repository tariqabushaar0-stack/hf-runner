#!/usr/bin/env python3
"""Code-drawn map for the Chernobyl video (scene 3), following the reference project's make_map.py.
Writes assets/img/s3.jpg and src/route.json (the radiation cloud path, animated in the composition)."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter, features
import json, math, os, random
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
print('raqm:', features.check('raqm'))
W, H = 1080, 1920
lon0, lon1, lat0, lat1 = 27.8, 32.8, 49.9, 52.4
sy = (H - 200) / (lat1 - lat0); sx = (W - 120) / (lon1 - lon0)
def P(lon, lat): return (60 + (lon - lon0) * sx, 100 + (lat1 - lat) * sy)
im = Image.new('RGB', (W, H), (236, 218, 176)); d = ImageDraw.Draw(im)
random.seed(7)
for _ in range(9000):
    x, y = random.randrange(W), random.randrange(H); c = random.randint(-10, 6)
    d.point((x, y), (236 + c, 218 + c, 176 + c))
water = (120, 170, 190); wedge = (70, 110, 130)
# Dnieper river: from top (Belarus) south through Kyiv reservoir to bottom
river = [(30.9, 52.4), (30.75, 52.0), (30.6, 51.6), (30.45, 51.3), (30.35, 51.05),
         (30.42, 50.8), (30.55, 50.6), (30.52, 50.45), (30.6, 50.2), (30.75, 49.9)]
d.line([P(*p) for p in river], fill=water, width=46)
d.line([P(*p) for p in river], fill=wedge, width=2)
# Pripyat river flowing west->east into the Dnieper near the plant
pr = [(28.2, 51.45), (29.0, 51.42), (29.7, 51.40), (30.1, 51.40), (30.4, 51.32)]
d.line([P(*p) for p in pr], fill=water, width=26)
# Belarus border (dashed) across the north
border = [(27.8, 51.95), (28.8, 52.05), (29.8, 51.9), (30.8, 52.02), (31.8, 51.92), (32.8, 52.05)]
bp = [P(*p) for p in border]
for i in range(len(bp) - 1):
    d.line([bp[i], bp[i + 1]], fill=(120, 90, 60), width=5)
# exclusion zone circle (30 km) around the plant
plant = (30.10, 51.39); px, py = P(*plant)
r_px = int(0.27 * sy)
d.ellipse([px - r_px, py - r_px, px + r_px, py + r_px], outline=(154, 42, 30), width=6)
# cloud route: plant -> north-west into Belarus (sampled for route.json)
def curve(pts, n=40):
    out = []
    for i in range(len(pts) - 1):
        for t in range(n):
            u = t / n; out.append((pts[i][0] * (1 - u) + pts[i + 1][0] * u, pts[i][1] * (1 - u) + pts[i + 1][1] * u))
    out.append(pts[-1]); return out
route_ll = [(30.10, 51.39), (29.55, 51.72), (28.95, 52.05), (28.45, 52.38)]
r = [P(*p) for p in curve(route_ll)]
json.dump({'route': [(round(x), round(y)) for x, y in r[::5]]},
          open(f'{ROOT}/src/route.json', 'w'))
# labels
fpath = f'{ROOT}/assets/fonts/NotoKufiArabic-Bold.ttf'
f = ImageFont.truetype(fpath, 52); fs = ImageFont.truetype(fpath, 36)
def city(lonlat, label, col=(60, 30, 20), dx=0, dy=-72, big=False, dot=True):
    x, y = P(*lonlat); rr = 17 if big else 12
    if dot: d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=col, outline=(255, 255, 255), width=4)
    ft = f if big else fs
    tw = d.textlength(label, font=ft, direction='rtl', language='ar')
    d.text((x - tw / 2 + dx, y + dy), label, font=ft, fill=(50, 25, 15), direction='rtl', language='ar', stroke_width=6, stroke_fill=(236, 218, 176))
    d.text((x - tw / 2 + dx, y + dy), label, font=ft, fill=(50, 25, 15), direction='rtl', language='ar')
city(plant, 'محطة تشرنوبل', col=(150, 40, 30), big=True, dx=120, dy=-30)
city((30.05, 51.41), 'بريبيات', dx=-150, dy=-64)
city((30.22, 51.27), 'مدينة تشرنوبل', dx=60, dy=44)
city((30.52, 50.45), 'كييف', big=True, dx=-40, dy=30)
city((29.0, 52.16), 'بيلاروس', col=(90, 70, 50), dx=0, dy=-16, dot=False)
tw = d.textlength('نهر دنيبر', font=fs, direction='rtl', language='ar')
bx, by = P(30.95, 50.9)
d.text((bx - tw / 2, by), 'نهر دنيبر', font=fs, fill=(40, 80, 100), direction='rtl', language='ar')
zx, zy = P(30.62, 51.62)
d.text((zx, zy), 'المنطقة المحظورة', font=fs, fill=(154, 42, 30), direction='rtl', language='ar', stroke_width=5, stroke_fill=(236, 218, 176))
d.rectangle([30, 30, W - 30, H - 30], outline=(110, 70, 40), width=8)
d.rectangle([48, 48, W - 48, H - 48], outline=(110, 70, 40), width=2)
im = im.filter(ImageFilter.GaussianBlur(0.6))
im.convert('RGB').save(f'{ROOT}/assets/img/s3.jpg', quality=92)
print('map saved')
