# Demo-style video pipeline (standing workflow)
Style: pastel bg, white cards, soft shadows, cursor, captions on speech pauses, vertical 1080x1920 (720p = DSF 0.667).
Rules: browser window frame (win(..., {chrome:true})) ONLY when showing a real website; otherwise frameless cards (win(..., {chrome:false}) or card()).
Logos: always fetch real official ones: python3 fetch_logo.py <official-or-Wikimedia-URL> assets/name.png, then list in spec.json "logos".
Facts: verify from sources first; no unverified numbers; respectful wording for religious/historical topics.
Steps: 1) write script (4-12 clips, sources) -> parent makes voice clips -> audio/vo1..N.wav
2) edit spec.json (scene types: logo, counter, cards, steps; or write custom scenes like examples/*/scenes.js and swap src/generic.js)
3) python3 make_config.py (timings, captions from silence detection, out/mix.wav)
4) ./build.sh 720  (re-run until DONE; resumable, 4 parallel shards, 24 fps)  5) inspect decoded frames, send video_720.mp4 + flaws note.
Known pitfalls: nested alpha must multiply; mixed Arabic+Latin needs rtl flag; verify frames at full res; WhatsApp limit 16 MB.
