#!/usr/bin/env python3
"""Audio pipeline for tariq711-hf:
1. Processes original/scene1..10.flac with tempo 1.07x + broadcast vocal EQ/compression,
   writes src/durations.json and assets/audio/vo.mp3.
2. (--music) Synthesizes a multi-layered cinematic Arabic-modal documentary score
   (warm detuned harmonic pad, Hijaz plucked motif, soft desert wind, and subtle
   battle heartbeat pulse synced to src/timing.json) -> assets/audio/music.mp3.
"""
import array
import json
import math
import os
import random
import shutil
import subprocess
import sys
import wave

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
A = f"{ROOT}/assets/audio"
GAP = 0.5
LEAD = 0.6
TEMPO = 1.07

FALLBACK_BIN = "/home/tariq/.local/share/video-studio/control-plane/dependency-rehearsal-20261124/.runtime/bin"
FFMPEG = shutil.which("ffmpeg") or f"{FALLBACK_BIN}/ffmpeg"
FFPROBE = shutil.which("ffprobe") or f"{FALLBACK_BIN}/ffprobe"


def run(*args):
    subprocess.run(args, check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)


def dur(path: str) -> float:
    out = subprocess.check_output(
        [FFPROBE, "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", path]
    ).decode().strip()
    return float(out)


def synthesize_cinematic_score(total: float, timing: dict, out_mp3: str):
    """Generates a deterministic 44.1kHz stereo WAV score and encodes to MP3 via ffmpeg."""
    sr = 24000  # 24kHz for fast synthesis, upsampled cleanly by ffmpeg to 48kHz
    n_samples = int(math.ceil(total * sr))
    starts = {int(k): float(v) for k, v in timing.get("starts", {}).items()}
    s4 = starts.get(4, 54.4)
    s5 = starts.get(5, 73.4)
    s6 = starts.get(6, 94.1)
    s8 = starts.get(8, 123.2)
    s9 = starts.get(9, 144.5)
    s10 = starts.get(10, 164.5)

    # Pre-schedule Hijaz-inspired plucked notes (time_sec, freq_hz, amp, decay_sec)
    # D Hijaz scale: D4=293.66, Eb4=311.13, F#4=369.99, G4=392.00, A4=440.00, Bb4=466.16, C5=523.25, D5=587.33
    D3, A3, D4, Eb4, Fs4, G4, A4, Bb4, C5, D5 = (
        146.83, 220.00, 293.66, 311.13, 369.99, 392.00, 440.00, 466.16, 523.25, 587.33
    )
    plucks = []
    # Scene motifs
    motifs = [
        (0.8, [D4, A4, Bb4, A4, G4, Fs4, D4]),
        (starts.get(2, 16.6) + 0.4, [D4, Eb4, Fs4, A4, G4, Fs4, Eb4, D4]),
        (starts.get(3, 36.9) + 0.4, [A3, D4, Fs4, A4, D5, A4, G4, Fs4]),
        (s4 + 0.5, [D4, Eb4, D4, A3, D4, Eb4, Fs4]),
        (s5 + 0.4, [D3, A3, D4, Eb4, Fs4, G4, A4]),
        (s6 + 0.3, [D4, Fs4, A4, Bb4, A4, Fs4, Eb4, D4]),
        (starts.get(7, 108.2) + 0.4, [A4, G4, Fs4, Eb4, D4, A3]),
        (s8 + 0.4, [D4, Fs4, A4, D5, C5, Bb4, A4]),
        (s9 + 0.4, [D4, Eb4, G4, Fs4, Eb4, D4]),
        (s10 + 0.4, [D4, A4, Fs4, G4, A4, D5, A4, D4]),
    ]
    for t0, seq in motifs:
        for idx, freq in enumerate(seq):
            nt = t0 + idx * 1.45
            if nt < total - 3.0:
                plucks.append((nt, freq, 0.17, 2.6))

    # Schedule subtle war-drum pulses in Scenes 4..8 (slow steady heartbeat)
    drums = []
    t_drum = s4 + 1.0
    while t_drum < s9 - 1.5:
        # Intensify slightly in Scenes 6..8
        in_climax = (s6 <= t_drum < s9)
        amp = 0.24 if in_climax else 0.14
        step = 1.15 if in_climax else 1.65
        drums.append((t_drum, amp))
        if in_climax and t_drum + 0.55 < s9 - 1.5:
            drums.append((t_drum + 0.55, amp * 0.55))
        t_drum += step

    # Build sparse event lookup buckets per 0.5s block for O(1) per-sample rendering
    bucket_sec = 0.5
    n_buckets = int(total / bucket_sec) + 8
    pluck_buckets = [[] for _ in range(n_buckets)]
    for nt, freq, amp, dec in plucks:
        b0 = max(0, int(nt / bucket_sec))
        b1 = min(n_buckets - 1, int((nt + dec) / bucket_sec))
        for b in range(b0, b1 + 1):
            pluck_buckets[b].append((nt, freq, amp, dec))

    drum_buckets = [[] for _ in range(n_buckets)]
    for dt, amp in drums:
        b0 = max(0, int(dt / bucket_sec))
        b1 = min(n_buckets - 1, int((dt + 0.6) / bucket_sec))
        for b in range(b0, b1 + 1):
            drum_buckets[b].append((dt, amp))

    rng = random.Random(2026)
    wind_lp = 0.0
    wind_lp2 = 0.0
    two_pi = 2.0 * math.pi

    left = array.array("h", [0]) * n_samples
    right = array.array("h", [0]) * n_samples

    for i in range(n_samples):
        t = i / sr
        b_idx = min(n_buckets - 1, int(t / bucket_sec))

        # Global fade in/out envelope
        env = 1.0
        if t < 2.2:
            env *= t / 2.2
        if t > total - 3.5:
            env *= max(0.0, (total - t) / 3.5)

        # Emotional dynamic swell (slightly stronger in battle scenes 5..8)
        swell = 0.78 + 0.22 * math.sin(two_pi * t / 28.0)
        if s5 <= t <= s9:
            swell *= 1.15
        elif t >= s10:
            swell *= 0.88

        # 1) Warm detuned drone & strings pad (D2, A2, D3, A3 + subtle F3/Eb3)
        lfo = 0.5 + 0.5 * math.sin(two_pi * 0.11 * t)
        # Warm fundamental + 2nd + 3rd soft harmonics
        pad_l = (
            0.34 * math.sin(two_pi * 73.42 * t)
            + 0.14 * math.sin(two_pi * 146.83 * t + 0.2)
            + 0.22 * math.sin(two_pi * 110.00 * t + 0.5)
            + 0.11 * math.sin(two_pi * 110.28 * t)
            + (0.09 + 0.05 * lfo) * math.sin(two_pi * 220.00 * t)
            + 0.07 * math.sin(two_pi * 174.61 * t + 0.3)
        )
        pad_r = (
            0.34 * math.sin(two_pi * 73.50 * t + 0.4)
            + 0.14 * math.sin(two_pi * 146.65 * t + 0.7)
            + 0.22 * math.sin(two_pi * 109.85 * t + 0.1)
            + 0.11 * math.sin(two_pi * 110.12 * t + 1.0)
            + (0.09 + 0.05 * (1.0 - lfo)) * math.sin(two_pi * 220.32 * t + 0.6)
            + 0.07 * math.sin(two_pi * 174.40 * t + 1.1)
        )

        # 2) Subtle desert wind ambience (2-pole lowpass noise)
        wn = rng.uniform(-1.0, 1.0)
        wind_lp = wind_lp * 0.985 + wn * 0.015
        wind_lp2 = wind_lp2 * 0.982 + wind_lp * 0.018
        wind = wind_lp2 * (0.28 + 0.15 * math.sin(two_pi * 0.07 * t))

        # 3) Oud/harp harmonic plucks
        pl_l = 0.0
        pl_r = 0.0
        for nt, freq, amp, dec in pluck_buckets[b_idx]:
            dt = t - nt
            if 0.0 <= dt < dec:
                att = min(1.0, dt / 0.012)
                d_env = att * math.exp(-dt * 2.1)
                # Plucked timbre: fundamental + decaying 2nd & 3rd harmonics
                sig = (
                    0.68 * math.sin(two_pi * freq * dt)
                    + 0.24 * math.sin(two_pi * 2.0 * freq * dt) * math.exp(-dt * 3.5)
                    + 0.08 * math.sin(two_pi * 3.0 * freq * dt) * math.exp(-dt * 5.0)
                ) * amp * d_env
                # Slight stereo spread per frequency
                pan = 0.35 + 0.3 * ((freq % 100) / 100.0)
                pl_l += sig * (1.0 - pan * 0.4)
                pl_r += sig * (0.6 + pan * 0.4)

        # 4) Soft deep frame drum pulse
        dr = 0.0
        for dt_ev, damp in drum_buckets[b_idx]:
            dt = t - dt_ev
            if 0.0 <= dt < 0.55:
                # Pitch drop 95Hz -> 48Hz for warm frame-drum thud
                f_inst = 48.0 + 47.0 * math.exp(-dt * 18.0)
                d_env = min(1.0, dt / 0.008) * math.exp(-dt * 7.5)
                dr += math.sin(two_pi * f_inst * dt) * damp * d_env

        out_l = (pad_l * 0.42 * swell + wind + pl_l + dr) * env
        out_r = (pad_r * 0.42 * swell + wind * 0.95 + pl_r + dr) * env

        # Soft tanh saturation to prevent clipping
        val_l = int(max(-32760, min(32760, math.tanh(out_l * 0.95) * 28000)))
        val_r = int(max(-32760, min(32760, math.tanh(out_r * 0.95) * 28000)))
        left[i] = val_l
        right[i] = val_r

    # Interleave stereo frames
    interleaved = array.array("h", [0]) * (n_samples * 2)
    interleaved[0::2] = left
    interleaved[1::2] = right

    tmp_wav = f"{A}/_score_raw.wav"
    with wave.open(tmp_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(sr)
        wf.writeframes(interleaved.tobytes())

    # Apply spacious cathedral/desert reverb + warm lowpass in ffmpeg -> MP3
    run(
        FFMPEG, "-y", "-i", tmp_wav,
        "-af", "aresample=48000,aecho=0.8:0.75:180|420:0.25|0.18,lowpass=f=4200,highpass=f=35",
        "-ac", "2", "-ar", "48000", "-b:a", "192k", out_mp3
    )
    os.remove(tmp_wav)


def main():
    if "--music" in sys.argv:
        timing = json.load(open(f"{ROOT}/src/timing.json"))
        total = float(timing["total"])
        out_mp3 = f"{A}/music.mp3"
        synthesize_cinematic_score(total, timing, out_mp3)
        print("music", total)
        return

    ds = {}
    vocal_filter = (
        f"atempo={TEMPO},"
        "highpass=f=85,"
        "equalizer=f=210:t=q:w=1.2:g=1.6,"
        "equalizer=f=3100:t=q:w=1.4:g=2.4,"
        "acompressor=threshold=-19dB:ratio=2.6:attack=10:release=140:makeup=2.2,"
        "alimiter=limit=0.92"
    )
    for i in range(1, 11):
        out_wav = f"{A}/scene{i}.wav"
        run(FFMPEG, "-y", "-i", f"{A}/original/scene{i}.flac", "-filter:a", vocal_filter, "-ar", "48000", "-ac", "1", out_wav)
        ds[i] = dur(out_wav)

    json.dump(ds, open(f"{ROOT}/src/durations.json", "w"), indent=1)

    run(FFMPEG, "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", str(LEAD), f"{A}/_lead.wav")
    run(FFMPEG, "-y", "-f", "lavfi", "-i", "anullsrc=r=48000:cl=mono", "-t", str(GAP), f"{A}/_gap.wav")
    lst = ["_lead.wav"]
    for i in range(1, 11):
        lst.append(f"scene{i}.wav")
        if i < 10:
            lst.append("_gap.wav")
    with open(f"{A}/_list.txt", "w") as f:
        f.write("".join(f"file '{x}'\n" for x in lst))

    run(
        FFMPEG, "-y", "-f", "concat", "-safe", "0", "-i", f"{A}/_list.txt",
        "-ar", "48000", "-ac", "2", "-b:a", "192k", f"{A}/vo.mp3"
    )
    for fname in os.listdir(A):
        if fname.startswith("_"):
            os.remove(f"{A}/{fname}")
    print(json.dumps(ds), "sum", sum(ds.values()))


if __name__ == "__main__":
    main()
