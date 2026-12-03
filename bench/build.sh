#!/bin/bash
# Usage: ./build.sh [720|1080]   (default 720). Run from this folder.
#   SHARDS=n      parallel Chrome shards (default: cores-2, capped at 6; each Chrome is ~250 MB)
#   ROUND_SECS=n  per-round time cap per shard (default 600)
#   SCENES=2,4    render only those scenes (1-based) — targeted fix pass; run all once at the end
# Resumable: frames already on disk are skipped, so a killed run continues where it stopped.
set -e; cd "$(dirname "$0")"; export PATH="$PWD/bin:$PATH"  # ./bin/google-chrome wrapper, no system Chrome
Q=${1:-720}; DSF=$(python3 -c "print($Q/1080)"); export DSF
T_ALL=$(date +%s); FR=frames$Q
read -r N FPS <<<"$(python3 -c "
import json,re;c=json.loads(re.search(r'=\s*(\{.*\});',open('src/config.js').read(),re.S).group(1))
print(round(sum(c['dur'])*c['fps']), c['fps'])")"
CORES=$(nproc); DEF=$(( CORES>3 ? CORES-2 : 1 )); [ "$DEF" -gt 6 ] && DEF=6
SH=${SHARDS:-$DEF}
# cache validity, two levels:
#   config.js changed (timings/TTS) -> every frame is suspect, wipe the cache
#   scenes.js changed              -> only the frames of the changed scene are dropped
CFGHS=$(sha1sum src/config.js | cut -c1-12)
if [ -f $FR/.cfg ] && [ "$(cat $FR/.cfg)" != "$CFGHS" ]; then echo "config changed -> clearing $FR"; rm -rf $FR; fi
mkdir -p $FR out/logs; echo $CFGHS > $FR/.cfg
python3 tools/frames_stale.py --frames $FR
T_R=$(date +%s); MODE="all"; [ -n "$SCENES" ] && MODE="scenes:$SCENES"
# A shard killed mid-write leaves a truncated PNG, and ffmpeg's image demuxer
# stops dead at it (short video, no error). Validate after every pass and
# re-render only what is actually missing, so one invocation always finishes.
for pass in 1 2 3; do
  for k in $(seq 0 $((SH-1))); do timeout ${ROUND_SECS:-600} node render.mjs $FR $MODE $k/$SH > out/logs/shard$k.log 2>&1 & done; wait || true
  python3 tools/frames_valid.py $FR | sed 's/^/  /'
  have=$(ls $FR/*.png 2>/dev/null | wc -l); [ "$have" -ge "$N" ] && break
  echo "  pass $pass incomplete ($have/$N) - re-rendering the gaps"
done
R_SECS=$(( $(date +%s) - T_R ))
grep -h '^frames' out/logs/shard*.log 2>/dev/null | sed 's/^/  /' || true
echo "render ${R_SECS}s shards=$SH frames $have/$N"
if [ "$have" -lt "$N" ]; then echo "NOT DONE - run ./build.sh $Q again"; exit 0; fi
T_M=$(date +%s)
LN=$(ffmpeg -hide_banner -i out/mix.wav -af loudnorm=I=-16:TP=-1.5:LRA=11:print_format=json -f null - 2>&1 \
  | python3 -c "
import sys,json,re
s=sys.stdin.read(); j=json.loads(re.search(r'\{[^}]*input_i[^}]*\}', s, re.S).group(0))
print(f\"loudnorm=I=-16:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,aresample=48000\")")
# two-pass loudnorm: speech lands at -16 LUFS / -1.5 dBTP so the reel is not quiet in a feed
ffmpeg -v error -y -framerate $FPS -start_number 0 -i $FR/f%05d.png -i out/mix.wav -af "$LN" \
  -c:v libx264 -preset fast -crf 19 -pix_fmt yuv420p -c:a aac -b:a 192k -shortest video_$Q.mp4
echo "mux $(( $(date +%s) - T_M ))s  TOTAL $(( $(date +%s) - T_ALL ))s"
echo "DONE video_$Q.mp4"
