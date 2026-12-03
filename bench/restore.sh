#!/bin/bash
# Restore an archived project (projects/<name>/) into the live template so a scoped
# fix can be rendered. Usage: ./restore.sh vaccines
# Steps: spec/config/scenes/clean/generic -> live paths, cached TTS mp3 -> audio/voN.wav,
# words.json -> out/, then rebuild config.js + out/mix.wav from the cached assets.
# The archived config.js is the authoritative timing/caption table: if make_config.py
# reproduces it byte-for-byte the rebuild is proven deterministic, otherwise the
# archived one is put back (and that is reported, not hidden).
set -e; cd "$(dirname "$0")"
P="projects/$1"; [ -d "$P" ] || { echo "no such project: $1"; exit 1; }
cp "$P/spec.json" spec.json
cp "$P/config.js" "$P/scenes.js" src/
[ -f "$P/clean.js" ] && cp "$P/clean.js" src/
[ -f "$P/generic.js" ] && cp "$P/generic.js" src/
rm -f audio/vo*.wav out/vo*.mp3 out/words.json
mkdir -p audio out
for f in "$P"/audio/vo*.mp3; do
  n=$(basename "$f" .mp3)
  ffmpeg -v error -y -i "$f" -ar 44100 "audio/$n.wav"
done
cp "$P/words.json" out/words.json
before=$(sha1sum "$P/config.js" | cut -c1-12)
python3 make_config.py >/dev/null
after=$(sha1sum src/config.js | cut -c1-12)
if [ "$before" = "$after" ]; then
  echo "config reproduced exactly ($after)"
else
  echo "config NOT reproduced (archived $before vs rebuilt $after) -> restoring archived copy"
  cp "$P/config.js" src/config.js
fi
echo "restored $1: $(ls audio/*.wav | wc -l) voice clips, $(python3 -c "
import re,json;c=json.loads(re.search(r'=\s*(\{.*\});',open('src/config.js').read(),re.S).group(1));print(len(c['dur']),'scenes',round(sum(c['dur']),2),'s')")"
