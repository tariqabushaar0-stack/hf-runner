#!/usr/bin/env python3
"""Narration with real word timings.

spec.json scenes[].say  --text with "|" marking caption-pill breaks-->
  audio/voN.wav        (44100 Hz mono pcm_s16le, what the pipeline mixes)
  out/words.json       (per-scene word table + derived pill spans, real speech timing)

Keyless: uses the already-installed edge-tts (Microsoft Edge read-aloud endpoint).
`boundary="WordBoundary"` is NOT the default -- edge_tts defaults to SentenceBoundary,
which returns one event per sentence and makes word-timed captions impossible.
"""
import asyncio, json, os, subprocess, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))  # voice_colab lives here

VOICE = os.environ.get("VOICE", "en-US-AriaNeural")
RATE = os.environ.get("RATE", "+0%")
VOLUME = os.environ.get("VOLUME", "+0%")
# trailing silence the endpoint pads onto every utterance; kept small so beats stay tight
TAIL_KEEP = float(os.environ.get("TAIL_KEEP", "0.30"))


def dur(f):
    return float(subprocess.check_output(
        ["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]))


def clamp_tail(wav, d_wav):
    """Guarantee at most TAIL_KEEP seconds of trailing silence.

    The endpoint pads ~1 s of silence, and the last word boundary often ends before the
    phoneme's own decay, so a boundary-based cut alone leaves residues the gate rejects.
    Reverse, keep only TAIL_KEEP of the leading (i.e. trailing) silence at -35 dB, reverse
    back: the assertion trim_silence.py makes is then true by construction.
    """
    out = wav + ".c.wav"
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-af",
                    f"areverse,silenceremove=start_periods=1:start_duration=0"
                    f":start_threshold=-35dB:start_silence={TAIL_KEEP},areverse",
                    "-ar", "44100", "-ac", "1", "-c:a", "pcm_s16le", out], check=True)
    d2 = dur(out)
    if d2 <= 0 or d2 > d_wav:                   # never lengthen a clip
        os.remove(out)
        return wav, d_wav
    os.replace(out, wav)
    return wav, d2


async def synth(text, mp3):
    import edge_tts
    com = edge_tts.Communicate(text, VOICE, rate=RATE, volume=VOLUME, boundary="WordBoundary")
    words = []
    with open(mp3, "wb") as f:
        async for ch in com.stream():
            if ch["type"] == "audio":
                f.write(ch["data"])
            elif ch["type"] == "WordBoundary":
                words.append({"t": ch["offset"] / 1e7, "d": ch["duration"] / 1e7, "w": ch["text"]})
    return words


def pills_of(say):
    return [p.strip() for p in say.split("|") if p.strip()]


def clamp_spans(spans, total):
    """No pill may outlive the next: clamp the tail and keep a small gap. Both timing
    paths go through this — a pill overlapping its neighbour is a hard caption failure."""
    for j in range(len(spans) - 1):
        spans[j][2] = round(min(spans[j][2], spans[j + 1][1] - 0.06), 2)
    for s in spans:
        s[1] = round(max(0.0, min(s[1], total - 0.06)), 2)
    return spans


def spans_from_words(pills, words, total):
    """Map each pill text to the words the engine actually spoke, return (text, t0, t1)."""
    n = [len(p.split()) for p in pills]
    if sum(n) != len(words):
        return None
    out, i = [], 0
    for p, k in zip(pills, n):
        chunk = words[i:i + k]
        i += k
        t0 = max(0.0, chunk[0]["t"] - 0.02)
        t1 = min(total, chunk[-1]["t"] + chunk[-1]["d"] + 0.10)
        out.append([p, round(t0, 2), round(t1, 2)])
    return clamp_spans(out, total)


def group_spans(pills, words, total):
    """Timing when the engine's tokens are not 1:1 with the pill text (it merges '0.067 seconds').
    Consume tokens greedily until each pill's spoken word budget is met, so a merged token still
    lands inside the pill whose text contains it, and the last pill takes the remainder."""
    if not words:
        return [[p, 0.0, round(total, 2)] for p in pills]
    out, i = [], 0
    budgets = [len(p.split()) for p in pills]
    for pi, p in enumerate(pills):
        if pi == len(pills) - 1:
            chunk = words[i:] or words[-1:]
        else:
            chunk, seen = [], 0
            while i < len(words) and seen < budgets[pi]:
                chunk.append(words[i]); seen += len(words[i]["w"].split()); i += 1
        if not chunk:
            chunk = [words[min(i, len(words) - 1)]]
        t0 = max(0.0, chunk[0]["t"] - 0.02)
        t1 = min(total, chunk[-1]["t"] + chunk[-1]["d"] + 0.10)
        out.append([p, round(t0, 2), round(t1, 2)])
    return clamp_spans(out, total)


def target_speech(spec):
    """The edge build's speech total, so the queued voice is paced to the same reel length."""
    tot = 0.0
    for i in range(1, len(spec["scenes"]) + 1):
        f = f"audio/vo{i}.wav"
        if os.path.exists(f):
            tot += dur(f)
    return tot or None


def colab_main(spec, project):
    """Preferred path. Returns the scene table tts.py writes, or None to fall back to edge."""
    import voice_colab
    try:
        got, rep = voice_colab.call(spec, project, target_speech=target_speech(spec))
    except Exception as e:                    # queue down, slow, rights error, no wav
        print(f"colab voice unavailable -> edge-tts fallback: {type(e).__name__}: {e}")
        return None
    print(f"colab voice: {rep['voice']} cached={rep['cached']} enqueued={rep['enqueued']}"
          f" brace={rep['atrepo']} squeezed={rep['squeezed']:.2f}s speech={rep['speech']}s")
    return [{"wav": s["wav"], "words": s["words"], "voice": s["voice"], "job_id": s["job_id"]} for s in got]


async def edge_main(spec):
    scenes = []
    for i, sc in enumerate(spec["scenes"], 1):
        say = sc.get("say", "").replace("|", " ")
        mp3, wav = f"out/vo{i}.mp3", f"audio/vo{i}.wav"
        words = await synth(say, mp3)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", mp3,
                        "-ar", "44100", "-ac", "1", "-c:a", "pcm_s16le", wav], check=True)
        scenes.append({"wav": wav, "words": words, "voice": VOICE, "mp3": mp3})
    return scenes


async def main():
    spec = json.load(open("spec.json"))
    global RATE, VOICE
    RATE = spec.get("rate") or RATE
    if spec.get("tts", {}).get("lang") == "ar":
        VOICE = os.environ.get("VOICE", "ar-JO-TaimNeural")
    os.makedirs("audio", exist_ok=True)
    os.makedirs("out", exist_ok=True)
    # Colab voice is PARKED by owner decision (10:10 PM): edge-tts is the active voice.
    # voice_colab.py and the cached clips stay in place; an explicit VOICE_BACKEND=colab
    # is the only thing that starts a Colab job, so no render ever queues one by accident.
    backend = (os.environ.get("VOICE_BACKEND") or spec.get("tts", {}).get("backend") or "edge").lower()
    project = os.path.basename(os.getcwd())
    requested = backend
    got = colab_main(spec, project) if backend == "colab" else None
    # which backend each clip actually came from: the fallback is whole-video, never mixed,
    # and it is logged so a later audit does not have to guess from file mtimes.
    used = "colab" if got is not None else "edge"
    if got is None:
        got = await edge_main(spec)
    backends = []
    scenes = []
    for i, sc in enumerate(spec["scenes"], 1):
        say = sc.get("say", "").replace("|", " ")
        pills = pills_of(sc.get("say", ""))
        if not say:
            sys.exit(f"scene {i}: no 'say' text")
        wav, words = got[i - 1]["wav"], got[i - 1]["words"]
        d_wav = dur(wav)
        if got[i - 1].get("mp3"):
            d_mp3 = dur(got[i - 1]["mp3"])
            k = d_wav / d_mp3 if d_mp3 else 1.0     # decoded wav is a hair longer than the mp3
            for w in words:
                w["t"] = round(w["t"] * k, 3)
                w["d"] = round(w["d"] * k, 3)
            # the endpoint pads ~1 s of silence after the last word; cut it back to TAIL_KEEP
            if words:
                cut = min(d_wav, round(words[-1]["t"] + words[-1]["d"] + TAIL_KEEP, 3))
                if cut < d_wav - 0.02:
                    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-t", f"{cut:.3f}",
                                    "-ar", "44100", "-ac", "1", "-c:a", "pcm_s16le", wav + ".t.wav"],
                                   check=True)
                    os.replace(wav + ".t.wav", wav)
                    d_wav = dur(wav)
        # the last word boundary can end before the phoneme's own decay, so the boundary
        # cut above is not enough: measure the real last audible sample (-35 dB, the same
        # rule trim_silence.py asserts) and keep at most TAIL_KEEP of silence after it.
        wav, d_wav = clamp_tail(wav, d_wav)
        spans = spans_from_words(pills, words, d_wav)
        mode = "word-exact"
        if spans is None:                       # engine merged/split tokens: group greedily by spoken word budget
            mode = "word-grouped"
            spans = group_spans(pills, words, d_wav)
        scenes.append({"voice": got[i - 1]["voice"], "say": say, "pills": pills, "mode": mode,
                       "backend": used, "job_id": got[i - 1].get("job_id"), "dur_mp3": round(got[i - 1].get("mp3") and dur(got[i - 1]["mp3"]) or 0, 3),
                       "dur_wav": round(d_wav, 3), "words": words, "spans": spans})
        backends.append({"clip": f"vo{i}.wav", "backend": used, "job_id": got[i - 1].get("job_id"),
                         "dur": round(d_wav, 3)})
        print(f"scene {i}: {d_wav:5.2f}s  words={len(words):2d}  pills={len(pills)}  {mode}  [{used}]")
        for p, a, b in spans:
            print(f"    {a:5.2f}-{b:5.2f}  {p}")
    json.dump({"voice": VOICE, "scenes": scenes}, open("out/words.json", "w"),
              ensure_ascii=False, indent=1)
    json.dump({"requested": requested, "used": used, "fallback": requested != used,
               "stall_guard_s": float(os.environ.get("COLAB_STALL", 600)),
               "clips": backends}, open("out/voice_backends.json", "w"), indent=1)
    print(f"voice backend: REQUESTED={requested} USED={used}"
          f"{' (automatic whole-video fallback)' if requested != used else ''} "
          f"-> out/voice_backends.json")
    total = sum(s["dur_wav"] + spec.get("lead", .15) + spec.get("tail", .1) for s in scenes)
    print(f"\nVOICE={VOICE}  scenes={len(scenes)}  speech={sum(s['dur_wav'] for s in scenes):.2f}s"
          f"  projected video={total:.2f}s -> out/words.json")


asyncio.run(main())
