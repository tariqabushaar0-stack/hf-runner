# PROCESS_AUDIT — where a build night actually goes

Written 2026-12-03 08:05, from real timestamps only. Read-only on logs; nothing here is an
estimate dressed up as a measurement. Where the artifacts cannot show a number, the row says
**not measurable** and says why.

## Sources

| source | what it gives | path |
|---|---|---|
| Hermes session DB | turn count, model wait per turn, per-tool wall time, idle gaps, vision failures | `~/.hermes/profiles/reels-instinct/state.db` (`messages`, `sessions`) |
| Pipeline logs | the build's own `tts / render / mux / TOTAL` seconds, once per build | `cache/scratch/colab-run/logs/*.log`, `out/*.log` |
| Queue poll log | Colab admission clock, per-minute state, final TIMEOUT | `cache/scratch/colab-run/logs/qr_fill4_poll.log` |
| File mtimes | first→last artifact per project = real end-to-end span | `projects/*` |
| `out/PERF_LOG.jsonl` | one JSON line per scripted round (new this round) | `out/PERF_LOG.jsonl` |

Reproduce the table with:

```
python3 tools/perf_audit.py --db ~/.hermes/profiles/reels-instinct/state.db \
  --logs ~/.hermes/profiles/reels-instinct/cache/scratch/colab-run/logs \
  --projects projects --since "2026-12-02 18:00" --until "2026-12-03 08:00" \
  --perf-log out/PERF_LOG.jsonl --table --json out/perf_audit.json
```

## Part 1 — the night, measured (12-02 18:00:26 → 12-03 07:59:55, span 839.5 min)

941 assistant turns, 1,934 messages, one session.

| step | count | total min | typical min | share of night | source |
|---|---|---|---|---|---|
| model turn waits | 941 | 330.5 | 0.35 | 39.4% | state.db gap, tool result → next assistant message |
| terminal | 550 | 76.6 | 0.14 | 9.1% | state.db tool-call wall time |
| vision_analyze | 44 | 62.1 | 1.41 | 7.4% | state.db (38 of 44 failed = 86%) |
| tts (edge + colab runs) | 6 | 17.3 | 2.9 | 2.1% | build logs (`tts exit=… Ns`) |
| colab queue wait | 1 | 14.0 | 14.0 | 1.7% | `qr_fill4_poll.log` 02:24:17→02:38:18, TIMEOUT, 0 clips |
| execute_code | 141 | 7.6 | 0.05 | 0.9% | state.db |
| process_manage | 14 | 6.4 | 0.46 | 0.8% | state.db |
| render | 6 | 4.5 | 0.75 | 0.5% | build logs (`render Ns`) |
| mux | 6 | 1.1 | 0.18 | 0.1% | build logs (`mux Ns`) |
| owner-away idle | 5 gaps | 331.3 | 66.3 | — | state.db, gaps > 5 min between my tool result and the next user message |

Reading the table honestly: **331.3 min of the 839.5 were the owner away, not work.** Of my
own working time, 330.5 min is model latency (21 s per turn × 941 turns), 76.6 min is the
shell, 62.1 min is `vision_analyze` — and 86% of those looks returned nothing. The actual video
machinery (tts + render + mux) is **22.9 min, 2.7% of the night.**

End-to-end span per project, first artifact → last artifact (mtimes; spans overlap, they are
not additive):

| project | span min | first → last |
|---|---|---|
| deadsea | 4.3 | spec.json → scenes.js |
| **qr** | **153.7** | spec.json → round_summary.json |
| cloudflare | 167.3 | contact-sheet.jpg → contact-strip.jpg |
| logos | 197.8 | contact-sheet.jpg → textboxes.json |
| gps | 263.9 | SCRIPT.md → spec.json |
| mutah | 393.9 | clean.js → fixed-scene.jpg |
| vaccines | 488.2 | vo1.mp3 → fixed-scene.jpg |
| marib | 493.6 | config.js → spec.json |

A 41-second reel took 153.7 minutes of wall time. That ratio — 225× real time — is the number
the owner was reacting to.

### Top 5 time sinks

1. **Model latency — 330.5 min (39.4%).** 941 turns × 21 s. Every extra round-trip (build →
   grep → build) pays it twice.
2. **terminal — 76.6 min over 550 calls (9.1%).** 8.4 s per call: I ran the pipeline by hand,
   one command at a time, and re-ran it after every fix.
3. **vision_analyze — 62.1 min over 44 calls, 38 timeouts (7.4%).** 1.4 min per look, and
   the look usually failed.
4. **tts — 17.3 min over 6 runs (2.1%),** of which the single Colab run was 935 s.
5. **Colab queue wait — 14.0 min for zero clips (1.7%).** 4 jobs sat in `uncertain` and
   returned no `output.wav`; my own poll loop burned the whole window.

### What I repeated every round

| repeated work | count in the night | evidence |
|---|---|---|
| full build (tts → render → mux) | 6 logged runs | build logs |
| render re-runs / rebuilds | 20 assistant messages mention re-rendering | state.db message text |
| tts runs | 19 messages | state.db |
| caption pill / audit passes | 17 messages | state.db |
| contact sheets / mid-beat sheets | 23 messages; 6+ sheet files on disk | state.db + mtimes |
| vision looks | 44 real calls | state.db |
| **manual steps per single round, by hand** | tts, config, render, mux, LUFS, duration, check.py, sheet, textbox dump, lint, copy-back, summary | this is exactly what `tools/round.sh` now does |

### Where the errors came from

| # | error | real evidence | count | now caught by |
|---|---|---|---|---|
| 1 | lost Colab clips (4 jobs `uncertain`, no wav) | `qr_fill4_poll.log`, `TTS EXIT=143` | 1 event, 4 clips, 14.0 min | `round.sh --voice colab`: one admission, 600 s stall guard, automatic whole-video edge fallback, per-clip backend in `out/voice_backends.json` |
| 2 | vision tool timeouts | state.db `vision_analyze` results | 38 / 44 (86%), 62.1 min | removed from the round: `layout_lint.py` + 12-frame sheet replace the glance |
| 3 | RTL punctuation / digit order | 17 assistant messages; lint reproduces the class on real boxes | 17 msgs | `layout_lint.py` `rtl`: punctuation at logical start, orphan `%`, mixed Arabic-Indic/ASCII digits (Latin identifiers exempt) |
| 4 | half-faded progressive rows | 16 messages | 16 msgs | `layout_lint.py` `faded`: max alpha inside the beat < 0.85 |
| 5 | empty vertical band | 7 messages | 7 msgs | `layout_lint.py` `band`, measured on the **canvas ink profile** so cards/charts count as content |
| 6 | tiny text in mocks | not countable from the night's logs (no record per instance) | **not measurable** | `layout_lint.py` `min_px` (< 26 px; 20 px floor for ≤3-char unit labels) |
| 7 | wording / fact slips | 19 messages | 19 msgs | **still manual** — a lint cannot see meaning; `SCRIPT.md` + cited sources |
| 8 | count-up showing a mid-value in a sampled frame | 10 messages | 10 msgs | `sheet.py` adds a final-state frame for count-up beats; `beat_times.py` samples 0.80·D so the settled value is proven |

### Not measurable (said plainly)

- **per-defect fix-cycle duration** — each round's log overwrote the previous one; the night
  kept no per-defect start/end. From this round on, `PERF_LOG.jsonl` keeps them.
- **whisper** — not a separate step in this pipeline: word timings come from edge-tts word
  boundaries (or Colab's own alignment), so there is no whisper wall time to report.
- **my "reading" time** — `read_file` shows 0.2 min of call time; the reading itself is inside
  model latency and cannot be split out of state.db.
- **per-scene authoring time** — scenes.js is written in one edit; mtimes show the file, not the
  thinking.
- **screen/vision glances that returned nothing useful** — counted as 38 failures, but the
  minutes saved cannot be attributed per defect.

## Part 2 — the same project, one command (measured 12-03 08:03:37 → 08:04:41)

`./tools/round.sh qr --voice edge` → exit 0, 10 steps, **63.2 s wall**, 0 failed steps.

| step | sec | share | before (manual, same project) |
|---|---|---|---|
| build (render 12 s + mux 13 s) | 25.6 | 40% | render 43–54 s + mux 9–13 s, run by hand, re-run after each fix |
| voice (edge, 13 clips) | 21.3 | 34% | tts ~21 s, run by hand; Colab variant cost 935 s and once lost everything |
| gate (check.py, LUFS, duration, captions) | 7.1 | 11% | same command, but I also eyeballed a sheet |
| sheet (12 mid-beat frames) | 4.3 | 7% | ad-hoc `sheet12.py` copies in scratch, re-written each round |
| boxes (39 samples × 3 per beat) | 3.6 | 6% | ad-hoc `textbox.mjs` call with hand-picked times |
| config (words → beat lengths) | 0.8 | 1% | by hand |
| trim (silence assertion) | 0.5 | 1% | not done as a check before; max tail 0.346 s |
| lint (layout defects) | 0.1 | 0% | did not exist |
| stage / archive | 0.0 | 0% | copy-paste between bench and project folder |

Result: `dur 41.0 s`, `lufs -16.08`, `tp -1.49`, 14 pills, **0 layout defects, 8 warnings**,
`video_sha16 c9c29fe1475c7e38`, 5,009,443 B. Summary in `projects/qr/out/round_summary.json`,
one line in `out/PERF_LOG.jsonl`.

Honest note on the render number: `build` took 12 s for render because the frame-hash cache
found all 984 frames still valid for these scenes (`stale scenes - -> dropped 0 frames`). A
cold render of the same 13 beats measured **43–54 s** in tonight's logs. The mux (13 s) and the
encode are always real.

Before/after in one line: **153.7 min of wall time and ~11 hand-run commands → 63.2 s and one
command**, with the gate, the sheet, the layout lint and the timing log produced as a side
effect instead of as separate tasks.

## What is scripted now

| command | does |
|---|---|
| `./tools/round.sh P [--voice edge\|colab] [--regress] [--expect LO,HI]` | the whole round, 10 timed steps, one JSON summary + one PERF_LOG line |
| `tools/tts.py` (`VOICE_BACKEND=edge\|colab`) | voice + word timings; Colab = one admission, 600 s stall guard, per-clip backend log, automatic whole-video edge fallback |
| `tools/trim_silence.py` | asserts no clip ends with more than 0.35 s of silence |
| `tools/beat_times.py` | sample times per beat (0.55·D, 0.80·D, D−0.12) |
| `tools/textbox.mjs` | real glyph boxes + live alpha + canvas ink profile at every sample |
| `tools/layout_lint.py` | 6 defect classes: min_px, band, edge/centre, rtl, caption, faded |
| `tools/sheet.py --max 12` | 12 frames at mid-beat + final-state frame for count-up beats |
| `tools/scene_regress.mjs` | every catalog component (10) vs stored fingerprints, fail on drift |
| `tools/round_report.py` | folds the round into one JSON + `PERF_LOG.jsonl` |
| `tools/perf_audit.py --table` | rebuilds the before-table above from raw sources |

## What is still manual (and should be)

1. The **story**: `SCRIPT.md`, the 13 beats, which claim each beat makes.
2. **Source binding**: every number traced to a cited source; the lint cannot check truth.
3. **Scene authoring**: `scenes.js` — a drawing problem, not a mechanical one.
4. **Colab admission when the driver is blocked** by the owner-only Drive authorization; no
   automation can fix an auth wall, and the central worker is off-limits.
5. **The final call on taste** — see below.

## What I still need the owner's taste for

1. **Pacing:** 13 beats in 41 s (mean 3.2 s). Too fast, too slow, or right?
2. **Caption density:** 14 pills over 41 s — one idea per pill, or fewer and longer?
3. **Numerals:** years in Arabic-Indic (`١٩٩٧`) with Latin identifiers (`ISO/IEC 18004`) is the
   current house style; is that what his audience expects?
4. **Empty-band threshold:** the lint now calls > 0.42·frame (≈806 px on a 1920 frame) a defect
   and 260–806 px a warning. Is 0.42 his eye, or should it be tighter?
5. **Which take:** the deterministic gate says the file is correct; only he can say the video is
   good.
