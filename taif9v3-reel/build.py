"""قصص المعارك - build script.
  python build.py --preview 1        # still PNG of scene 1 (no ffmpeg, fast)
  python build.py                    # render all scenes + join -> out/film.mp4 (slow, 1 CPU ~2 min/scene)
Requires: Python 3 + Pillow (with RAQM/HarfBuzz), ffmpeg on PATH (or set FF/FP env vars).
"""
import os, re, subprocess, sys, unicodedata
from PIL import Image, ImageDraw, ImageFont
import config as C
from scenes import SCENES
os.chdir(os.path.dirname(os.path.abspath(__file__)))
FF = os.environ.get("FF", "ffmpeg"); FP = os.environ.get("FP", "ffprobe")
W, H = C.W, C.H
RAQM = ImageFont.Layout.RAQM
def font(p, s): return ImageFont.truetype(p, s, layout_engine=RAQM)
def strip(t): return "".join(c for c in t if unicodedata.category(c) != "Mn" and c != "ـ")
def tw(d, t, f): return d.textlength(t, font=f, direction="rtl", language="ar")
def wrap(d, text, f, maxw):
    lines, cur = [], ""
    for w in text.split():
        t = (cur + " " + w).strip()
        if tw(d, t, f) <= maxw: cur = t
        else: lines.append(cur); cur = w
    if cur: lines.append(cur)
    return lines
def draw_lines(d, lines, f, cx, y, fill, gap, **kw):
    for l in lines:
        d.text((cx - tw(d, l, f) / 2, y), l, font=f, fill=fill, direction="rtl", language="ar", **kw)
        y += f.size + gap
    return y
def rich_line(d, line, f, cx, y, gold):
    words = line.split(); sp = tw(d, " ", f); ws = [tw(d, w, f) for w in words]
    x = cx + (sum(ws) + sp * (len(words) - 1)) / 2
    for w, wd in zip(words, ws):
        x -= wd
        d.text((x, y), w, font=f, fill=C.GOLD if w.strip("،.:؟") in gold else C.WHITE, direction="rtl", language="ar")
        x -= sp
def chunks(d, f, text):
    """Split narration into chunks of at most SUB_MAX_LINES lines, preferring phrase ends (، . : ؟)."""
    maxw = W - 2 * C.SUB_MARGIN
    phrases = [p for p in re.findall(r"[^،.:؟]+[،.:؟]?", text) if p.strip()]
    out, cur = [], ""
    def fits(t): return len(wrap(d, t, f, maxw)) <= C.SUB_MAX_LINES
    for p in phrases:
        p = p.strip(); t = (cur + " " + p).strip()
        if fits(t):
            cur = t
            if p.endswith('؟'): out.append(cur); cur = ''
            continue
        if cur: out.append(cur); cur = ""
        if fits(p): cur = p; continue
        words = p.split(); piece = ""          # phrase too long: split by words
        for w in words:
            t = (piece + " " + w).strip()
            if fits(t): piece = t
            else: out.append(piece); piece = w
        cur = piece
        if p.endswith('؟'): out.append(cur); cur = ''
    if cur: out.append(cur)
    return out
def header_png(sc):
    f_t = font(C.FONT_TITLE, C.SIZE_TITLE); f_l = font(C.FONT_LINE, C.SIZE_LINE); f_d = font(C.FONT_DATE, C.SIZE_DATE)
    h = Image.new("RGBA", (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(h)
    for y in range(C.TOP_GRADIENT_H):
        g.line([(0, y), (W, y)], fill=(0, 0, 0, int(C.TOP_GRADIENT_ALPHA * (1 - y / C.TOP_GRADIENT_H))))
    g.text((W / 2 - tw(g, sc["date"], f_d) / 2, C.DATE_Y), sc["date"], font=f_d, fill=C.GOLD, direction="rtl", language="ar", stroke_width=C.DATE_STROKE, stroke_fill=(0, 0, 0, 255))
    y = draw_lines(g, wrap(g, sc["title"], f_t, W - 160), f_t, W / 2, C.TITLE_Y, C.WHITE, 6, stroke_width=C.TITLE_STROKE, stroke_fill=(0, 0, 0, 255))
    draw_lines(g, [sc["source"]], f_l, W / 2, y + C.LINE_GAP, C.GOLD, 4, stroke_width=C.LINE_STROKE, stroke_fill=(0, 0, 0, 255))
    return h
def bottom_png():
    b = Image.new("RGBA", (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(b)
    for y in range(C.BOTTOM_GRADIENT_START, H):
        g.line([(0, y), (W, y)], fill=(0, 0, 0, int(C.BOTTOM_GRADIENT_ALPHA * ((y - C.BOTTOM_GRADIENT_START) / (H - C.BOTTOM_GRADIENT_START)) ** 1.15)))
    return b
def sub_png(lines, gold):
    f = font(C.FONT_SUB, C.SIZE_SUB); s = Image.new("RGBA", (W, H), (0, 0, 0, 0)); g = ImageDraw.Draw(s)
    th = len(lines) * (f.size + C.SUB_LINE_GAP) - C.SUB_LINE_GAP; y = C.SUB_BOTTOM_EDGE - th
    g.line([(W / 2 - C.ACCENT_LINE_HALF, y - 40), (W / 2 + C.ACCENT_LINE_HALF, y - 40)], fill=C.GOLD, width=4)
    for l in lines: rich_line(g, l, f, W / 2, y, gold); y += f.size + C.SUB_LINE_GAP
    return s
def scene_chunks(sc):
    d = ImageDraw.Draw(Image.new("RGBA", (10, 10))); f = font(C.FONT_SUB, C.SIZE_SUB)
    ch = chunks(d, f, strip(sc["narr"])); return ch, [wrap(d, c, f, W - 2 * C.SUB_MARGIN) for c in ch]
def preview(i):
    sc = SCENES[i - 1]; base = Image.open(C.IMAGE_PATTERN.format(i)).convert("RGBA").resize((W, H))
    ch, lines = scene_chunks(sc)
    out = Image.alpha_composite(Image.alpha_composite(Image.alpha_composite(base, header_png(sc)), bottom_png()), sub_png(lines[0], set(sc["gold"])))
    os.makedirs("out", exist_ok=True); p = f"out/preview-{i:02d}.png"; out.convert("RGB").save(p); print("saved", p, "chunks:", ch)
def dur(f): return float(subprocess.check_output([FP, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).decode())
def render(only=None, concat_only=False):
    os.makedirs("ov", exist_ok=True); os.makedirs("seg", exist_ok=True); bottom_png().save("ov/bottom.png"); segs = []
    for i, sc in enumerate(SCENES, 1):
        if concat_only or (only is not None and i != only): segs.append(f"seg/s{i:02d}.mp4"); continue
        d_a = dur(C.AUDIO_PATTERN.format(i)); D = d_a + C.PAD_END
        header_png(sc).save(f"ov/h{i:02d}.png"); ch, lines = scene_chunks(sc); tot = sum(len(c) for c in ch); t = 0.3
        inputs = ["-loop", "1", "-t", f"{D:.2f}", "-i", C.IMAGE_PATTERN.format(i), "-loop", "1", "-t", f"{D:.2f}", "-i", f"ov/h{i:02d}.png", "-loop", "1", "-t", f"{D:.2f}", "-i", "ov/bottom.png"]
        chain = [f"[0:v]scale={int(W*1.2)}:{int(H*1.2)}:flags=lanczos,zoompan=z='1.0+{C.ZOOM}*on/({int(D*C.FPS)})':x='(iw-iw/zoom)/2':y='(ih-ih/zoom)/2':d=1:s={W}x{H}:fps={C.FPS},format=yuv420p[b]",
                 f"[1:v]format=rgba,fade=t=out:st={C.HEADER_SHOW}:d={C.HEADER_FADE}:alpha=1[hd]", "[b][hd]overlay[c0]", "[c0][2:v]overlay[g0]"]
        last = "g0"
        for j, (c, L) in enumerate(zip(ch, lines)):
            sub_png(L, set(sc["gold"])).save(f"ov/s{i:02d}_{j}.png"); dd = (d_a - 0.1) * len(c) / tot
            inputs += ["-loop", "1", "-t", f"{D:.2f}", "-i", f"ov/s{i:02d}_{j}.png"]
            chain.append(f"[{last}][{j+3}:v]overlay=enable='between(t,{t:.2f},{t+dd:.2f})'[g{j+1}]"); last = f"g{j+1}"; t += dd
        inputs += ["-i", C.AUDIO_PATTERN.format(i)]
        chain += [f"[{last}]fade=t=in:d=0.4,fade=t=out:st={D-0.4:.2f}:d=0.4[v]", f"[{len(ch)+3}:a]adelay=300|300,apad,aformat=sample_rates=44100:channel_layouts=stereo[a]"]
        cmd = [FF, "-y", "-v", "error"] + inputs + ["-filter_complex", ";".join(chain), "-map", "[v]", "-map", "[a]", "-t", f"{D:.2f}", "-c:v", "libx264", "-preset", "veryfast", "-crf", str(C.CRF), "-c:a", "aac", "-b:a", "192k", "-f", "mp4", f"seg/t{i:02d}.mp4"]
        if not os.path.exists(f"seg/s{i:02d}.mp4"): subprocess.check_call(cmd); os.replace(f"seg/t{i:02d}.mp4", f"seg/s{i:02d}.mp4")
        segs.append(f"seg/s{i:02d}.mp4"); print("scene", i, f"{D:.1f}s", flush=True)
    if only is not None: print("done scene", only); return
    open("seg/list.txt", "w").write("".join(f"file '{os.path.abspath(s)}'\n" for s in segs))
    subprocess.check_call([FF, "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", "seg/list.txt", "-c", "copy", "out/film.mp4"]); print("done out/film.mp4")
if __name__ == "__main__":
    if len(sys.argv) > 2 and sys.argv[1] == "--preview": preview(int(sys.argv[2]))
    elif len(sys.argv) > 2 and sys.argv[1] == "--scene": render(only=int(sys.argv[2]))   # one scene -> seg/sNN.mp4 (parallel jobs)
    elif len(sys.argv) > 1 and sys.argv[1] == "--concat": render(concat_only=True)     # stream-copy join of seg/s*.mp4
    else: render()
