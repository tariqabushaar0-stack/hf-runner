# STATE — project `ozone` («الثقبُ الذي أصلحناه»)

_Last written: 2026-12-03 09:2x (pre-restart checkpoint). Topic: ozone layer / Montreal
Protocol. Target: ~25 beats × ~2.4 s ≈ 60 s._

## Done (on disk, verified)

| Item | Path | Check |
|---|---|---|
| Script + fact table + sources | `projects/ozone/SCRIPT.md` (13,366 B) | every number bound to a fetched URL, listed at the end |
| Render spec | `projects/ozone/spec.json` (3,273 B) | `json.load` OK — 25 scenes, `rate "+26%"`, `tts.voice ar-JO-TaimNeural` |
| Scene code | `projects/ozone/scenes.js` (38,436 B, 835 lines) | `node --check` **SYNTAX_OK**; 25 × `SCENES.push`; helpers `card/chip/rr/T/tw_/E/seg/lerp/clamp/rise/pop/icX` all exist in `src/clean.js`; `U.statCards/progressiveCards/mapCard/badge` and `M.countUp/dashedArrow` exist |

Component mix (deliberately wider than the QR cut): `statCards` ×5 (2-up, 1-up, 3-up,
2-up, 2-up), `progressiveCards`, `mapCard`, `uiList`-free zones, plus 15 hand-drawn
diagrams (coins, altitude column, sun/UV, UV bars, Cl ingestion grid, ascent,
season ring, 100-tile grid, five-block stack, HFC grid, healing arc, closing card).

## Not done yet

- `config.js` is **generated** by `round.sh` (step 1, `tools/make_config.py`) — nothing to save.
- No render has run: no `projects/ozone/out/`, no `video_720.mp4`, no `sheet_midbeat.jpg`.
- No lint, no frames inspected, no `PERF_LOG.jsonl` line for `ozone`.

## Next command (exactly this)

```bash
cd /home/tariq/.hermes/profiles/reels-instinct/demo-template
export PATH="$PWD/bin:$PATH"
./tools/round.sh ozone --voice edge --expect 55,68
```

Then: read `projects/ozone/out/round_summary.json`, `out/layout_lint.json`;
open `projects/ozone/sheet_midbeat.jpg` and inspect all 12 frames; fix defects in at
most 2 further rounds.

## Open risks to check on the first render

1. **Duration** — 25 beats at `+26%`; if `--expect 55,68` fails, adjust `rate` in
   `spec.json` (±4 %), never the script's facts.
2. **Duplicate-title beats** — beats 1/2/5/6 all open with a big number; watch the sheet
   for monotony and re-caption if needed.
3. **`uiList` avoided on purpose** — its rows are 23 px, under the lint's 26 px floor.
4. Beat 17 shows direction only («أكبر → أصغر»), not a series: no fetched page gives
   hole area by year.
5. Skipped: 1974 Molina–Rowland date (not on the fetched Nobel page) and any
   "UV-A half blocked" claim (NASA and EPA disagree).
