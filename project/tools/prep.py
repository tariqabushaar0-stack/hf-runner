#!/usr/bin/env python3
"""TEMPLATE PREP — materializes a film job from its ONE authoring table.

Run from a film's project dir (tools/prep.py, beside build.py) BEFORE the
produce driver starts. Reads <project>/scenes.json and writes:

  src/narration_tts.json   {"1": narration, ...}   (voice input — WITH tashkeel)
  src/subtitles.json       {"1": bare text, ...}   (builder input — the
                                                    narration STRIPPED of
                                                    tashkeel for display,
                                                    owner order 2026-12-03;
                                                    scene "subtitle" field
                                                    overrides when present)
  ../job.json              driver options + prompts[] from the table

Guards (fail closed, before anything is written):
  * every scene must carry "narration" and "prompt";
  * constitution rule 28: any vocal-reaction tag in a narration
    ([sigh], [laughter], [confirmation-*], [question-*], [surprise-*],
    [dissatisfaction-*]) ABORTS the prep — tags are banned, always.
"""
import json
import os
import re
import sys
import unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
TABLE = json.load(open(f"{ROOT}/scenes.json"))
SCENES = TABLE["scenes"]

TAG_RE = re.compile(
    r"\[\s*(sigh|laughter|confirmation|question|surprise|dissatisfaction)[^\]]*\]",
    re.IGNORECASE,
)

for idx, sc in enumerate(SCENES, start=1):
    for field in ("narration", "prompt", "title"):
        if not sc.get(field):
            sys.exit(f"PREP ABORT: scene {idx} is missing '{field}' in scenes.json")
    m = TAG_RE.search(sc["narration"])
    if m:
        sys.exit(
            f"PREP ABORT: scene {idx} narration carries banned vocal tag "
            f"{m.group(0)!r} (constitution rule 28)"
        )

def strip_tashkeel(text: str) -> str:
    """Remove combining marks (tashkeel) and tatweel for on-screen display."""
    return "".join(
        ch for ch in text
        if unicodedata.category(ch) != "Mn" and ch != "ـ"
    )


narr = {str(i): sc["narration"] for i, sc in enumerate(SCENES, start=1)}
subs = {
    str(i): sc.get("subtitle") or strip_tashkeel(sc["narration"])
    for i, sc in enumerate(SCENES, start=1)
}
os.makedirs(f"{ROOT}/src", exist_ok=True)
json.dump(narr, open(f"{ROOT}/src/narration_tts.json", "w"), ensure_ascii=False, indent=2)
json.dump(subs, open(f"{ROOT}/src/subtitles.json", "w"), ensure_ascii=False, indent=2)

job_in = TABLE.get("job", {})
job = {
    "project": "project",
    "voiceEngine": job_in.get("voiceEngine", "colab"),
    "voiceId": job_in.get("voiceId", "andrew_ar_v1"),
    "voiceLang": job_in.get("voiceLang", "ar"),
    "targetSeconds": job_in.get("targetSeconds", 200),
    "music": job_in.get("music", True),
    "fps": job_in.get("fps", 30),
    "renderVia": job_in.get("renderVia", "github"),
    "renderOut": job_in.get("renderOut", f"render/{TABLE['serial']}.mp4"),
    "era": TABLE.get("era") or job_in.get("era", ""),
    "prompts": [sc["prompt"] for sc in SCENES],
}
json.dump(job, open(f"{ROOT}/../job.json", "w"), ensure_ascii=False, indent=2)
print(f"Prep OK: {len(SCENES)} scenes -> narration_tts.json, subtitles.json, ../job.json")
