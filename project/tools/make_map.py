#!/usr/bin/env python3
"""Code-drawn map for the Chernobyl video (scene 3) — v2, redrawn after mesu's note that v1
looked embarrassing: polygon rivers with a reservoir swell, soft green land, shaded exclusion
zone with a dashed rim, haloed city dots. Writes assets/img/s3.jpg and src/route.json."""
from PIL import Image, ImageDraw, ImageFont, ImageFilter, features
import json, math, os, random
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 1080, 1920
lon0, lon1, lat0, lat1 = 27.8, 32.8, 49.9, 52.4
sy = (H - 200) / (lat1 - lat0); sx = (W - 120) / (lon1 - lon0)
def P(lon, lat): return (60 + (lon - lon0) * sx, 100 + (lat1 - lat) * sy)
im = Image.new('RGB', (W, H), (233, 222, 182)); d = ImageDraw.Draw(im)
random.seed(11)
# soft forest patches (muted green blobs) for land texture
ov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); od = ImageDraw.Draw(ov)
for _ in range(700):
    x, y = random.randrange(-40, W), random.randrange(-40, H)
    r = random.randint(14, 58)
    od.ellipse([x - r, y - r // 2, x + r, y + r // 2], fill=(164, 176, 134, random.randint(8, 20)))
im = Image.alpha_composite(im.convert('RGBA'), ov); d = ImageDraw.Draw(im)
# parchment grain
for _ in range(9000):
    x, y = random.randrange(W), random.randrange(H); c = random.randint(-9, 6)
    d.point((x, y), (233 + c, 222 + c, 182 + c, 255))
water = (116, 166, 188, 255); wedge = (74, 116, 138, 255)
def river(pts_ll, widths):
    """Draw a river as a filled polygon; widths in px per control point."""
    pts = [P(*p) for p in pts_ll]
    left, right = [], []
    for i, (x, y) in enumerate(pts):
        if i == 0: dx, dy = pts[1][0] - x, pts[1][1] - y
        elif i == len(pts) - 1: dx, dy = x - pts[i - 1][0], y - pts[i - 1][1]
        else: dx, dy = pts[i + 1][0] - pts[i - 1][0], pts[i + 1][1] - pts[i - 1][1]
        L = math.hypot(dx, dy) or 1; nx, ny = -dy / L, dx / L; w = widths[i] / 2
        left.append((x + nx * w, y + ny * w)); right.append((x - nx * w, y - ny * w))
    poly = left + right[::-1]
    d.polygon(poly, fill=water)
    d.line(left, fill=wedge, width=3); d.line(right, fill=wedge, width=3)
# Dnieper: enters from Belarus (top), Kyiv reservoir swell, exits south
river([(30.95, 52.45), (30.78, 52.0), (30.62, 51.62), (30.48, 51.32), (30.40, 51.05),
       (30.47, 50.82), (30.56, 50.62), (30.55, 50.45), (30.63, 50.18), (30.78, 49.88)],
      [30, 34, 36, 34, 40, 64, 92, 84, 44, 38])
# Pripyat river west -> east into the Dnieper by the plant
river([(28.15, 51.47), (28.95, 51.43), (29.65, 51.405), (30.08, 51.40), (30.38, 51.33)],
      [20, 22, 22, 24, 26])
# exclusion zone: shaded disc + dashed rim (30 km)
plant = (30.10, 51.39); px, py = P(*plant); r_px = int(0.27 * sy)
zov = Image.new('RGBA', (W, H), (0, 0, 0, 0)); zd = ImageDraw.Draw(zov)
zd.ellipse([px - r_px, py - r_px, px + r_px, py + r_px], fill=(178, 52, 34, 46))
im = Image.alpha_composite(im, zov); d = ImageDraw.Draw(im)
for a in range(0, 360, 9):
    a1, a2 = math.radians(a), math.radians(a + 5.5)
    d.line([(px + r_px * math.cos(a1), py + r_px * math.sin(a1)),
            (px + r_px * math.cos(a2), py + r_px * math.sin(a2))], fill=(154, 42, 30, 255), width=7)
# Belarus border: dashed line across the north
border = [(27.8, 51.97), (28.8, 52.07), (29.8, 51.92), (30.8, 52.04), (31.8, 51.94), (32.8, 52.07)]
bp = [P(*p) for p in border]
for i in range(len(bp) - 1):
    x1, y1 = bp[i]; x2, y2 = bp[i + 1]; L = math.hypot(x2 - x1, y2 - y1); n = int(L // 26)
    for k in range(n):
        u1, u2 = k / n, (k + 0.55) / n
        d.line([(x1 + (x2 - x1) * u1, y1 + (y2 - y1) * u1), (x1 + (x2 - x1) * u2, y1 + (y2 - y1) * u2)], fill=(122, 94, 62, 255), width=5)
# cloud route (for route.json): plant -> north-west into Belarus
def curve(pts, n=40):
    out = []
    for i in range(len(pts) - 1):
        for t in range(n):
            u = t / n; out.append((pts[i][0] * (1 - u) + pts[i + 1][0] * u, pts[i][1] * (1 - u) + pts[i + 1][1] * u))
    out.append(pts[-1]); return out
r = [P(*p) for p in curve([(30.10, 51.39), (29.55, 51.72), (28.95, 52.05), (28.45, 52.38)])]
json.dump({'route': [(round(x), round(y)) for x, y in r[::5]]}, open(f'{ROOT}/src/route.json', 'w'))
# labels
fpath = f'{ROOT}/assets/fonts/NotoKufiArabic-Bold.ttf'
f = ImageFont.truetype(fpath, 54); fs = ImageFont.truetype(fpath, 37)
halo = (233, 222, 182, 255)
def city(lonlat, label, col=(62, 34, 22, 255), dx=0, dy=-74, big=False, dot=True):
    x, y = P(*lonlat); rr = 17 if big else 12
    if dot:
        d.ellipse([x - rr - 5, y - rr - 5, x + rr + 5, y + rr + 5], fill=(255, 252, 240, 255))
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=col)
    ft = f if big else fs
    tw = d.textlength(label, font=ft, direction='rtl', language='ar')
    d.text((x - tw / 2 + dx, y + dy), label, font=ft, fill=(52, 27, 16, 255), direction='rtl', language='ar', stroke_width=7, stroke_fill=halo)
    d.text((x - tw / 2 + dx, y + dy), label, font=ft, fill=(52, 27, 16, 255), direction='rtl', language='ar')
city(plant, 'محطة تشرنوبل', col=(168, 36, 24, 255), big=True, dx=196, dy=-8)
city((30.05, 51.41), 'بريبيات', dx=-178, dy=-88)
city((30.22, 51.27), 'مدينة تشرنوبل', dx=70, dy=46)
city((30.52, 50.45), 'كييف', big=True, dx=-46, dy=34)
city((29.0, 52.17), 'بيلاروس', col=(96, 76, 52, 255), dx=0, dy=-14, dot=False)
bx, by = P(31.06, 50.95)
tw = d.textlength('نهر دنيبر', font=fs, direction='rtl', language='ar')
d.text((bx - tw / 2, by), 'نهر دنيبر', font=fs, fill=(40, 82, 104, 255), direction='rtl', language='ar', stroke_width=5, stroke_fill=halo)
zx, zy = P(30.60, 51.66)
d.text((zx, zy), 'المنطقة المحظورة', font=fs, fill=(158, 40, 26, 255), direction='rtl', language='ar', stroke_width=6, stroke_fill=halo)
d.rectangle([30, 30, W - 30, H - 30], outline=(110, 70, 40, 255), width=8)
d.rectangle([48, 48, W - 48, H - 48], outline=(110, 70, 40, 255), width=2)
im = im.convert('RGB').filter(ImageFilter.GaussianBlur(0.5))
im.save(f'{ROOT}/assets/img/s3.jpg', quality=92)
print('map v2 saved')
