# GPS — how a phone finds your position (39.8 s Reel)

Built through the demo-style-explainer-video pipeline (Stage 1 script → Stage 2 build → Stage 3 review).
Deliverable: `gps-720.mp4` — 720×1280, 24 fps, 956 frames, 39.83 s, H.264 + AAC, 5.5 MB.

## Where every claim comes from

Fact ids S1–S8 and their sources are in `SCRIPT.md` § (d). No line is spoken that is not on that table;
the only computed values (67.4 ms, 30 cm/ns, 11 km/day) are marked *verified (computed)* there, with the
arithmetic shown in the same row.

## Real map assets

| file | URL | bbox | marker |
|---|---|---|---|
| `assets/gps-city.png` | `https://www.openstreetmap.org/` (full page, headless Chrome, 1080×1200 CSS @dpr 2) | `2.3463473,48.8561458,2.3474527,48.8569543` | 48.85655, 2.34690 |
| `assets/gps-street.png` | `https://www.openstreetmap.org/export/embed.html` (map only) | same | same |

Both are real OpenStreetMap renders (© OpenStreetMap contributors — the credit is drawn inside every
scene that shows a map). The capture is 81 m wide across 2160 px, so the 4.9 m accuracy circle in
scene 13 is drawn at true ground scale (`MPP = 81/2160`), not eyeballed.

## Build

```
cp projects/gps/{spec.json} .            # 14 beats, fps 24, lead .12, tail .08, rate +30%
cp projects/gps/scenes.js src/scenes.js
python3 tts.py                           # edge-tts, WordBoundary events → out/words.json
python3 make_config.py                   # src/config.js + out/mix.wav
./build.sh 720                           # 6 shards, headless Chrome frames, ffmpeg mux
python3 tools/check.py video_720.mp4 --expect 35,42
```

## Measured result

- duration **39.83 s** (target 35–40), 14 beats, 1.91–5.76 s each
- audio **−16.12 LUFS**, true peak **−1.42 dBTP** (limit −1.0)
- captions: 26 pills, all derived from the TTS word boundaries, **0 overlaps**, every pill clamped
  against the next one's start
- `tools/check.py` → **ALL DETERMINISTIC CHECKS PASS** (no edge ink, no blank frames, caption band
  occupied on every sampled mid-beat frame)

## Review (Stage 3)

Nine of the fourteen beats were inspected frame-by-frame at full size, including every scene with a
chart, a map or a diagram: 1, 2, 4, 7, 10, 11, 12, 13, 14. Two fix rounds were used, the cap set in
the brief:

**Round 1 — scene 7 (trilateration).** The three ranging circles were drawn full-bleed and clipped by
the frame, the three source dots were unlabelled, the "you" marker sat directly on the strokes, and the
`ground` / `impossible` labels were low-contrast and floating off the end of their line. Rebuilt inside
a clipped card at exact trilateration geometry (two circles r 270 with centres 360 apart, third r 241
through the same point): satellites are now satellite glyphs on white discs, the accepted point has a
white halo, the rejected crossing got a real dashed marker, a solid X and a plate behind its label.
The ambiguous "ground" line was removed rather than restyled — it implied an underground solution the
geometry does not actually draw.

**Round 2 — scene 10 (before/after).** The 11 km label was struck through by its own trend line, the
`metres` label was struck through by the flat teal line, the pink area fill was a right-angled block
that encoded nothing, and the footnote read "38 s a day" where the fact is **38 µs a day**. Rebuilt as
two stacked error-vs-time plots on one shared scale, with the value in a callout box in clear space,
an honest area fill under the ramp, and the footnote corrected. Scene 1's note also repeated its own
caption almost word for word and was replaced with the additive line "the receiver solves for it from
the signals".

**Accepted, not fixed:** the orange ring in scene 11 is the travelling marker — it crosses the whole
beat on purpose, so at any single frame it may sit next to a milestone dot. That is motion, not a
layout collision.

## Known limits

- The map is Paris (the OSM viewport used for the assets); the accuracy figure is a generic
  smartphone-under-open-sky claim from GPS.gov, not a measurement at that location — the scene says
  "a phone: 4.9 metres, open sky", which is what the source supports.
- Beat 11 runs 5.76 s (three spelled-out years) — the longest beat; its animation is timed to `D`
  so the timeline marker is still moving throughout.

## Final verified build (polish round, headless Chrome)
- `video_720.mp4` — 38.833 s, 720x1280, 24 fps, AAC 48 kHz mono, integrated loudness -16 LUFS
- sha1 `35830b5550c5f921a45cd745797abb4cb09dcdad`
- voice `en-US-AriaNeural` rate `+30%` tail_keep 0.30; `words.json` + `config.snapshot.js` next to this file are the exact timings of this build
- gates: `tools/check.py` -> ALL DETERMINISTIC CHECKS PASS; `tools/textbox.mjs` + `tools/audit_text.py` -> TEXT AUDIT PASS (real glyph boxes, not an empty sample)
- sheets: `sheet_mid.png` (every beat's midpoint) and `sheet_start.png` (0.15 s after each beat start)
- keeps 80 px frame clearance, 60 px card margins, 71 px clearance between the lowest card line and the caption pill, headline >= 80 px, key numbers >= 150 px
