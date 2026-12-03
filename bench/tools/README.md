# tools/ — one command per round, every number measured

Everything here is deterministic, takes a single command, and writes a machine-readable
record. Nothing in this folder decides whether a video is *good* — that stays a human call.

Run everything from the template root (`demo-template/`), with the bundled Chrome on PATH:

```bash
export PATH="$PWD/bin:$PATH"
```

## The one command

```bash
./tools/round.sh qr                      # edge voice (default)
./tools/round.sh qr --voice colab        # one Colab admission, 600 s stall guard, auto fallback
./tools/round.sh qr --regress            # also run the scene-library regression
./tools/round.sh qr --expect 35,45       # also assert the video length
```

`round.sh` runs, in order, and times each step:

| step | what it does |
|---|---|
| `stage` | copies `projects/P/spec.json` and `projects/P/scenes.js` onto the bench |
| `voice` | `tts.py` → `audio/voN.wav` + `out/words.json` (edge, or Colab with fallback) |
| `config` | `make_config.py` → `src/config.js` + `out/mix.wav` |
| `trim` | `trim_silence.py` → asserts no clip ends with more than 0.35 s of silence |
| `regress` | *(with `--regress`)* `scene_regress.mjs` → catalog drift check |
| `build` | `build.sh 720` → render (sharded) + mux + loudnorm |
| `gate` | `check.py` → format, LUFS, true peak, captions, frame ink; exit 0 = pass |
| `sheet` | 12 frames at mid-beat (+ final-state frame for count-up beats) → `projects/P/sheet_midbeat.jpg` |
| `boxes` | `textbox.mjs` → real glyph boxes + live alpha + canvas ink profile |
| `lint` | `layout_lint.py` → 6 defect classes |
| `archive` | copies video, config, words, check/lint/trim JSON back into `projects/P/` |

Outputs per round:
- `projects/P/out/round_summary.json` — single JSON: every step's seconds, voice backend used,
  gate numbers, artifact sizes and sha, failed steps.
- `out/PERF_LOG.jsonl` — one compact line per round, appended. The next audit reads this.
- `out/logs/<step>.<project>.log` — the raw log of each step, kept as evidence.
- exit code 0 only when no step failed (the lint is non-blocking by design, see below).

## The tools, one by one

### `tts.py` — narration with real word timings
```bash
VOICE_BACKEND=edge  python3 tts.py        # default: edge-tts, keyless, ~21 s for 13 clips
VOICE_BACKEND=colab python3 tts.py        # Colab GPU voice
```
Writes `audio/voN.wav`, `out/words.json`, and `out/voice_backends.json`
(`{requested, used, fallback, clips:[{clip, backend, job_id, dur}]}`) so every clip's backend
is on record.

Colab behaviour (`voice_colab.py`): all clips are enqueued in **one** admission, one poll loop
with a **600 s stall guard** (`COLAB_STALL`, default 10 min). If the batch stalls, is refused or
is blocked on authorization, the driver falls back to **whole-video edge** for every clip that
did not come back and says so in `voice_backends.json`. No manual polling.

### `trim_silence.py` — silence assertion, not a re-trim
```bash
python3 tools/trim_silence.py --json out/trim.json          # assert (default)
python3 tools/trim_silence.py --max 0.35 --fix              # only for a broken-backend clip
```
The engine already trims (edge `TAIL_KEEP=0.30`, Colab `squeeze(keep=0.35)`) and beat lengths
are derived from those exact wav durations — re-cutting silently desyncs every caption pill. So
the default mode measures and fails loudly. Exit 0 = all under the limit.

### `beat_times.py` — where to sample each beat
```bash
python3 tools/beat_times.py --config src/config.js [--fracs 0.55,0.80] [--tail 0.12]
```
Prints absolute seconds (comma-separated): 0.55·D = mid-beat, 0.80·D = settled (entrance done,
exit not started), D−0.12 = inside the exit fade.

### `textbox.mjs` — what was actually drawn
```bash
node tools/textbox.mjs out/textboxes.json "$(python3 tools/beat_times.py --config src/config.js)"
```
Opens `index.html` in headless Chrome, hooks `fillText`/`strokeText`, and records per sample:
each string's real ink box, px size, alignment, and the **live `ctx.globalAlpha`**, plus a
row-by-row **ink profile of the canvas**. The ink profile is what lets the band check tell a
real layout hole from a card, chart or mock that the text boxes cannot see.

### `layout_lint.py` — the eyeball checklist, mechanised
```bash
python3 tools/layout_lint.py --boxes out/textboxes.json --json out/layout_lint.json
```
| class | catches |
|---|---|
| `min_px` | text too small to read (< 26 px; 20 px floor for ≤3-char unit labels) |
| `band` | empty vertical strip inside the content area, measured on canvas ink (defect > 0.42·H ≈ 806 px, warning > 260 px) |
| `edge` | ink crossing the safe margin — the real "content not centred" check |
| `centre` | centre-aligned string off the frame centre — **warning only**, because a label centred inside its own card is correct and a lint cannot see the card |
| `rtl` | punctuation at the logical start, `%` with no number before it, mixed Arabic-Indic/ASCII digits (Latin identifiers like `IEC 18004` exempt), mixed `%`/`٪` |
| `caption` | zero-length pill, pill crossing its beat end, two pills overlapping |
| `faded` | a string whose max alpha inside its beat < 0.85 (half-faded progressive row) |

Exit 1 on defects. Deliberately not checked: whether the content is true, or whether the design
is good.

### `sheet.py` — the 12-frame mid-beat sheet
```bash
python3 tools/sheet.py video_720.mp4 --config src/config.js \
  --out projects/qr/sheet_midbeat.jpg --max 12
```
One tile per beat taken at the **middle** of that beat, plus an extra **final-state** tile for
any beat still visibly moving at its own end — so a count-up that lands on 30 % cannot be judged
from a frame that showed 7 %. Frames decode through `$TMPDIR` and are deleted.

### `scene_regress.mjs` — catalog drift check
```bash
node tools/scene_regress.mjs            # compare vs tools/refs/scene_hashes.json, exit 1 on drift
node tools/scene_regress.mjs --update   # rewrite the reference (only for an intended change)
```
Renders one beat per component in `src/lib/catalog.md` (10 components) with the fixed params in
`tools/fixtures/`, fingerprints the frame (sig + pixel + ink), and compares. Any change in
`src/clean.js`, `src/lib/motion.js` or `src/lib/ui.js` moves a pixel and fails here before it
reaches a project. Runs in ~2 s.

### `round_report.py` — fold a round into one JSON
```bash
python3 tools/round_report.py --project qr --steps out/.steps.qr.tsv --voice edge \
  --json projects/qr/out/round_summary.json --perf out/PERF_LOG.jsonl
```
Reads what the round really produced (`out/check.json`, `out/layout_lint.json`,
`out/trim.json`, `out/voice_backends.json`, the build log). A missing artifact becomes `null` —
never a guess.

### `perf_audit.py` — rebuild the audit table from raw sources
```bash
python3 tools/perf_audit.py --db ~/.hermes/profiles/reels-instinct/state.db \
  --logs ~/.hermes/profiles/reels-instinct/cache/scratch/colab-run/logs \
  --projects projects --since "2026-12-02 18:00" --until "2026-12-03 08:00" \
  --perf-log out/PERF_LOG.jsonl --table --json out/perf_audit.json
```
Read-only. Model waits, per-tool wall time, vision failures, idle gaps from `state.db`; step
seconds from the build logs; Colab queue waits from the poll clocks; project spans from mtimes;
scripted rounds from `PERF_LOG.jsonl`. `--table` prints the markdown audit table.

### `check.py` — the deterministic gate (unchanged, still the only hard gate)
```bash
python3 tools/check.py video_720.mp4 --config src/config.js --sheet out/contact.jpg [--expect 35,45]
```
Format, LUFS, true peak, captions, frame ink. Exit 0 only when every hard check passes.

## What a round still does not do

- Write the story (`SCRIPT.md`), the beats (`spec.json`) or the scenes (`scenes.js`).
- Verify a factual claim — the gate checks pixels, a human or a cited source checks meaning.
- Approve the video. The gate says the file is correct; only the owner says it is good.
