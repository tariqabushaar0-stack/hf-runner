---
name: demo-style-explainer-video
description: Make a vertical (1080x1920) Arabic or any-language explainer Reel in a clean product-demo / app-walkthrough style from a topic and a narration script. Use when asked for a short explainer video with UI-card visuals, official logos and synced captions.
---
# Demo-style explainer video

## Theme (do not drift)
Pastel gradient background, white rounded cards with soft shadows, bold rounded font (Baloo Bhaijaan 2 / Lalezar in fonts/), a cursor that clicks, pop/rise animations, slow camera zoom per scene, pill captions at the bottom on speech pauses. Crisp flat icons only. No hand-drawn doodles, no clip art people.

## Hard rules
1. No browser window frame unless the scene shows something from a real website (then use `win(x,y,w,h,'site.com',{chrome:true})`). Everything else is frameless: `card()` or `win(...,{chrome:false})`.
2. Logos: always fetch the real official logo from the web (brand press kit or Wikimedia Commons): `python3 fetch_logo.py <url> assets/name.png`, register in spec.json `logos`. Never draw a brand mark yourself. If only the symbol exists, a text wordmark beside it is acceptable; say so in the flaws note.
3. Facts: research from named sources before writing; no unverified numbers; for historical/religious topics use respectful wording, do not state disputed outcomes or inflated figures as fact. List sources with the script.
4. Narration: 4-12 short clips (about 6-12 s each, 30 s total for a 30 s video). Voice clips come from a TTS you have; name them audio/vo1.wav..voN.wav, one per scene.
5. Deliver with a short honest flaws note (caption alignment is per speech pause, not per word; any reconstructed logo; real total length vs requested).

## Requirements
node 22+ (global WebSocket/fetch), google-chrome (headless), ffmpeg + ffprobe, python3 with Pillow, curl, optionally rsvg-convert for SVG logos. Linux, no GPU needed. ~3 min for a 30 s 720p video on 4 cores; use SHARDS=n env to match cores.

## Workflow
1. Research + write script and sources; get voice clips into audio/.
2. Edit spec.json: one entry per clip. Scene types: `logo`, `counter`, `cards`, `steps` (see src/generic.js; `captions` = texts spoken in that clip, in order). For richer scenes write your own scenes.js using the helpers in src/clean.js (card, T, chip, toast, cursor, pin, icons, pop/rise/seg easing) and swap it for src/generic.js in index.html; examples/cloudflare and examples/mutah show full custom scenes.
3. `python3 make_config.py` -> src/config.js (scene lengths = clip + 0.25 s, captions placed on detected pauses) and out/mix.wav.
4. `./build.sh 720` (or 1080). Resumable: re-run until it prints DONE. Output video_720.mp4 (H.264 CRF 19 + AAC 192k, 48 kHz, 24 fps). The mux step measures `out/mix.wav` and applies two-pass `loudnorm` (I=-16, TP=-1.5, LRA=11), so the delivered file lands near -16 LUFS / -1.5 dBTP instead of the raw voice level. Remember `rm -rf frames<Q>` before a rebuild — build.sh silently reuses frames that are already on disk.
5. Verify: decode ~12 frames from the final mp4 (ffmpeg -ss T -frames:v 1), view them at full size, check overlaps, RTL text, logo shown, no stale text. Fix and re-render only if needed.
6. Deliver the mp4 (WhatsApp limit 16 MB) + flaws note.

## Pitfalls learned
- Canvas alpha must multiply (`ctx.globalAlpha *= a`); assigning it resets the parent and causes stale-text overlap.
- Mixed Arabic+Latin strings need the explicit `rtl` flag per T() call, or they render flipped.
- Preview single frames fast: `DSF=0.667 node render.mjs /tmp/pv 3,6,9` then montage.
- Do not claim facts the sources dispute; keep claims to what all sources support.
