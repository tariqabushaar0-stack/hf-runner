# سد مأرب — build notes

Final artifact: `marib-720.mp4` (720×1280, h264 + aac, 24 fps, 945 frames, 39.40 s,
4,283,570 B, sha1 `0fbd75f926f2aa265e313daeff705860bbc52af2`).

## Pipelines that produced it

1. `cp projects/marib/spec.json spec.json`
2. `cp projects/marib/scenes.js src/scenes.js`
3. `VOICE=ar-JO-TaimNeural RATE=+23% TAIL_KEEP=0.30 python3 tts.py`
4. `python3 make_config.py`
5. `PATH="$PWD/bin:$PATH" ./build.sh 720` — last run: render 16 s (6 shards), mux 12 s,
   **TOTAL 28 s**; a cold run of the same config cost 47 s.

## Gates (all re-run on the final file, not on an earlier build)

- `python3 tools/check.py video_720.mp4` → `ALL DETERMINISTIC CHECKS PASS`
- `node tools/textbox.mjs out/tb_marib.json` → 42 samples, 325 boxes
- `python3 tools/audit_text.py out/tb_marib.json` → `TEXT AUDIT PASS` (0 overlaps,
  0 clipping, RTL resolved on all Arabic pills)
- `tools/fontcheck.mjs` → `Baloo coverage=true shaped=true`, `Lalezar coverage=true shaped=true`

## Fix rounds (two, the ceiling)

**Round 1** — map scene: the OSM tile stopped short of the card edge and the baked-in
attribution was duplicated under the browser chrome; fixed by cropping the bottom 48 rows
of the capture (`assets/marib-map.png`) and by clamping the map camera with `mapcam()`
so the tile never slides off the card. Scene 3 (then a pile of dots that read as towers
on a sand heap) redrawn. Three text collisions removed.

**Round 2** — scene 3 redrawn a second time: it now reads as an elevation from downstream
(rock abutments, hatched earth body, crest bar, two stone intakes with masonry courses
cut into the abutments, blue sluice openings at their feet, reservoir visible as a strip
of water behind the crest). Scene 4: unit `م` was stranded far from the counter, now sits
32 px off it on the same baseline; the cross-section grew to 700 px, gained hatch lines
and two-headed dimension arrows.

## Below the reference bar — honest list

1. **Scene 3 keeps ~200 px of empty card above the reservoir line.** Content starts at
   y≈580 in a card that starts at y=372. Round 2 shrank the dead space but did not remove it.
2. **Scene 3's water strip is only ~93 px tall** (y 600–693). It reads as a band of water,
   not as a reservoir with volume.
3. **Rock and earth are close in value** (rock `#cfc5b4`, sand fill ≈ `#bba891`); the hatch
   and the labels carry the distinction, not the colour.
4. **Scene 4's caption makes a claim the drawing can only justify at one size.** "1 m on
   both axes" is true of the geometry (700 px / 100 m = 7 px/m; 15 m × 7 = 105 px) but the
   trapezoid is on screen for ~1.5 s, too short to check.
5. **Scene 13 (the leak) is the thinnest scene in the cut** — 5 text objects, one depth
   marker `٣٠–٥٠ م`, no section drawing of the alluvium it talks about.
6. **Vision QA was not available for the final pass** — `vision_analyze` timed out on
   every frame after the second fix round. The final pass therefore rests on
   `check.py`, `audit_text.py`, pixel probes (water confined to x 236–844, crest bar at
   y 690, body fill 187,168,145 from y 700 to 1120) and the text-box audit of all 14
   scenes. Two pairs (scenes 1–2, 3–4 before round 2) did get a visual read.
7. **2015 airstrike damage is not in the cut.** It is sourced and true, but the reel ends on
   the UNESCO listing and a strike would have needed a thirteenth proof beat.

## Assets

- `assets/marib-wide.png` — raw OSM tall-tile capture, 2160×2400, kept as evidence.
- `assets/marib-map.png` — 2160×2352 presentation copy (bottom 48 rows cropped to drop the
  baked-in attribution that the browser chrome re-prints).

## Final verified build (polish round, headless Chrome)
- `video_720.mp4` — 39.167 s, 720x1280, 24 fps, AAC 48 kHz mono, integrated loudness -16 LUFS
- sha1 `51e2ef7fbf9399fdbdd19baa324885bf2d79bb49`
- voice `ar-JO-TaimNeural` rate `+23%` tail_keep 0.30; `words.json` + `config.snapshot.js` next to this file are the exact timings of this build
- gates: `tools/check.py` -> ALL DETERMINISTIC CHECKS PASS; `tools/textbox.mjs` + `tools/audit_text.py` -> TEXT AUDIT PASS (real glyph boxes, not an empty sample)
- sheets: `sheet_mid.png` (every beat's midpoint) and `sheet_start.png` (0.15 s after each beat start)
- keeps 80 px frame clearance, 60 px card margins, 71 px clearance between the lowest card line and the caption pill, headline >= 80 px, key numbers >= 150 px
