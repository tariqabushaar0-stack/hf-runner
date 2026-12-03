#!/usr/bin/env python3
"""Generates a high-resolution illuminated historical parchment map for Scene 3
(assets/img/s3.jpg) and exact route coordinates (src/route.json).
Renders at 2x resolution (2160x3840) and downsamples for crisp coastlines & typography.
"""
import json
import math
import os
import random
from PIL import Image, ImageChops, ImageDraw, ImageFilter, ImageFont

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
W, H = 2160, 3840
OUT_W, OUT_H = 1080, 1920

# Geographic bounds covering Medina (south) to Busra/Levant (north)
LON0, LON1 = 32.8, 41.2
LAT0, LAT1 = 23.0, 34.6
PAD_X, PAD_Y = 120, 200
SX = (W - 2 * PAD_X) / (LON1 - LON0)
SY = (H - 2 * PAD_Y) / (LAT1 - LAT0)


def P(lon: float, lat: float) -> tuple[float, float]:
    return (PAD_X + (lon - LON0) * SX, PAD_Y + (LAT1 - lat) * SY)


def P_out(lon: float, lat: float) -> tuple[float, float]:
    x, y = P(lon, lat)
    return (x / 2.0, y / 2.0)


def smooth_curve(pts: list[tuple[float, float]], iters: int = 3) -> list[tuple[float, float]]:
    cur = list(pts)
    for _ in range(iters):
        nxt = [cur[0]]
        for i in range(len(cur) - 1):
            p0, p1 = cur[i], cur[i + 1]
            nxt.append((0.75 * p0[0] + 0.25 * p1[0], 0.75 * p0[1] + 0.25 * p1[1]))
            nxt.append((0.25 * p0[0] + 0.75 * p1[0], 0.25 * p0[1] + 0.75 * p1[1]))
        nxt.append(cur[-1])
        cur = nxt
    return cur


def poly_closed_smooth(pts: list[tuple[float, float]], iters: int = 2) -> list[tuple[float, float]]:
    cur = list(pts)
    for _ in range(iters):
        nxt = []
        n = len(cur)
        for i in range(n):
            p0, p1 = cur[i], cur[(i + 1) % n]
            nxt.append((0.75 * p0[0] + 0.25 * p1[0], 0.75 * p0[1] + 0.25 * p1[1]))
            nxt.append((0.25 * p0[0] + 0.75 * p1[0], 0.25 * p0[1] + 0.75 * p1[1]))
        cur = nxt
    return cur


def make_parchment_base() -> Image.Image:
    base = Image.new("RGB", (W, H), (233, 213, 174))
    gw, gh = W // 8, H // 8
    grad = Image.new("L", (gw, gh), 255)
    px = grad.load()
    cx, cy = gw / 2.0, gh / 2.0
    for y in range(gh):
        dy = (y - cy) / cy
        for x in range(gw):
            dx = (x - cx) / cx
            r = math.sqrt(dx * dx * 0.85 + dy * dy * 1.05)
            wave = 0.045 * math.sin(x * 0.13 + 0.4) * math.cos(y * 0.09) + 0.025 * math.sin(x * 0.27 - y * 0.19)
            shade = max(168, min(255, int(252 - 52 * (r ** 1.85) + wave * 42)))
            px[x, y] = shade
    grad = grad.resize((W, H), Image.Resampling.BICUBIC)

    noise = Image.new("L", (W // 2, H // 2), 240)
    rng = random.Random(42)
    npx = noise.load()
    nw, nh = noise.size
    for y in range(nh):
        for x in range(nw):
            npx[x, y] = rng.randint(228, 255)
    noise = noise.resize((W, H), Image.Resampling.BILINEAR)

    combined = ImageChops.multiply(grad, noise)
    r_ch, g_ch, b_ch = base.split()
    parchment = Image.merge(
        "RGB",
        (
            ImageChops.multiply(r_ch, combined),
            ImageChops.multiply(g_ch, combined),
            ImageChops.multiply(b_ch, combined),
        ),
    )

    # Classic antique-cartography mountain peaks along Hejaz, Sinai & Moab highlands
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    mountain_chains = [
        # Hejaz mountains
        [(36.35, 28.0), (36.6, 27.6), (36.85, 27.15), (37.2, 26.6), (37.55, 26.1), (37.9, 25.6), (38.3, 25.05), (38.7, 24.5)],
        [(35.55, 29.15), (35.8, 28.7), (36.05, 28.3)],
        # Moab / Karak plateau east of Dead Sea
        [(35.86, 32.1), (35.89, 31.65), (35.88, 31.2), (35.85, 30.75), (35.82, 30.35)],
        # Sinai peaks
        [(33.65, 28.95), (33.85, 28.6), (34.05, 28.25)],
        # Hauran / Anti-Lebanon
        [(36.05, 33.9), (36.2, 33.4), (36.35, 32.9)],
    ]
    rng_m = random.Random(99)
    for chain in mountain_chains:
        pts = smooth_curve([P(*p) for p in chain], iters=1)
        for mx, my in pts:
            jx = mx + rng_m.randint(-14, 14)
            jy = my + rng_m.randint(-10, 10)
            mw = rng_m.randint(24, 38)
            mh = rng_m.randint(20, 34)
            # Light left slope, shaded right slope (antique map style)
            od.polygon([(jx, jy - mh), (jx - mw, jy), (jx, jy)], fill=(214, 190, 146, 125))
            od.polygon([(jx, jy - mh), (jx, jy), (jx + mw, jy)], fill=(154, 122, 78, 130))
            od.line([(jx - mw, jy), (jx, jy - mh), (jx + mw, jy)], fill=(116, 86, 52, 155), width=3)

    return Image.alpha_composite(parchment.convert("RGBA"), ov).convert("RGB")


def draw_seas(im: Image.Image) -> Image.Image:
    sea_mask = Image.new("L", (W, H), 0)
    md = ImageDraw.Draw(sea_mask)

    # Extend outside canvas bounds so seas bleed seamlessly to the frame border
    med_pts = [
        (31.5, 31.05), (32.8, 31.12), (33.6, 31.22), (34.25, 31.34),
        (34.58, 31.72), (34.84, 32.18), (35.02, 32.82), (35.22, 33.36),
        (35.52, 33.94), (35.88, 34.62), (36.05, 35.3), (31.5, 35.3),
    ]
    red_sea_pts = [
        (31.5, 30.25), (32.55, 29.96), (32.92, 29.45), (33.28, 28.55),
        (33.76, 27.65), (34.05, 27.32), (34.28, 27.82), (34.52, 28.52),
        (34.72, 29.08), (34.96, 29.52), (35.06, 29.54), (35.00, 29.32),
        (34.92, 28.42), (35.38, 27.45), (36.12, 26.35), (36.92, 25.35),
        (37.75, 24.42), (38.58, 23.58), (39.65, 22.1), (40.5, 21.2), (31.5, 21.2),
    ]
    dead_sea_pts = [
        (35.48, 31.78), (35.56, 31.68), (35.54, 31.35),
        (35.48, 31.02), (35.38, 31.06), (35.40, 31.48), (35.44, 31.72),
    ]
    galilee_pts = [
        (35.56, 32.90), (35.65, 32.85), (35.62, 32.71), (35.53, 32.73),
    ]

    for poly_pts in (med_pts, red_sea_pts, dead_sea_pts, galilee_pts):
        s = poly_closed_smooth([P(*p) for p in poly_pts], iters=2)
        md.polygon(s, fill=255)

    inner_blur = sea_mask.filter(ImageFilter.GaussianBlur(46))
    deep_img = Image.new("RGB", (W, H), (74, 124, 146))
    shallow_img = Image.new("RGB", (W, H), (146, 188, 192))
    water_rgb = Image.composite(deep_img, shallow_img, inner_blur)

    overlay = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(overlay)
    for poly_pts in (med_pts, red_sea_pts, dead_sea_pts, galilee_pts):
        s = poly_closed_smooth([P(*p) for p in poly_pts], iters=2)
        od.line(s + [s[0]], fill=(166, 138, 96, 75), width=18)
        od.line(s + [s[0]], fill=(56, 86, 102, 225), width=5)

    jordan = smooth_curve([P(35.61, 33.15), P(35.59, 32.90), P(35.57, 32.71), P(35.55, 32.35), P(35.52, 31.98), P(35.50, 31.77)], iters=2)
    od.line(jordan, fill=(78, 132, 154, 215), width=8)

    base_rgba = im.convert("RGBA")
    water_rgba = water_rgb.convert("RGBA")
    water_rgba.putalpha(sea_mask)
    res = Image.alpha_composite(base_rgba, water_rgba)
    res = Image.alpha_composite(res, overlay)
    return res


def draw_graticule_and_compass(im: Image.Image) -> Image.Image:
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)

    for lon in range(33, 42):
        d.line([P(lon, LAT0 - 1), P(lon, LAT1 + 1)], fill=(120, 92, 58, 34), width=2)
    for lat in range(24, 35, 2):
        d.line([P(LON0 - 1, lat), P(LON1 + 1, lat)], fill=(120, 92, 58, 34), width=2)

    cx, cy = P(34.55, 25.35)
    r_outer, r_inner = 152, 114
    for deg in range(0, 360, 45):
        ang = math.radians(deg)
        d.line(
            [(cx + math.cos(ang) * 20, cy + math.sin(ang) * 20),
             (cx + math.cos(ang) * (r_outer + 36), cy + math.sin(ang) * (r_outer + 36))],
            fill=(240, 235, 220, 75),
            width=2,
        )
    d.ellipse([cx - r_outer, cy - r_outer, cx + r_outer, cy + r_outer], outline=(235, 224, 198, 170), width=4)
    d.ellipse([cx - r_inner, cy - r_inner, cx + r_inner, cy + r_inner], outline=(235, 224, 198, 130), width=2)

    for i in range(8):
        ang = math.radians(i * 45 - 90)
        tip_r = r_outer - 8 if i % 2 == 0 else r_inner - 14
        side_r = 26 if i % 2 == 0 else 18
        tip = (cx + math.cos(ang) * tip_r, cy + math.sin(ang) * tip_r)
        left = (cx + math.cos(ang - 0.35) * side_r, cy + math.sin(ang - 0.35) * side_r)
        right = (cx + math.cos(ang + 0.35) * side_r, cy + math.sin(ang + 0.35) * side_r)
        col_dark = (165, 48, 34, 235) if i == 0 else (72, 48, 30, 215)
        col_light = (242, 220, 172, 235)
        d.polygon([(cx, cy), left, tip], fill=col_dark)
        d.polygon([(cx, cy), tip, right], fill=col_light)
        d.line([left, tip, right], fill=(45, 28, 16, 200), width=2)
    d.ellipse([cx - 14, cy - 14, cx + 14, cy + 14], fill=(224, 180, 92, 255), outline=(65, 40, 22, 255), width=3)

    return Image.alpha_composite(im, ov)


def draw_ornate_border(im: Image.Image) -> Image.Image:
    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    d = ImageDraw.Draw(ov)
    gold_ink = (88, 56, 26, 235)
    gold_accent = (196, 146, 64, 230)

    d.rectangle([50, 50, W - 50, H - 50], outline=gold_ink, width=10)
    d.rectangle([74, 74, W - 74, H - 74], outline=gold_accent, width=4)
    d.rectangle([90, 90, W - 90, H - 90], outline=gold_ink, width=2)

    for cx, cy in [(74, 74), (W - 74, 74), (74, H - 74), (W - 74, H - 74)]:
        d.ellipse([cx - 26, cy - 26, cx + 26, cy + 26], fill=(228, 204, 154, 255), outline=gold_ink, width=5)
        d.ellipse([cx - 11, cy - 11, cx + 11, cy + 11], fill=gold_accent, outline=gold_ink, width=2)

    return Image.alpha_composite(im, ov)


def main():
    im = make_parchment_base()
    im = draw_seas(im)
    im = draw_graticule_and_compass(im)

    med = (39.61, 24.47)
    tabuk = (36.56, 28.38)
    maan = (35.74, 30.20)
    mutah = (35.70, 31.09)
    busra = (36.48, 32.52)

    waypoints = [med, (38.05, 26.4), tabuk, (36.05, 29.35), maan, mutah]
    raw_pts = []
    for i in range(len(waypoints) - 1):
        p0, p1 = waypoints[i], waypoints[i + 1]
        steps = 24
        for s in range(steps):
            u = s / steps
            raw_pts.append((p0[0] * (1 - u) + p1[0] * u, p0[1] * (1 - u) + p1[1] * u))
    raw_pts.append(waypoints[-1])
    route_px_hi = [P(*pt) for pt in raw_pts]
    route_out = [(round(x / 2.0), round(y / 2.0)) for x, y in route_px_hi[::3]]
    if route_out[-1] != (round(P_out(*mutah)[0]), round(P_out(*mutah)[1])):
        route_out.append((round(P_out(*mutah)[0]), round(P_out(*mutah)[1])))

    ov = Image.new("RGBA", (W, H), (0, 0, 0, 0))
    od = ImageDraw.Draw(ov)
    od.line(route_px_hi, fill=(135, 86, 52, 75), width=10)
    b_line = [P(*mutah), P(35.95, 31.75), P(*busra)]
    od.line(b_line, fill=(120, 82, 54, 75), width=6)

    im = Image.alpha_composite(im, ov)
    im = draw_ornate_border(im)

    font_bold = ImageFont.truetype(f"{ROOT}/assets/fonts/NotoKufiArabic-Bold.ttf", 60)
    font_black = ImageFont.truetype(f"{ROOT}/assets/fonts/NotoKufiArabic-Black.ttf", 82)
    font_sea = ImageFont.truetype(f"{ROOT}/assets/fonts/NotoKufiArabic-Bold.ttf", 54)
    font_small = ImageFont.truetype(f"{ROOT}/assets/fonts/NotoKufiArabic-Bold.ttf", 44)

    d = ImageDraw.Draw(im)

    def draw_label(xy, text, font, fill=(46, 24, 14), halo=(234, 214, 174), stroke=10):
        d.text(xy, text, font=font, fill=halo, direction="rtl", language="ar", stroke_width=stroke, stroke_fill=halo)
        d.text(xy, text, font=font, fill=fill, direction="rtl", language="ar")

    def city(lonlat, label, col=(58, 30, 18), side="left", dy=-36, big=False):
        """Place label cleanly relative to dot with zero overlap."""
        x, y = P(*lonlat)
        rr = 28 if big else 18
        if big:
            d.ellipse([x - 46, y - 46, x + 46, y + 46], outline=(164, 42, 30, 200), width=5)
        d.ellipse([x - rr, y - rr, x + rr, y + rr], fill=col, outline=(250, 240, 215), width=6)
        ft = font_black if big else font_bold
        tw = d.textlength(label, font=ft, direction="rtl", language="ar")
        gap = 56 if big else 36
        if side == "left":
            tx = x - tw - gap
        elif side == "right":
            tx = x + gap
        else:  # center below/above
            tx = x - tw / 2
        ty = y + dy
        draw_label((tx, ty), label, ft, fill=(138, 28, 22) if big else (48, 26, 14))

    city(med, "المدينة المنورة", col=(42, 92, 68), side="center", dy=34)
    city(tabuk, "تبوك", side="right", dy=-36)
    city(maan, "معان", side="left", dy=-34)
    city(mutah, "مؤتة", col=(158, 34, 26), big=True, side="left", dy=-54)
    city(busra, "بصرى الشام", side="right", dy=-36)

    # Sea labels
    draw_label(P(36.0, 24.3), "البحر الأحمر", font_sea, fill=(242, 238, 226), halo=(58, 102, 120), stroke=8)
    draw_label(P(33.15, 32.8), "البحر المتوسط", font_sea, fill=(242, 238, 226), halo=(58, 102, 120), stroke=8)
    dsx, dsy = P(35.34, 31.48)
    ds_tw = d.textlength("البحر الميت", font=font_small, direction="rtl", language="ar")
    draw_label((dsx - ds_tw - 24, dsy - 30), "البحر الميت", font_small, fill=(42, 80, 98), halo=(234, 214, 174), stroke=8)

    # North label above compass
    nx, ny = P(34.55, 26.2)
    nw = d.textlength("ش", font=font_small, direction="rtl", language="ar")
    draw_label((nx - nw / 2, ny - 45), "ش", font_small, fill=(155, 40, 30), halo=(238, 228, 204), stroke=6)

    out_im = im.convert("RGB").resize((OUT_W, OUT_H), Image.Resampling.LANCZOS)
    out_path = f"{ROOT}/assets/img/s3.jpg"
    out_im.save(out_path, quality=94)

    route_data = {
        "route": route_out,
        "medina": list(P_out(*med)),
        "tabuk": list(P_out(*tabuk)),
        "maan": list(P_out(*maan)),
        "mutah": list(P_out(*mutah)),
        "busra": list(P_out(*busra)),
    }
    with open(f"{ROOT}/src/route.json", "w") as f:
        json.dump(route_data, f)
    print(f"Saved {out_path} and updated src/route.json ({len(route_out)} points)")


if __name__ == "__main__":
    main()
