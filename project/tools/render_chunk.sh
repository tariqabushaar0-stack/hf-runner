#!/bin/bash
# usage: tools/render_chunk.sh N   (renders 11-second chunk N, 0-based, to renders/chunks/cNN.mp4 at 24 fps)
# Used because one long render exceeded the sandbox's per-command time limit. Concatenate with tools/finish.sh
cd "$(dirname "$0")/.." ; N=$1; S=$((N*11)); E=$((S+11))
rm -f /home/sandbox/.cache/hyperframes/locks/render.lock*
npx --yes hyperframes@0.9.106 render --start $S --end $E -o renders/chunks/c$(printf %02d $N).mp4 --fps 24 --crf 22 --quiet 2>&1 | grep -v WARN | tail -2
ls -la renders/chunks/c$(printf %02d $N).mp4
