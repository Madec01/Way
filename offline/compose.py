"""Deterministic phrase-first choreography. Run only on an analysis JSON."""

import argparse, json, math
from pathlib import Path
from bisect import bisect_right
import numpy as np
from scipy.ndimage import gaussian_filter1d
from jsonschema import Draft202012Validator

modes = ("accessible", "normal", "expert", "rift")
schema = Draft202012Validator(
    json.loads(Path(__file__).with_name("rift.schema.json").read_text())
)


def r(x):
    return round(float(x), 4)


def path(segments, side, mode, melodia):
    start, end = segments[0]["time"], segments[-1]["end"]
    dt = end - start
    ts = np.linspace(start, end, max(9, math.ceil(dt * 14)))

    def pitch(t):
        seg = min(segments, key=lambda n: max(0, n["time"] - t, t - n["end"]))
        observed = melodia[min(len(melodia) - 1, round(t / 0.049887))]
        p = seg["pitch"]
        if observed["hz"] > 0 and observed["confidence"] > 0:
            measured = 69 + 12 * math.log2(observed["hz"] / 440)
            if abs(measured - p) < 1.25:
                return measured
        return p

    curve = gaussian_filter1d(
        [float(pitch(t)) for t in ts], max(1, 0.17 * len(ts) / dt), mode="nearest"
    )
    span = min(0.33, 0.19 * dt) * (0.77 if not mode else 1)
    y = 0.555 - np.tanh((curve - np.median(curve)) / 3) * span
    # Enforce forward motion and cap vertical velocity before rounding.
    for i in range(1, len(ts)):
        bound = 0.39 * (ts[i] - ts[i - 1])
        y[i] = np.clip(y[i], y[i - 1] - bound, y[i - 1] + bound)
    y = gaussian_filter1d(y, 1)
    return [
        dict(
            time=r(t),
            x=r(0.5 + side * (0.335 - min(0.21, dt * 0.136) * (t - start) / dt)),
            y=r(v),
        )
        for t, v in zip(ts, y)
    ]


def effects(d):
    fx = []

    def cue(t, k, v, end=None):
        item = dict(time=t, type=k, value=r(v))
        if end:
            item["end"] = end
        fx.append(item)

    for e in d["energy"]:
        cue(e["time"], "intensity", min(1, e["intensity"] ** 2 * 2))
        if e["bass"] > 0.28:
            cue(e["time"], "bass", e["bass"])
        if e["intensity"] < 0.1:
            cue(e["time"], "silence", 1)
    for e in d["accents"]:
        if e["type"] in ("kick", "snare"):
            cue(e["time"], e["type"], e["importance"])
    for e in d["sections"]:
        if e["kind"] == "drop":
            cue(e["time"], "drop", 1)
        if e["kind"] == "build":
            cue(e["time"], "rise", 0.75, e["end"])
    for p in d["phrases"]:
        for i, s in enumerate(p["segments"]):
            if s["end"] - s["time"] > 0.65:
                cue(s["time"], "halo", s["confidence"], s["end"])
            if i and p["contour"][i - 1] > 0:
                cue(p["segments"][i - 1]["time"], "rise", p["confidence"], s["time"])
    return sorted(fx, key=lambda e: e["time"])


def compose(d, mode, track="boss1"):
    notes = []
    pool = []
    duration = d["duration"]
    beats = d["beats"]

    def candidate(n, kind, weight, source, **extra):
        if n["time"] < 1.6 or n["time"] >= duration - 0.36:
            return
        pool.append(
            (
                weight,
                dict(
                    time=n["time"],
                    end=n["time"],
                    kind=kind,
                    confidence=n["confidence"],
                    source=source,
                    sourceId=n["id"],
                    **extra,
                ),
            )
        )

    # Keep the editor's global recovery floor even on local accelerations.
    floor = min(
        0.47,
        max(
            (0.32, 0.24, 0.18, 0.18)[mode],
            60 / d["bpm"] * (0.82, 0.66, 0.48, 0.42)[mode],
        ),
    )
    used = {}
    for p in d["phrases"]:
        seg = p["segments"]
        motif = p.get("motif", p["id"])
        side = used.setdefault(motif, 1 if seg[0]["pitch"] >= 61 else -1)
        if p["confidence"] >= 0.55 and p["contour"]:
            candidates = [
                seg[i : i + k]
                for i in range(len(seg))
                for k in range(2, min(len(seg) - i, 4) + 1)
            ]
            possible = [
                s
                for s in candidates
                if 0.95 <= s[-1]["end"] - s[0]["time"] <= (2.65, 4.2, 5.6, 5.6)[mode]
                and max(abs(a["pitch"] - b["pitch"]) for a, b in zip(s, s[1:])) <= 9
            ]
            if possible:
                s = max(
                    possible,
                    key=lambda q: (
                        sum(v["confidence"] for v in q)
                        + 0.3 * (q[-1]["end"] - q[0]["time"])
                    ),
                )
                if mode or p["confidence"] > 0.62:
                    candidate(
                        dict(p, time=s[0]["time"]),
                        "flow",
                        2 + p["confidence"],
                        "phrase",
                        path=path(s, side, mode, d["melodia"]),
                        preferred=side,
                        motif=motif,
                    )
                    if pool and pool[-1][1]["sourceId"] == p["id"]:
                        item = pool[-1][1]
                        item["end"] = s[-1]["end"]
                        final = next(
                            (
                                a
                                for a in d["accents"]
                                if abs(a["time"] - item["end"]) < 0.095
                                and a["importance"] > 0.65
                            ),
                            None,
                        )
                        if mode >= 2 and final:
                            item.update(
                                finishDirection="up-right" if side > 0 else "up-left",
                                finalAccent=final["id"],
                            )
        for i, s in enumerate(seg):
            if s["confidence"] < (0.54, 0.44, 0.42, 0.40)[mode]:
                continue
            n = dict(s, id=s["ids"][0])
            if s["end"] - s["time"] >= 0.62:
                candidate(
                    n, "tap", 0.22 + s["confidence"] * 0.71, "melody", preferred=-side
                )
            if 0.62 < s["end"] - s["time"] < 3.9:
                candidate(n, "hold", 1.18 + s["confidence"], "sustain", preferred=side)
                if pool and pool[-1][1]["sourceId"] == n["id"]:
                    pool[-1][1]["end"] = s["end"]
            else:
                candidate(
                    n,
                    "tap",
                    0.18 + s["confidence"] * 0.71,
                    "melody",
                    preferred=side if i % 2 == 0 else -side,
                )
    # Bring out secondary instrumental lines between drum hits. Keep the
    # strongest voice per onset and leave the lower-density sections open.
    if mode >= 2:
        for v in d["notes"]:
            if v["duration"] < .105 or v["confidence"] < (.45 if mode == 2 else .35):
                continue
            if v["amplitude"] < (.42 if mode == 2 else .31):
                continue
            candidate(v, "tap", .32 * v["confidence"] + .49 * v["amplitude"],
                      "melody", preferred=1 if v["pitch"] >= 60 else -1)
    # A note attack can corroborate an independent percussion transient.
    for a in d["accents"]:
        t = a["time"]
        strength = a["importance"]
        if strength < (0.48, 0.33, 0.26, 0.21)[mode]:
            continue
        cut = (
            a["type"] in ["snare", "impact", "cymbal"]
            and strength > (0.79, 0.70, 0.645, 0.61)[mode]
            and t > 3
            and (t > 8 or a["strength"] > 0.83)
        )
        both = next(
            (
                n
                for n in d["notes"]
                if abs(t - n["time"]) < 0.043
                and n["confidence"] > 0.44
                and n["duration"] > 0.12
            ),
            None,
        )
        candidate(
            a,
            "cut" if cut else "tap",
            strength + 0.06 * int(a["syncopated"]),
            a["type"],
            pair=both["id"] if both else None,
        )
    for weight, n in sorted(pool, key=lambda e: -e[0]):
        t = n["time"]
        i = max(0, bisect_right(beats, t) - 1)
        beat = 60 / d["tempo"][i]["bpm"]
        section = d["sections"][
            max(0, bisect_right([s["time"] for s in d["sections"]], t) - 1)
        ]
        loud = section["intensity"]
        if (
            section["kind"] == "silence"
            or section["intensity"] < 0.10
            or n["end"] > duration - 0.28
        ):
            continue
        spacing = max(
            (0.395, 0.205, 0.151, 0.119)[mode], beat * (1.14, 0.65, 0.44, 0.32)[mode] * (1.43 - loud)
        )
        if loud < .38 or section["kind"] in ("intro", "break"):
            spacing = max(spacing, beat * (.92, .74, .6, .48)[mode])
        if any(abs(q["time"] - t) < spacing for q in notes):
            continue
        ongoing = [q for q in notes if q["time"] < n["end"] and q["end"] > t]
        if ongoing and (
            not mode or n["kind"] in ("hold", "flow") or mode == 1 and weight < 0.55
        ):
            continue
        if (
            ongoing
            and n["source"] == "melody"
            and any(t - q["time"] < 0.62 or q["end"] - t < 0.28 for q in ongoing)
        ):
            continue
        if any(
            n["kind"] == "cut"
            and q["kind"] == "cut"
            and abs(t - q["time"]) < beat * (2.25, 1.35, 0.9, 0.75)[mode]
            for q in notes
        ):
            n["kind"] = "tap"

        def free(side):
            for q in notes:
                if q["side"] != side:
                    continue
                a, b = sorted([n, q], key=lambda v: v["time"])
                gap = max(
                    floor,
                    (0.39, 0.32, 0.255, 0.205)[mode],
                    beat * (0.88, 0.67, 0.5, 0.42)[mode],
                ) + (0.11 if a["kind"] in ("cut", "flow", "hold") else 0)
                if b["time"] - a["end"] < gap:
                    return False
            return True

        pattern = [-1, 1, 1, -1, 1, -1, -1, 1]
        pos = round(
            8 * (t - section["time"]) / max(0.1, section["end"] - section["time"])
        )
        pref = n.pop("preferred", pattern[pos % 8])
        if mode == 3 and n["kind"] in ("tap", "cut"):
            # Switch responsibilities every eight bars, never mid-chord.
            rhythm = -1 if (i // 32) % 2 == 0 else 1
            pref = -rhythm if n["source"] in ("melody", "instrument") else rhythm
        side = pref if free(pref) else -pref
        if not free(side):
            continue
        if n["kind"] == "flow" and side != pref:
            for point in n["path"]:
                point["x"] = r(1 - point["x"])
            if n.get("finishDirection"):
                n["finishDirection"] = "up-right" if side > 0 else "up-left"
        pair = n.pop("pair", None)
        double = (
            pair
            and mode
            and free(-side)
            and weight > (0.99, 0.68, 0.57, 0.49)[mode]
            and t > 8
            and not any("pairId" in v and abs(v["time"] - t) < (3, 2.5, 1.95, 1.4)[mode] for v in notes)
        )
        if double:
            n["pairId"] = pair
        for s in [side, -side] if double else [side]:
            note = dict(n, side=s)
            if n["kind"] == "cut":
                if double and mode == 1:
                    note["kind"] = "tap"
                else:
                    angle = (
                        "down"
                        if mode >= 2 and loud > 0.53 and n["source"] == "snare"
                        else "up"
                    )
                    note["direction"] = (
                        "up"
                        if mode and t > 24 and n["source"] == "impact"
                        else angle + ("-left" if s < 0 else "-right")
                    )
            notes.append(note)
    # Reinforce independent, coincident transcription and percussion onsets.
    if mode:
        for n in list(notes):
            t = n["time"]
            if n["kind"] != "tap" or n["source"] == "melody" or t < 14:
                continue
            if any(
                ("pairId" in q and abs(q["time"] - t) < 3)
                or (q["side"] != n["side"] and q["time"] - 0.57 < t < q["end"] + 0.57)
                for q in notes
            ):
                continue
            support = next(
                (
                    v
                    for v in d["notes"]
                    if abs(v["time"] - t) < 0.052
                    and v["amplitude"] > (0.55 if mode == 1 else 0.43)
                    and v["confidence"] > 0.38
                ),
                None,
            )
            if support:
                n["pairId"] = support["id"]
                notes.append(dict(n, side=-n["side"]))
    result = dict(
        version=2,
        track=track,
        name={
            "boss1": "Boss 1",
            "boss3": "Boss 3",
            "mywork": "Mywork",
            "28012022": "28012022 · Remastered",
            "desert3": "Desert 3",
            "attraction2": "Attraction 2",
            "evi6": "EVI 6",
            "zen": "Zen",
        }.get(track, track),
        difficulty=modes[mode],
        edition=30,
        audio=d["audio"],
        bpm=d["bpm"],
        beats=beats,
        fx=effects(d),
        spectrum=d.get("spectrum"),
        notes=sorted(notes, key=lambda n: n["time"]),
    )
    schema.validate(result)
    return result


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("analysis", type=Path)
    p.add_argument("folder", type=Path)
    p.add_argument("--track", default="boss1")
    a = p.parse_args()
    d = json.loads(a.analysis.read_text())
    a.folder = a.folder / "v30"
    a.folder.mkdir(exist_ok=True, parents=True)
    from collections import Counter

    for m, k in enumerate(modes):
        level = compose(d, m, a.track)
        print(k, len(level["notes"]), Counter(n["kind"] for n in level["notes"]))
        (a.folder / (k + ".rift.json")).write_text(
            json.dumps(level, separators=(",", ":"))
        )
