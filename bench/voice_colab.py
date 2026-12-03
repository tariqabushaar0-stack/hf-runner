#!/usr/bin/env python3
"""Colab (OmniVoice) narration backend -- PREFERRED voice, edge-tts is the fallback.

Why this file exists: the Colab queue gives better voices but returns no word timings,
so timings are recovered locally with whisper.cpp (word-level segments), long internal
silences are squeezed to keep the demo pace, and the whole video's beats are enqueued
in ONE batch admission so the queue wait is paid once instead of once per beat.

Contract with tts.py: colab_scenes(spec) -> list[scene] (same shape tts.py writes) or
raises ColabUnavailable when the queue cannot deliver every beat; tts.py then falls
back to edge-tts for the whole video so one reel never mixes two voices.

Cache: audio_cache/colab/<voice>/<sha16>.wav (+ .json sidecar, + .words.json) inside the
project folder -- a re-render never enqueues a job it already has audio for.
"""
import hashlib
import json
import math
import shutil
import os
import re
import subprocess
import sys
import time

STUDIO = os.environ.get("STUDIO_CLI", "/home/tariq/Projects/video-colab-production/scripts/studio")
WHISPER = os.environ.get("WHISPER_CLI", "/home/tariq/.local/bin/whisper-cli")
WMODEL = os.environ.get("WHISPER_MODEL", "/home/tariq/.cache/hyperframes/whisper/models/ggml-small.bin")
CENTRAL = os.path.expanduser("~/.local/share/video-studio/control-plane/production/central-voice")
VOICES = {"en": "the_librarian", "ar": "andrew_ar_v1"}
TAG_RE = re.compile(r"\[(sigh|laughter|laugh|breath|gasp|groan|scoff|cry|sniffle|chuckle|yawn)\]", re.I)
DEFAULT_TAG = {"en": "[sigh]", "ar": "[sigh]"}
PER_CLIP_BUDGET = float(os.environ.get("COLAB_CLIP_BUDGET", "300"))   # 5 min per clip, owner's rule
SCRATCH = os.environ.get("COLAB_SCRATCH", os.path.join(os.path.dirname(os.path.abspath(__file__)), "cache_scratch", "colab"))


class ColabUnavailable(RuntimeError):
    pass


def dur(f):
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))


def sh(args, **kw):
    return subprocess.run(args, capture_output=True, text=True, **kw)


# ---------------------------------------------------------------- request texts
def beat_texts(spec, lang):
    """One request per beat. The reaction tag is required by the queue; it is added here
    and stripped from caption text, so pills never show '[sigh]'."""
    out = []
    for i, sc in enumerate(spec["scenes"], 1):
        say = sc.get("say", "").replace("|", " ").strip()
        if not say:
            raise ColabUnavailable(f"scene {i}: no 'say' text")
        if not TAG_RE.search(say):
            say = f"{DEFAULT_TAG.get(lang, '[sigh]')} {say}"
        out.append(say)
    return out


def cache_path(cache_dir, text):
    h = hashlib.sha256(text.encode()).hexdigest()[:16]
    return os.path.join(cache_dir, h + ".wav"), os.path.join(cache_dir, h + ".json")


# ---------------------------------------------------------------- queue
def _cli(*args):
    r = sh([STUDIO, "central-queue", *args])
    if r.returncode != 0:
        raise ColabUnavailable(f"studio {' '.join(args)} failed: {r.stdout[-400:]}{r.stderr[-400:]}")
    try:
        return json.loads(r.stdout)
    except json.JSONDecodeError:
        raise ColabUnavailable(f"studio {' '.join(args)}: unparsable output {r.stdout[:200]}")


def enqueue(template, books, key):
    os.makedirs(SCRATCH, exist_ok=True)
    rf = os.path.join(SCRATCH, f"batch_{re.sub(r'[^A-Za-z0-9_.-]', '_', key)[-40:]}.json")
    with open(rf, "w", encoding="utf-8") as f:
        json.dump({"template": template, "books": books}, f, ensure_ascii=False)
    os.chmod(rf, 0o600)
    return _cli("enqueue-batch", "--request-file", rf, "--key", key)


def all_tasks():
    rows = _cli("status")
    if isinstance(rows, dict):
        rows = rows.get("tasks", [])
    return {r.get("id"): r for r in rows if isinstance(r, dict)}


def wait_done(tasks, ids, deadline_total, stall_s=None):
    """Poll until every task is terminal. The owner's 5-minute rule bounds a single clip;
    for a batched admission the fan-out width (4 tasks/tick, 5-minute tick) sets the budget.

    A queue that never allocates is NOT a slow queue: when every pending task reports
    `waiting` with an allocation reason (compatible_idle_resource_unavailable) and no beat
    has completed, waiting the full budget only delays the fallback. stall_s bounds that:
    it is the longest a batch may sit with zero delivered beats (default: 2 ticks + 1 min).
    """
    t0 = time.time()
    seen = {}
    terminal = {"completed", "failed", "cancelled", "blocked"}
    grace = {}   # uncertain: the recovery tick may requeue it, so give it time before failing
    pending = set(ids)
    delivered = 0
    last_progress = t0
    stall_s = float(os.environ.get("COLAB_STALL", stall_s or 600))   # 10 min, owner default
    while pending:
        time.sleep(10)
        now = time.time()
        rows = all_tasks()
        for tid in list(pending):
            row = rows.get(tid)
            if not row:
                continue
            seen.setdefault(tid, now)
            st = row.get("state")
            if st in terminal:
                pending.discard(tid)
                if st == "completed":
                    delivered += 1
                    last_progress = now
            elif st == "uncertain":
                grace.setdefault(tid, now)
                if now - grace[tid] > 240:
                    pending.discard(tid)
            elif len(ids) == 1 and now - seen[tid] > PER_CLIP_BUDGET:
                pending.discard(tid)
                tasks[tid] = {**row, "state": "timeout"}
        if pending and delivered == 0 and now - last_progress > stall_s:
            reasons = {rows.get(t, {}).get("waiting_reason") for t in pending}
            print(f"colab queue made no progress for {stall_s:.0f}s "
                  f"(0 of {len(ids)} delivered, waiting_reason={sorted(r for r in reasons if r)})",
                  flush=True)
            for tid in pending:
                tasks[tid] = {**tasks.get(tid, {}), "state": "stalled"}
            break
        if now - t0 > deadline_total and pending:
            for tid in pending:
                tasks[tid] = {**tasks.get(tid, {}), "state": "timeout"}
            break
    return tasks


def fetch(task):
    job = task.get("job_id")
    if not job:
        return None
    d = os.path.join(CENTRAL, job, "jobs", job)
    wav = os.path.join(d, "output.wav")
    if not os.path.exists(wav):
        return None
    sha = None
    try:
        sha = json.load(open(os.path.join(d, "omnivoice_result.json"))).get("output_sha256")
    except Exception:
        pass
    real = hashlib.sha256(open(wav, "rb").read()).hexdigest()
    if sha and sha != real:
        raise ColabUnavailable(f"job {job}: wav sha mismatch {real[:12]} != {sha[:12]}")
    return wav, job, real


# ---------------------------------------------------------------- timings
WORD_LINE = re.compile(r"\[(\d+):(\d+):(\d+\.\d+)\s*-->\s*(\d+):(\d+):(\d+\.\d+)\]\s*(.*)")


def whisper_words(wav, lang, cache):
    """word-level tokens from the local whisper.cpp binary (read-only, already installed)."""
    if os.path.exists(cache):
        try:
            j = json.load(open(cache))
            if j.get("src_dur") and abs(j["src_dur"] - dur(wav)) < 0.05:
                return j["words"]
        except Exception:
            pass
    r = sh([WHISPER, "-m", WMODEL, "-f", wav, "-l", lang, "-ml", "1", "-sow", "-np"])
    if r.returncode != 0:
        raise ColabUnavailable(f"whisper failed: {r.stderr[-300:]}")
    words = []
    def sec(h, m, s):
        return int(h) * 3600 + int(m) * 60 + float(s)
    for line in r.stdout.splitlines():
        m = WORD_LINE.match(line.strip())
        if not m:
            continue
        w = m.group(7).strip()
        if not w:
            continue
        t0, t1 = sec(*m.group(1, 2, 3)), sec(*m.group(4, 5, 6))
        words.append({"t": round(t0, 3), "d": round(max(0.02, t1 - t0), 3), "w": w})
    if not words:
        raise ColabUnavailable("whisper returned no word timings")
    json.dump({"src_dur": round(dur(wav), 3), "words": words}, open(cache, "w"), ensure_ascii=False, indent=1)
    return words


SENT_END = re.compile(r"[.!?؟。…]['\")\]]*$")


def squeeze(wav, words, keep=0.35, floor=0.22):
    """Cut internal silences longer than `keep` back to `keep`, leaving sentence-end pauses
    alone so the read still breathes where it is supposed to. Returns (new_wav, shift_map)."""
    r = sh(["ffmpeg", "-hide_banner", "-nostats", "-i", wav, "-af",
            "silencedetect=noise=-35dB:d=0.30", "-f", "null", "-"])
    st = [float(x) for x in re.findall(r"silence_start: ([\d.]+)", r.stderr)]
    en = [float(x) for x in re.findall(r"silence_end: ([\d.]+)", r.stderr)]
    total = dur(wav)
    cuts = []
    for i, s in enumerate(st):
        e = en[i] if i < len(en) else total
        if s < 0.05 or e > total - 0.05:
            continue                      # leading/trailing silence is handled elsewhere
        prev = [w for w in words if w["t"] + w["d"] <= s + 0.05]
        if not prev or SENT_END.search(prev[-1]["w"]):
            continue                      # sentence end: keep the pause
        if e - s > keep:
            cuts.append((s + keep, e))    # keep [s, s+keep], drop the rest
    if not cuts:
        return wav, 0.0
    parts, cur = [], 0.0
    for a, b in cuts:
        if a > cur:
            parts.append((cur, a))
        cur = b
    if cur < total:
        parts.append((cur, total))
    fl = "".join(f"[0:a]atrim=start={a:.3f}:end={b:.3f},asetpts=PTS-STARTPTS[p{i}];" for i, (a, b) in enumerate(parts))
    fl += "".join(f"[p{i}]" for i in range(len(parts))) + f"concat=n={len(parts)}:v=0:a=1[o]"
    out = wav[:-4] + ".sq.wav"
    r = sh(["ffmpeg", "-v", "error", "-y", "-i", wav, "-filter_complex", fl, "-map", "[o]",
            "-ar", "24000", "-ac", "1", "-c:a", "pcm_s16le", out])
    if r.returncode != 0:
        raise ColabUnavailable(f"squeeze failed: {r.stderr[-300:]}")
    removed = sum(b - a for a, b in cuts)
    for w in words:                       # shift word times by everything cut before them
        shift = sum(b - a for a, b in cuts if a <= w["t"])
        w["t"] = round(max(0.0, w["t"] - shift), 3)
    os.replace(out, wav)
    return wav, removed


def allungo(wav, words, atempo, lead_keep=0.12, tail_keep=0.30):
    """Speed to the demo pace (the queue has no rate control) and trim the padded head/tail."""
    total = dur(wav)
    start = max(0.0, words[0]["t"] - lead_keep) if words else 0.0
    end = min(total, words[-1]["t"] + words[-1]["d"] + tail_keep) if words else total
    filt = f"atrim=start={start:.3f}:end={end:.3f},asetpts=PTS-STARTPTS"
    if abs(atempo - 1.0) > 0.005:
        filt += f",atempo={atempo:.4f}"
    out = wav[:-4] + ".fin.wav"
    r = sh(["ffmpeg", "-v", "error", "-y", "-i", wav, "-af", filt, "-ar", "44100", "-ac", "1",
            "-c:a", "pcm_s16le", out])
    if r.returncode != 0:
        raise ColabUnavailable(f"finish failed: {r.stderr[-300:]}")
    for w in words:
        w["t"] = round(max(0.0, (w["t"] - start) / atempo), 3)
        w["d"] = round(max(0.02, w["d"] / atempo), 3)
    os.replace(out, wav)
    return dur(wav)


# ---------------------------------------------------------------- orchestration
DB = os.environ.get("STUDIO_DB", os.path.expanduser(
    "~/.local/share/video-studio/control-plane/production/studio.sqlite3"))


def find_existing(texts, voice, lang):
    """Jobs already in the queue for these exact beats (a killed or earlier run). Adopting
    them is what makes the batch resumable: no second admission for audio already paid for."""
    import sqlite3
    want = {hashlib.sha256(t.encode()).hexdigest(): i for i, t in enumerate(texts, 1)}
    got = {}
    try:
        db = sqlite3.connect(f"file:{DB}?mode=ro", uri=True)
    except sqlite3.Error:
        return got
    try:
        for tid, state, payload, created in db.execute(
                "select id,state,payload_json,created_at from tasks where kind='voice'"
                " order by created_at desc limit 400"):
            try:
                d = json.loads(payload or "{}")
            except ValueError:
                continue
            req = d.get("request")
            if isinstance(req, str):
                try:
                    req = json.loads(req)
                except ValueError:
                    try:
                        import ast
                        req = ast.literal_eval(req)   # stored as a Python repr, not JSON
                    except (ValueError, SyntaxError):
                        continue
            if not isinstance(req, dict):
                continue
            if req.get("voice") != voice or req.get("language") != lang:
                continue
            h = hashlib.sha256(str(req.get("text", "")).encode()).hexdigest()
            if h in want and want[h] not in got and state not in ("failed", "cancelled", "blocked"):
                got[want[h]] = {"id": tid, "state": state, "job_id": d.get("job_id"),
                                "created_at": created}
    except sqlite3.Error:
        pass
    finally:
        db.close()
    return got


def shutil_copy(a, b):
    shutil.copyfile(a, b)


def call(spec, project, target_speech=None):
    """Cache -> adopt or batch-enqueue -> wait -> verify -> whisper timings -> pace.
    Returns (scenes, report). Raises ColabUnavailable only when a beat actually has no
    audio, so tts.py falls back to edge-tts for the WHOLE video (never a mixed voice)."""
    cfg = spec.get("tts", {})
    lang = cfg.get("lang", "en")
    voice = cfg.get("voice", VOICES[lang])
    if voice not in VOICES.values():
        raise ColabUnavailable(f"voice {voice} is not the approved Colab voice")
    # anchored at the template, not the cwd: the same cached clip serves a build from the
    # template root and a probe run inside a project folder
    cache_dir = os.path.join(os.path.dirname(os.path.abspath(__file__)), "audio_cache", "colab", voice)
    os.makedirs(cache_dir, exist_ok=True)
    texts = beat_texts(spec, lang)
    wavs, side = [], []
    need = []
    for i, t in enumerate(texts, 1):
        w, j = cache_path(cache_dir, t)
        wavs.append(w)
        side.append(j)
        if not (os.path.exists(w) and os.path.exists(j)):
            need.append(i)
    report = {"voice": voice, "lang": lang, "beats": len(texts), "cached": len(texts) - len(need),
              "enqueued": 0, "adopted": 0, "waits": [], "atrepo": 1.0, "squeezed": 0.0, "jobs": {}}
    if need:
        adopted = find_existing([texts[i - 1] for i in need], voice, lang)
        report["adopted"] = len(adopted)
        ids_by_beat = {need[k - 1]: v["id"] for k, v in adopted.items()}
        todo = [i for i in need if i not in ids_by_beat]
        template = {"engine": "OMNIVOICE", "voice": voice, "language": lang,
                    "commercial": False, "seed": 43}
        stamp = int(time.time())
        # One admission for the whole video (owner rule: no manual polling, one queue entry).
        # Only a video longer than the admission cap splits into 10-beat batches.
        chunk_size = (len(todo) if len(todo) <= int(os.environ.get("COLAB_MAX_ADMISSION", "20"))
                      else 10)
        for k in range(0, len(todo), chunk_size):
            chunk = todo[k:k + chunk_size]
            books = [{"filename": f"beat{i:02d}.txt", "text": texts[i - 1]} for i in chunk]
            key = (f"reels-{project}-{hashlib.sha256(''.join(texts).encode()).hexdigest()[:12]}"
                   f"-{stamp}-{k // chunk_size}")
            rec = enqueue(template, books, key)
            jobs = rec.get("jobs", [])
            if len(jobs) != len(chunk):
                raise ColabUnavailable(f"admission returned {len(jobs)} jobs for {len(chunk)} beats")
            report["enqueued"] += len(jobs)
            for job, beat in zip(jobs, chunk):
                ids_by_beat[beat] = job["id"]
        ids = [ids_by_beat[i] for i in need]
        tasks = {i: all_tasks().get(i, {}) for i in ids}
        t_start = time.time()
        budget = max(PER_CLIP_BUDGET, 300 * math.ceil(len(ids) / 4) + 120)
        wait_done(tasks, ids, deadline_total=budget)
        # cache every beat the queue did deliver, even if a later one failed: a re-run
        # then costs one job instead of a whole batch
        for beat in need:
            row = tasks.get(ids_by_beat[beat], {})
            if row.get("state") != "completed":
                continue
            got = fetch(row)
            if not got:
                continue
            wav, jobid, sha = got
            shutil_copy(wav, wavs[beat - 1])
            json.dump({"job_id": jobid, "sha256": sha, "text": texts[beat - 1], "lang": lang,
                       "voice": voice, "state": "completed"},
                      open(side[beat - 1], "w"), ensure_ascii=False, indent=1)
            report["jobs"][beat] = jobid
            report["waits"].append(round(time.time() - t_start, 1))
        bad = [b for b in need if tasks.get(ids_by_beat[b], {}).get("state") != "completed"]
        if bad:
            states = {b: tasks.get(ids_by_beat[b], {}).get("state") for b in bad}
            raise ColabUnavailable(f"{len(bad)} beat(s) not delivered after {budget:.0f}s: {states}")
    # ---- timings + pace. The cached wav is the pristine queue output: never mutate it,
    # work on the project copy so a re-run squeezes/speeds the original, not a re-run of it.
    words_all, speech = [], []
    for i, t in enumerate(texts, 1):
        work = f"audio/vo{i}.wav"
        shutil_copy(wavs[i - 1], work)
        w = whisper_words(wavs[i - 1], lang, wavs[i - 1][:-4] + ".words.json")
        words_all.append(w)
        work, cut = squeeze(work, w)
        report["squeezed"] += cut
        speech.append(work)
    nat = sum(dur(w) for w in speech)
    atempo = 1.0
    if target_speech and nat > target_speech:
        atempo = min(1.22, max(1.0, nat / target_speech))
    report["atrepo"] = round(atempo, 4)
    report["natural_speech"] = round(nat, 2)
    scenes = []
    for i, t in enumerate(texts, 1):
        d = allungo(speech[i - 1], words_all[i - 1], atempo)
        meta = json.load(open(side[i - 1]))
        report["jobs"].setdefault(i, meta.get("job_id"))
        scenes.append({"i": i, "wav": speech[i - 1], "words": words_all[i - 1], "dur": d,
                       "voice": voice, "job_id": meta.get("job_id")})
    report["speech"] = round(sum(s["dur"] for s in scenes), 2)
    return scenes, report
