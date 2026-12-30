"""Final Battle Drop. Run with the extracted private archive and stems.analysis.json."""

from pathlib import Path
import numpy as np
import sys, json, hashlib, subprocess, math

root = Path(__file__).resolve().parents[1] / "tracks/finalbattle"
private = Path(sys.argv[1])
data = json.loads((private / "stems.analysis.json").read_text())
audio = data["audio"]
assert hashlib.sha256((root / "music.mp3").read_bytes()).hexdigest() == audio["sha256"]


def write(name, obj):
    p = root / (name + ".json")
    p.parent.mkdir(exist_ok=True, parents=True)
    p.write_text(json.dumps(obj, separators=(",", ":"), allow_nan=False))


def q(v):
    return round(float(v), 4)


def decode(p):
    return np.frombuffer(
        subprocess.check_output(
            [
                "ffmpeg",
                "-v",
                "error",
                "-i",
                p,
                "-ac",
                "1",
                "-ar",
                "12000",
                "-f",
                "f32le",
                "-",
            ]
        ),
        np.float32,
    )


def rms(y, hop):
    return np.mean(np.pad(y, (0, -len(y) % hop)).reshape(-1, hop) ** 2, axis=1) ** 0.5


def norm(y):
    return np.clip(y / max(0.002, np.percentile(y[y > 0.001], 96)), 0, 1)


# Integrate the actual MIDI tempo changes, including repeated tempo values.
tempo = data["sources"][1]["tempo"]
beats = []
for i, e in enumerate(tempo):
    end = tempo[i + 1]["time"] if i + 1 < len(tempo) else audio["duration"] - 0.134
    count = round((end - e["time"]) * e["bpm"] / 60)
    beats.extend(q(e["time"] + 0.134 + j * 60 / e["bpm"]) for j in range(count))
assert all(0.4 < b - a < 0.48 for a, b in zip(beats, beats[1:]))
tracks = {}
onsets = []
notes = []
sources = []
envelopes = {}
for s in data["sources"]:
    k = s["id"]
    m = s.get("midi", False)
    row = {
        field: s.get(field)
        for field in (
            "id",
            "instrument",
            "role",
            "sha256",
            "sampleRate",
            "duration",
            "midi",
        )
    }
    row.update(offset=0.134 if m else 0, events=[])
    if not m:
        y = decode(private / ("Final Battle Drop (" + s["instrument"] + ").mp3"))
        envelopes[k] = norm(rms(y, 600))[:4956]
    for e in s["events"]:
        if e["type"] != ("note" if m else "onset"):
            continue
        item = {
            a: e[a]
            for a in (
                "id",
                "type",
                "time",
                "end",
                "importance",
                "confidence",
                "pitch",
                "sourceId",
                "role",
            )
            if a in e
        }
        row["events"].append(item)
        event = dict(
            item,
            time=q(item["time"] + row["offset"]),
            end=q(item["end"] + row["offset"]),
        )
        tracks.setdefault(k, []).append(event)
        (notes if m else onsets).append(event)
    sources.append(row)
write("instruments", dict(version=1, audio=audio, sources=sources))


def band(*keys):
    return np.maximum.reduce([envelopes[k] for k in keys])


groups = [
    band("drums"),
    band("bass"),
    band("synth", "keyboard"),
    band("brass", "percussion"),
    band("strings", "woodwinds"),
    band("vocals", "backing-vocals", "fx"),
]
lights = [(a * 255).astype(int).tolist() for a in groups]
rgb = np.stack(
    [groups[1], np.maximum(groups[2], groups[4]), np.maximum(groups[0], groups[3])],
    axis=1,
)
spectrum = dict(
    step=0.05, rgb=(rgb * 255).astype(int).flatten().tolist(), battle=lights
)
drops = [63.658, 104.904, 183.658, 194.248, 223.808]
fx = [dict(type="drop", time=t, value=1) for t in drops]
for t in drops:
    fx.append(dict(type="rise", time=t - 4.42, end=t, value=0.9))
for k, typ in [("drums", "kick"), ("percussion", "snare"), ("brass", "halo")]:
    last = -1
    for e in tracks[k]:
        if e["time"] > last + 0.16 and e["importance"] > 0.15:
            last = e["time"]
            fx.append(dict(type=typ, time=last, value=q(min(1, e["importance"] * 1.6))))
for t in [92.4, 134.66, 178, 220.48]:
    fx.append(dict(type="silence", time=t, end=t + 1.6, value=0.72))
fx.sort(key=lambda e: e["time"])
onsets.sort(key=lambda e: e["time"])
notes.sort(key=lambda e: e["time"])
base = dict(
    version=2,
    track="finalbattle",
    name="Final Battle Drop",
    audio=audio,
    bpm=136,
    beats=beats,
)
write(
    "analysis",
    dict(
        **base,
        measures=beats[::4],
        tempo=[dict(time=q(e["time"] + 0.134), bpm=e["bpm"]) for e in tempo],
        accents=onsets,
        notes=notes,
        sections=[dict(time=t, end=t + 3, kind="drop") for t in drops]
    ),
)
# Hand-directed phrase boundaries. Handoffs and twin ribbons share a contour.
phrases = [
    (14.24, 19.51, "vocals", "right"),
    (29, 33.85, "strings", "left"),
    (38.95, 42.47, "synth", "right"),
    (49.55, 54.84, "vocals", "twin"),
    (55.73, 60.9, "strings", "left"),
    (78.65, 83.8, "strings", "right"),
    (93.19, 97.72, "strings", "left"),
    (115.73, 120.1, "synth", "right"),
    (128.97, 133.7, "backing-vocals", "relay"),
    (142.22, 146.58, "strings", "right"),
    (150.15, 154.6, "vocals", "left"),
    (162.47, 169.31, "vocals", "relay"),
    (173.08, 177.7, "backing-vocals", "twin"),
    (202.12, 207.28, "vocals", "right"),
    (211.03, 215.28, "synth", "left"),
    (230.44, 235.53, "backing-vocals", "right"),
]


def compose(d, solo, voyage):
    result = []

    def add(e, side, kind, end=None, **extra):
        n = dict(
            time=e["time"],
            end=e["time"] if end is None else end,
            side=side,
            kind=kind,
            source=e["sourceId"],
            stemId=e["sourceId"],
            sourceId=e["id"],
            confidence=e["confidence"],
            **extra
        )
        result.append(n)

    def closest(t):
        return min(onsets, key=lambda e: abs(t - e["time"]))

    for i, t in enumerate(drops):
        e = closest(t)
        assert e["time"] == t
        add(e, 1, "tap")
        if d and not solo:
            add(e, -1, "tap")
    for i, (a, b, k, style) in enumerate(phrases):
        if not voyage and i in (2, 4, 10, 14):
            continue
        melody = [n for n in tracks[k + "-midi"] if n["time"] <= b and n["end"] >= a]
        if not melody:
            continue
        if solo or d == 0:
            style = "right" if i % 2 == 0 else "left"
        if d == 0:
            b = min(b, a + 3.1)
        mid = q((a + b) / 2)

        def ribbon(l, r, side, duet):
            times = np.linspace(l, r, round((r - l) * 12) + 1)

            def pitch(t):
                weights = [
                    math.exp(
                        -min(40, (max(0, t - e["end"], e["time"] - t) / 0.38) ** 2)
                    )
                    * (0.2 + e["importance"])
                    for e in melody
                ]
                return np.average([e["pitch"] for e in melody], weights=weights)

            p = np.array([pitch(t) for t in times])
            u = (times - l) / (r - l)
            bend = np.tanh((p - p.mean()) / 7) * np.sin(np.pi * u) * 0.063
            while max(abs(np.diff(bend) / np.diff(times))) > 0.26:
                bend *= 0.8
            path = [
                dict(
                    time=q(t),
                    x=q(0.256 + v) + (0 if side == -1 else 0.5),
                    y=q(
                        0.77 - 0.35 * f
                        if (duet == "pass" or duet != "receive" and p[-1] >= p[0])
                        else 0.42 + 0.35 * f
                    ),
                )
                for t, v, f in zip(times, bend, u)
            ]
            add(dict(melody[0], time=l), side, "flow", r, path=path, duet=duet)

        if style == "relay":
            ribbon(a, mid, 1, "pass")
            ribbon(mid, b, -1, "receive")
        elif style == "twin":
            for hand in [-1, 1]:
                ribbon(a, b, hand, "twin")
        else:
            ribbon(a, b, 1 if style == "right" else -1, "single")

    def fits(t, end, side):
        for n in result:
            same = n["side"] == side
            gap = (
                [0.39, 0.31, 0.23, 0.195][d] + 0.06
                if same
                else [0.53, 0.32, 0.195, 0.145][d]
            )
            if n["kind"] == "flow":
                gap = 0.84 if same or solo else 0.48
            if n["kind"] == "hold":
                gap = 0.52 if same or solo else 0.25
            if t < n["end"] + gap and end > n["time"] - gap:
                if (
                    not same
                    and not solo
                    and d
                    and n["kind"] in ("flow", "hold")
                    and t > n["time"] + 0.56
                    and end < n["end"] - 0.62
                ):
                    continue
                return False
        return True

    for j, (t, k) in enumerate(
        [
            (21.3, "bass"),
            (40.71, "synth"),
            (135.97, "strings"),
            (190.99, "bass"),
            (240.2, "keyboard"),
            (244.41, "bass"),
        ]
    ):
        e = min(
            tracks[k + "-midi"],
            key=lambda x: abs(x["time"] - t) - 0.025 * (x["end"] - x["time"]),
        )
        side = 1 if j % 2 else -1
        if e["end"] - e["time"] > 0.6 and fits(e["time"], e["end"], side):
            add(e, side, "hold", e["end"])

    def rank(e):
        t = e["time"]
        k = e["sourceId"]
        drum = k in ["drums", "percussion"]
        beat = min(abs(t - x) for x in beats)
        return (
            e["importance"]
            + 0.38 * drum
            + 0.22 * (k == "brass")
            + (0.55 - 0.09 * d) * math.exp(-((beat / 0.042) ** 2))
        )

    for e in sorted(onsets, key=rank, reverse=True):
        t = e["time"]
        k = e["sourceId"]
        if (
            not 1.65 < t < 246
            or k == "fx"
            or e["importance"] < [0.28, 0.19, 0.12, 0.08][d]
        ):
            continue
        busy = any(
            a < t < b
            for a, b in [(60, 92.4), (104, 134.7), (183.6, 220.4), (223.3, 236.7)]
        )
        if not busy and rank(e) < [0.8, 0.57, 0.45, 0.36][d]:
            continue
        if any(n["kind"] == "flow" and n["time"] < t < n["end"] for n in result):
            if (
                k not in ("drums", "percussion", "bass", "brass")
                or e["importance"] < [1, 0.56, 0.37, 0.22][d]
            ):
                continue
        if any(
            abs(t - n["time"])
            < ([0.64, 0.35, 0.27, 0.18][d] if busy else [0.85, 0.51, 0.36, 0.25][d])
            for n in result
        ):
            continue
        hand = -1 if k in ("bass", "strings", "percussion") else 1
        if k == "drums":
            hand = [-1, 1, -1, 1, 1, -1, 1, -1][round((t - 0.134) * 136 / 60) % 8]
        if not fits(t, t, hand):
            hand = -hand
        if not fits(t, t, hand):
            continue
        cut = (
            k in ("brass", "percussion", "drums")
            and e["importance"] > [0.78, 0.65, 0.58, 0.54][d]
            and (k != "drums" or round((t - 0.134) * 136 / 60) % 4 in (1, 3))
        )
        if cut:
            add(e, hand, "cut", direction="up-right" if hand == 1 else "up-left")
        else:
            add(e, hand, "tap")
    return sorted(result, key=lambda n: (n["time"], n["side"]))


for d, mode in enumerate(["accessible", "normal", "expert", "rift", "voyage"]):
    v = mode == "voyage"
    level = dict(
        **base, edition=66, difficulty="normal" if v else mode, spectrum=spectrum, fx=fx
    )
    for solo in (False, True):
        score = compose(1 if v else d, solo, v)
        print(
            mode,
            solo,
            len(score),
            {
                k: sum(n["kind"] == k for n in score)
                for k in ("tap", "hold", "flow", "cut")
            },
        )
        if solo:
            level["soloNotes"] = score
        else:
            level["notes"] = score
    if v:
        level.update(variant="voyage", name="Final Battle Drop · Voyage")
    write(("" if v else "v30/") + mode + ".rift", level)
    if mode == "normal":
        write("normal.rift", level)
