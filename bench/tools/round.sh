#!/usr/bin/env bash
# ONE command per round: stage -> voice -> timings -> silence check -> render+mux -> gate
# -> mid-beat sheet -> layout lint -> summary JSON + PERF_LOG line.
#
# Usage:
#   ./tools/round.sh PROJECT [--voice edge|colab] [--regress] [--expect LO,HI]
#   ./tools/round.sh qr                       # edge voice, the default
#   ./tools/round.sh qr --voice colab         # one queue admission, 10-min stall guard,
#                                             # automatic whole-video edge fallback
#   ./tools/round.sh qr --regress             # also run the scene-library regression
#   ./tools/round.sh qr --expect 35,45        # also assert the video length
#
# Everything it prints is measured: each step's wall time is written to
# projects/PROJECT/out/round_summary.json (single JSON) and appended to out/PERF_LOG.jsonl,
# so the next performance audit reads this file instead of reconstructing the night.
# Per-step logs: out/logs/<step>.<project>.log
set -uo pipefail
HERE=$(cd "$(dirname "$0")" && pwd)
BENCH=$(dirname "$HERE")
cd "$BENCH" || exit 2
export PATH="$BENCH/bin:$PATH"

P=""; VOICE="edge"; REGRESS=0; EXPECT=""
while [ $# -gt 0 ]; do
  case "$1" in
    --voice)   VOICE="${2:-edge}"; shift 2 ;;
    --regress) REGRESS=1; shift ;;
    --expect)  EXPECT="${2:-}"; shift 2 ;;
    -h|--help) sed -n '2,16p' "$0" | sed 's/^# \{0,1\}//'; exit 0 ;;
    -*) echo "round.sh: unknown flag $1" >&2; exit 2 ;;
    *)  P="$1"; shift ;;
  esac
done
[ -n "$P" ] || { echo "usage: ./tools/round.sh PROJECT [--voice edge|colab] [--regress]" >&2; exit 2; }
PROJ="$BENCH/projects/$P"
[ -f "$PROJ/spec.json" ] || { echo "round.sh: no $PROJ/spec.json" >&2; exit 2; }
[ -f "$PROJ/scenes.js" ] || { echo "round.sh: no $PROJ/scenes.js" >&2; exit 2; }
case "$VOICE" in edge|colab) ;; *) echo "round.sh: --voice must be edge or colab" >&2; exit 2 ;; esac
mkdir -p out/logs "$PROJ/out"
STEPS="out/.steps.$P.tsv"; : > "$STEPS"
FAILED=""
T_START=$(date +%s)

# ---- per-step timer: every number below is measured, never estimated ----------------
step() {
  local name=$1; shift
  local t0 t1 ms rc log="out/logs/$name.$P.log"
  t0=$(date +%s%N)
  "$@" >"$log" 2>&1; rc=$?
  t1=$(date +%s%N); ms=$(( (t1 - t0) / 1000000 ))
  local st; st=$( [ $rc -eq 0 ] && echo ok || echo "fail:$rc" )
  printf '%s\t%d\t%s\n' "$name" "$ms" "$st" >> "$STEPS"
  printf '  %-11s %7.1fs  %s\n' "$name" "$(awk -v m=$ms 'BEGIN{printf "%.1f", m/1000}')" \
    "$( [ $rc -eq 0 ] && echo ok || echo "FAIL rc=$rc -> $log" )"
  [ $rc -eq 0 ] || FAILED="$FAILED $name"
  return $rc
}

finish() {
  python3 tools/round_report.py --project "$P" --steps "$STEPS" --voice "$VOICE" \
    --json "$PROJ/out/round_summary.json" --perf out/PERF_LOG.jsonl --failed "$FAILED"
  local rc=$?
  local dt=$(( $(date +%s) - T_START ))
  echo "round.sh: wall $((dt / 60))m$((dt % 60))s, failed steps:${FAILED:- none}"
  return $rc
}

stage_files() { cp "$PROJ/spec.json" spec.json && cp "$PROJ/scenes.js" src/scenes.js; }
archive() {
  cp -f video_720.mp4 "$PROJ/video_720.mp4"
  cp -f src/config.js "$PROJ/config.snapshot.js"
  cp -f out/words.json "$PROJ/words.json"
  cp -f out/voice_backends.json out/trim.json out/textboxes.json out/layout_lint.json out/check.json "$PROJ/out/" 2>/dev/null || :
  cp -f "$PROJ/sheet_midbeat.jpg" "$PROJ/out/sheet_midbeat.jpg" 2>/dev/null
  test -s "$PROJ/video_720.mp4"
}

echo "round $P  voice=$VOICE  $(date '+%Y-%m-%d %H:%M:%S')  bench=$BENCH"

# ---- 1. stage the project sources onto the bench -----------------------------------
step stage stage_files || { finish; exit 1; }

# ---- 2. voice: edge-tts, or one Colab admission with a stall guard + fallback ------
if [ "$VOICE" = "colab" ]; then
  export COLAB_STALL="${COLAB_STALL:-600}"
  step voice env VOICE_BACKEND=colab python3 tts.py || { finish; exit 1; }
else
  step voice env VOICE_BACKEND=edge python3 tts.py || { finish; exit 1; }
fi

# ---- 3. timings + mix --------------------------------------------------------------
step config python3 make_config.py || { finish; exit 1; }

# ---- 4. trailing-silence assertion (engine already trims; this proves it) ----------
step trim python3 tools/trim_silence.py --json out/trim.json

# ---- 5. optional scene-library regression -----------------------------------------
if [ "$REGRESS" = "1" ]; then
  step regress node tools/scene_regress.mjs
fi

# ---- 6. render + mux (+ loudnorm, + LUFS) -----------------------------------------
step build ./build.sh 720 || { finish; exit 1; }

# ---- 7. deterministic gate --------------------------------------------------------
if [ -n "$EXPECT" ]; then
  step gate python3 tools/check.py video_720.mp4 --config src/config.js --sheet out/contact.jpg --expect "$EXPECT"
else
  step gate python3 tools/check.py video_720.mp4 --config src/config.js --sheet out/contact.jpg
fi

# ---- 8. 12-frame mid-beat sheet (+ final-state frame while a beat is still moving) --
step sheet python3 tools/sheet.py video_720.mp4 --config src/config.js --out "$PROJ/sheet_midbeat.jpg" --max 12

# ---- 9. layout lint on the drawn glyph boxes --------------------------------------
TIMES=$(python3 tools/beat_times.py --config src/config.js)
step boxes node tools/textbox.mjs out/textboxes.json "$TIMES"
step lint python3 tools/layout_lint.py --boxes out/textboxes.json --json out/layout_lint.json

# ---- 10. archive artifacts back into the project + write the summary ---------------
step archive archive

finish
rc=$?
[ -z "$FAILED" ] && exit 0 || exit 1
