#!/usr/bin/env python3
"""Measure where a build night actually went, from real timestamps only.

Sources (all read-only):
  --db     Hermes state.db  -> message timestamps: model latency vs tool runtime per tool
  --logs   cache/scratch/*/logs -> the pipeline's own "tts/render/mux" lines
  --files  project dirs -> mtimes of deliverables (video, words, sheet, check.json)

Nothing is guessed: a step with no timestamp is reported as "not measurable".

Usage:
  python3 tools/perf_audit.py --db ~/.hermes/profiles/reels-instinct/state.db \
      --logs ~/.hermes/profiles/reels-instinct/cache/scratch/colab-run/logs \
      --since "2026-12-02 18:00" --until "2026-12-03 08:00" --json out/perf_audit.json
"""
import argparse, datetime, glob, json, os, re, sqlite3, sys

CATEGORIES = [
    ("render",   r"build\.sh|render\.mjs|build_one\.sh|frames_stale"),
    ("tts",      r"\btts\.py|edge-tts|VOICE_BACKEND|voice_colab"),
    ("audit",    r"check\.py|textbox\.mjs|audit_text|fontcheck"),
    ("sheet",    r"sheet|midbeat|contact"),
    ("vision",   r"vision_analyze"),
    ("analysis", r"python3 -|ffprobe|ebur128|md5sum|ls -l|sqlite3|ffmpeg -nostdin.*ebur128"),
]


def ts(x):
    return datetime.datetime.fromtimestamp(x)


def load_db(db, since, until):
    c = sqlite3.connect(f"file:{db}?mode=ro", uri=True)
    rows = list(c.execute(
        "select session_id, role, tool_name, timestamp, content from messages "
        "where timestamp >= ? and timestamp <= ? order by session_id, timestamp, id",
        (since.timestamp(), until.timestamp())))
    sess = {s[0]: {"started": s[1], "ended": s[2], "msgs": 0, "tool_calls": 0, "api_calls": s[3]}
            for s in c.execute("select id, started_at, ended_at, api_call_count from sessions")}
    return rows, sess


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--db", required=True)
    ap.add_argument("--logs", default="")
    ap.add_argument("--projects", default="")
    ap.add_argument("--since", default="1970-01-01 00:00")
    ap.add_argument("--until", default="2999-01-01 00:00")
    ap.add_argument("--json", default="")
    ap.add_argument("--perf-log", default="", help="out/PERF_LOG.jsonl written by tools/round.sh")
    ap.add_argument("--table", action="store_true", help="print the audit table as markdown")
    a = ap.parse_args()
    since = datetime.datetime.strptime(a.since, "%Y-%m-%d %H:%M")
    until = datetime.datetime.strptime(a.until, "%Y-%m-%d %H:%M")
    rows, sess = load_db(a.db, since, until)

    tool_secs, tool_calls, tool_fail = {}, {}, {}
    model_secs, first_wait = 0.0, 0.0
    idle_gaps, turns, vision_events = [], 0, []
    per_session = {}
    cur = None
    for sid, role, tname, t, content in rows:
        if sid != cur:
            cur, prev_t, prev_role = sid, None, None
            per_session.setdefault(sid, {"turns": 0, "first": t, "last": t})
        d = per_session[sid]
        d["last"] = t
        if prev_t is not None:
            gap = t - prev_t
            if role == "assistant":
                model_secs += gap
                d["turns"] += 1
            elif role == "tool":
                tool_secs[tname or "?"] = tool_secs.get(tname or "?", 0.0) + gap
                tool_calls[tname or "?"] = tool_calls.get(tname or "?", 0) + 1
            elif role == "user" and gap > 300:
                idle_gaps.append({"session": sid[:8], "from": str(ts(prev_t)), "to": str(ts(t)),
                                  "minutes": round(gap / 60, 1)})
        if role == "assistant" and prev_role is None:
            first_wait += t - d["first"]
        if role == "tool" and tname == "vision_analyze":
            bad = content and ("timed out" in content.lower() or '"success": false' in content)
            tool_fail["vision_analyze"] = tool_fail.get("vision_analyze", 0) + (1 if bad else 0)
            vision_events.append({"t": str(ts(t)), "failed": bool(bad)})
        prev_t, prev_role = t, role
        d["msgs"] = d.get("msgs", 0) + 1

    # category rollup over terminal commands
    cat = {}
    for sid, role, tname, t, content in rows:
        if role != "assistant" or not content:
            continue
        for name, pat in CATEGORIES:
            if re.search(pat, content):
                cat[name] = cat.get(name, 0) + 1
    cat_secs = {"model (all tool-using turns)": round(model_secs / 60, 1)}

    out = {
        "window": [str(since), str(until)],
        "sessions": {k[:8]: {"turns": v["turns"], "msgs": v.get("msgs", 0),
                             "first": str(ts(v["first"])), "last": str(ts(v["last"])),
                             "span_min": round((v["last"] - v["first"]) / 60, 1)}
                     for k, v in per_session.items()},
        "model_minutes": round(model_secs / 60, 1),
        "tool_minutes_by_tool": {k: round(v / 60, 1) for k, v in sorted(tool_secs.items(), key=lambda x: -x[1])},
        "tool_calls_by_tool": dict(sorted(tool_calls.items(), key=lambda x: -x[1])),
        "vision_timeouts": tool_fail.get("vision_analyze", 0),
        "vision_events": vision_events,
        "idle_gaps_min": sorted(idle_gaps, key=lambda x: -x["minutes"])[:12],
        "idle_total_min": round(sum(g["minutes"] for g in idle_gaps), 1),
        "assistant_messages_matching": cat,
    }

    # pipeline self-reported step times from the build logs
    steps = []
    if a.logs:
        for f in sorted(glob.glob(os.path.join(a.logs, "*.log"))):
            txt = open(f, errors="replace").read()
            for m in re.finditer(r"(tts exit=\S+ (\d+)s|render (\d+)s|mux (\d+)s|TOTAL (\d+)s|total (\d+)s)", txt):
                steps.append({"log": os.path.basename(f), "line": m.group(0)})
            hh = re.findall(r"^(\d\d:\d\d:\d\d)$", txt, re.M)
            if hh:
                steps.append({"log": os.path.basename(f), "clock": f"{hh[0]} -> {hh[-1]}"})
    out["pipeline_log_steps"] = steps

    # ---- aggregate the pipeline's own numbers (one row per measured run) -----------
    agg = {"tts": [], "render": [], "mux": []}
    waits = []
    if a.logs:
        for f in sorted(glob.glob(os.path.join(a.logs, "*.log"))):
            name, txt = os.path.basename(f), open(f, errors="replace").read()
            m = re.search(r"tts exit=\S+ (\d+)s", txt)
            if m:
                agg["tts"].append({"log": name, "s": int(m.group(1))})
            m = re.search(r"^render (\d+)s", txt, re.M)
            if m:
                agg["render"].append({"log": name, "s": int(m.group(1))})
            m = re.search(r"^mux (\d+)s", txt, re.M)
            if m:
                agg["mux"].append({"log": name, "s": int(m.group(1))})
            hh = re.findall(r"^(\d\d:\d\d:\d\d)", txt, re.M)
            if hh and ("poll" in name or "wait" in name or "queue" in name):
                d0 = datetime.datetime.strptime(hh[0], "%H:%M:%S")
                d1 = datetime.datetime.strptime(hh[-1], "%H:%M:%S")
                secs = (d1 - d0).total_seconds()
                if secs < 0:
                    secs += 86400
                waits.append({"log": name, "from": hh[0], "to": hh[-1],
                              "minutes": round(secs / 60, 1), "timed_out": "TIMEOUT" in txt})
    out["pipeline_step_totals"] = {
        k: {"runs": len(v), "total_s": sum(x["s"] for x in v),
            "typical_s": round(sum(x["s"] for x in v) / len(v), 1), "detail": v}
        for k, v in agg.items() if v}
    out["queue_waits"] = waits

    # ---- scripted rounds: PERF_LOG.jsonl is the source the next audit reads --------
    if a.perf_log and os.path.exists(a.perf_log):
        rounds = []
        for line in open(a.perf_log, encoding="utf-8"):
            line = line.strip()
            if line:
                try:
                    rounds.append(json.loads(line))
                except ValueError:
                    pass
        per = {}
        for r in rounds:
            for k, v in (r.get("steps") or {}).items():
                per.setdefault(k, []).append(v)
        out["scripted_rounds"] = rounds
        out["scripted_step_stats"] = {
            k: {"rounds": len(v), "total_s": round(sum(v), 1),
                "typical_s": round(sum(v) / len(v), 1)}
            for k, v in sorted(per.items(), key=lambda x: -sum(x[1]))}

    # deliverable mtimes: the real end-to-end wall time per project
    if a.projects:
        for d in sorted(glob.glob(os.path.join(a.projects, "*"))):
            if not os.path.isdir(d):
                continue
            files = []
            for f in glob.glob(os.path.join(d, "**", "*"), recursive=True):
                if os.path.isfile(f) and "/backup/" not in f and not f.endswith((".pyc",)):
                    files.append((os.path.getmtime(f), os.path.basename(f)))
            if files:
                files.sort()
                out.setdefault("project_mtimes", {})[os.path.basename(d)] = {
                    "first": str(ts(files[0][0])), "last": str(ts(files[-1][0])),
                    "span_min": round((files[-1][0] - files[0][0]) / 60, 1),
                    "first_file": files[0][1], "last_file": files[-1][1]}

    if a.table:
        span = sum(v["span_min"] for v in out.get("sessions", {}).values()) or 1.0
        trows = []

        def add(step, count, minutes, note):
            trows.append({"step": step, "count": count, "min": round(minutes, 1),
                          "typical": round(minutes / count, 1) if count else None,
                          "share": round(100.0 * minutes / span, 1), "note": note})

        tm = out["tool_minutes_by_tool"]
        tc = out["tool_calls_by_tool"]
        add("model turn waits", sum(v["turns"] for v in out["sessions"].values()),
            out["model_minutes"], "state.db gap between a tool result and the next assistant message")
        for name in ("terminal", "vision_analyze", "execute_code", "process_manage"):
            if name in tm:
                add(name, tc.get(name, 0), tm[name], "tool-call wall time from state.db")
        for k, v in out["pipeline_step_totals"].items():
            add(k, v["runs"], v["total_s"] / 60, "self-reported by the build logs")
        for w in waits:
            add("colab queue wait", 1, w["minutes"],
                f"{w['log']} {w['from']}->{w['to']}" + (" TIMEOUT" if w["timed_out"] else ""))
        add("vision timeouts", out["vision_timeouts"], 0.0, "count only, the wasted time is inside vision_analyze")
        print("| step | count | total min | typical min | share of night | source |")
        print("|---|---|---|---|---|---|")
        for r in sorted(trows, key=lambda x: -x["min"]):
            print(f"| {r['step']} | {r['count']} | {r['min']} | {r['typical']} | {r['share']}% | {r['note']} |")
    print(json.dumps(out, indent=1, ensure_ascii=False))
    if a.json:
        os.makedirs(os.path.dirname(a.json) or ".", exist_ok=True)
        json.dump(out, open(a.json, "w"), indent=1, ensure_ascii=False)


if __name__ == "__main__":
    main()
