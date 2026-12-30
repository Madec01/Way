"""Private, source-local analysis for Atelier V3. No upload or auto-publication."""

import argparse
import hashlib
import itertools
import json
import math
import subprocess
from pathlib import Path

import numpy as np
from analyze import r, unit
from scipy.signal import correlate, correlation_lags
from transients import transients

SR = 24000
HOP = 48  # 2 ms
ROLES = (
    "drums",
    "kick",
    "snare",
    "hat",
    "bass",
    "lead",
    "secondary",
    "chords",
    "pads",
    "fx",
)
PITCHED = {"bass", "lead", "secondary", "chords", "pads"}


def digest(path):
    with path.open("rb") as f:
        return hashlib.file_digest(f, "sha256").hexdigest()


def read_audio(path):
    info = json.loads(
        subprocess.check_output(
            [
                "ffprobe",
                "-v",
                "error",
                "-select_streams",
                "a:0",
                "-show_entries",
                "stream=duration,sample_rate,channels,codec_name",
                "-of",
                "json",
                str(path),
            ]
        )
    )["streams"][0]
    raw = subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(path),
            "-map",
            "0:a:0",
            "-ac",
            "1",
            "-ar",
            str(SR),
            "-f",
            "f32le",
            "-",
        ]
    )
    x = np.frombuffer(raw, dtype="<f4")
    if len(x) < HOP or not np.isfinite(x).all():
        raise ValueError(f"{path.name}: empty or invalid audio")
    return {
        "sampleRate": int(info["sample_rate"]),
        "duration": len(x) / SR,
        "stream": info,
    }, x


def envelope(x):
    rms = np.sqrt(np.mean(np.square(x[: len(x) // HOP * HOP].reshape(-1, HOP)), axis=1))
    # Suppress low-level noise. Keep true silence, including the initial padding.
    ref = max(1e-8, float(np.percentile(rms, 99)), float(rms.max()) * 0.15)
    return np.minimum(1, rms / ref)


def attacks(env):
    # Compare energies over 20 ms rather than half-cycles of bass notes.
    filtered = np.convolve(env, np.ones(10) / 10, mode="full")[: len(env)]
    return np.maximum(0, filtered - np.pad(filtered, (10, 0))[:-10])


def alignment(master, stem):
    """Estimate constant offset *to add* to stem-local seconds. Never pad or trim."""
    x, y = attacks(master), attacks(stem)
    norm = np.linalg.norm(x) * np.linalg.norm(y)
    if norm < 1e-8:
        return {"suggestedOffset": None, "confidence": 0}
    corr = correlate(x, y, mode="full", method="fft") / norm
    lags = correlation_lags(len(x), len(y))
    choose = np.abs(lags) <= round(2 * SR / HOP)
    lags, corr = lags[choose], corr[choose]
    i = int(corr.argmax())
    other = np.max(corr[np.abs(lags - lags[i]) > 25], initial=0)
    score = float(corr[i])
    # Other similar peaks often indicate a repeated drum pattern.
    confidence = unit(0.5 * score + 1.6 * max(0, score - other))
    return {"suggestedOffset": r(lags[i] * HOP / SR), "confidence": confidence}


def event(event_type, t, end, importance, confidence, **extra):
    return dict(
        type=event_type,
        time=r(t),
        end=r(max(t, end)),
        importance=unit(importance),
        confidence=unit(confidence),
        **extra,
    )


def audio_events(path, source, x, env, pitch):
    duration = source["duration"]
    out = []
    indices = transients(path, source["sha256"])
    for t in indices:
        if t >= duration:
            continue
        j = int(t * SR / HOP)
        level = float(np.max(env[j : j + 20], initial=0))
        before = float(np.mean(env[max(0, j - 20) : j])) if j else 0
        # Reject the trailing partials of a decaying transient. A legato
        # change with no energy jump is handled by the pitch tracker.
        flux = float(np.mean(env[j : j + 15])) - before
        if level < 0.035 or flux < max(0.018, before * 0.15):
            continue
        if before < 0.01:
            crossing = np.flatnonzero(env[j : j + 11] >= max(0.01, level * 0.08))
            if len(crossing):
                t = (j + int(crossing[0])) * HOP / SR
        importance = 0.50 * level + 0.50 * max(0, flux)
        out.append(
            event(
                "onset",
                t,
                t,
                importance,
                0.42 + 0.45 * importance,
                intensity=unit(level),
                kind=source["role"],
            )
        )
    if source["role"] not in PITCHED or not np.any(env):
        return out
    # Prefer Basic Pitch for polyphony. An isolated monophonic part can instead
    # use a local spectral ridge, with deliberately lower confidence.
    if pitch == "basic":
        from basic_pitch.inference import predict

        _, _, events = predict(
            path,
            minimum_frequency=32,
            maximum_frequency=2100,
            minimum_note_length=85,
            frame_threshold=0.28,
            onset_threshold=0.45,
        )
        for t, end, p, amp, bends in events:
            if t >= duration or end <= t:
                continue
            end = min(end, duration)
            bends = [] if bends is None else list(bends)
            contour = [
                {
                    "time": r(t + (end - t) * i / max(1, len(bends) - 1)),
                    "pitch": r(p + b / 3),
                }
                for i, b in enumerate(bends)
                if i % 4 == 0 or i == len(bends) - 1
            ]
            out.append(note(t, end, p, amp, contour, unit(amp * 0.85 + 0.12)))
    else:
        out.extend(spectral_notes(x, env))
    return out


def note(t, end, pitch, amp, contour, confidence):
    return event(
        "note",
        t,
        end,
        0.78 * amp + 0.22 * min(1, end - t),
        confidence,
        pitch=r(pitch),
        intensity=unit(amp),
        contour=contour or [{"time": r(t), "pitch": r(pitch)}],
        articulation="sustained" if end - t >= 0.45 else "short",
    )


def spectral_notes(x, env):
    # Bounded memory on full compositions. Avoid mistaking every spectral bin
    # for a distinct voice. This fallback tracks only the strongest partial.
    size = 2048
    win = np.hanning(size)
    data = np.pad(x, size // 2)
    result = []
    group = []
    for j in range(0, len(x) + 480, 480):
        t = j / SR
        p = None
        if j < len(x) and env[min(len(env) - 1, j // HOP)] > 0.06:
            mag = np.abs(np.fft.rfft(data[j : j + size] * win, n=8192))
            freq = (np.argmax(mag[11:717]) + 11) * SR / 8192
            p = 69 + 12 * math.log2(freq / 440)
        if group and (p is None or abs(p - group[-1]["pitch"]) > 0.8):
            start = group[0]["time"]
            end = min(t, len(x) / SR)
            if end - start >= 0.08:
                amp = np.mean(env[round(start * 500) : round(end * 500)])
                result.append(
                    note(
                        start,
                        end,
                        np.median([v["pitch"] for v in group]),
                        amp,
                        group[::3],
                        0.48,
                    )
                )
            group = []
        if p is not None:
            group.append({"time": r(t), "pitch": r(p)})
    return result


def midi_data(path, role):
    import mido

    midi = mido.MidiFile(path)
    if midi.type == 2 or midi.ticks_per_beat <= 0:
        raise ValueError("MIDI must use a common PPQ clock")
    out, tempo, signatures = [], [], []
    active = {}
    now = 0
    for msg in midi:  # Mido merges tracks and integrates tempo events in seconds.
        now += msg.time
        if msg.type == "set_tempo":
            tempo.append({"time": r(now), "bpm": r(mido.tempo2bpm(msg.tempo))})
        elif msg.type == "time_signature":
            signatures.append(
                {"time": r(now), "meter": msg.numerator, "denominator": msg.denominator}
            )
        elif msg.type == "pitchwheel":
            for (channel, p), pending in active.items():
                if msg.channel == channel:
                    for _, _, contour in pending:
                        contour.append(
                            {"time": r(now), "pitch": r(p + 2 * msg.pitch / 8192)}
                        )
        elif msg.type in ("note_on", "note_off"):
            key = (msg.channel, msg.note)
            if msg.type == "note_on" and msg.velocity:
                amp = msg.velocity / 127
                active.setdefault(key, []).append(
                    (now, amp, [{"time": r(now), "pitch": msg.note}])
                )
                out.append(
                    event(
                        "onset",
                        now,
                        now,
                        amp,
                        1,
                        intensity=unit(amp),
                        kind=role,
                        pitch=msg.note,
                    )
                )
            elif active.get(key):
                start, amp, contour = active[key].pop(0)
                if now > start:
                    out.append(note(start, now, msg.note, amp, contour, 1))
    if not out:
        raise ValueError("No MIDI attacks")
    if now > 86400:
        raise ValueError("Invalid MIDI duration")
    env = np.zeros(int(now * 500) + 2, dtype=np.float32)
    for n in out:
        lo, hi = round(n["time"] * 500), round(n["end"] * 500) + 1
        env[lo:hi] = np.maximum(env[lo:hi], n["intensity"])
    return (
        {
            "sampleRate": None,
            "duration": r(now),
            "tempo": tempo,
            "signatures": signatures,
        },
        out,
        env,
    )


def sections(env, duration):
    last = 0
    for j in range(0, len(env), 500):
        t = j / 500
        if t >= duration:
            break
        window = env[j : j + 500]
        mean = float(np.sqrt(np.mean(np.square(window))))
        delta = mean - last
        kind = (
            "break"
            if delta < -0.35
            else "silence"
            if mean < 0.02
            else "drop"
            if j and delta > 0.25 and mean > 0.4
            else "rise"
            if j and delta > 0.1
            else "calm"
            if mean < 0.17
            else "pulse"
        )
        yield event(
            "section",
            t,
            min(duration, t + 1),
            max(mean, abs(delta)),
            0.42 + 0.4 * abs(delta),
            kind=kind,
            intensity=unit(mean),
        )
        last = mean


def phrases(events):
    # Keep polyphonic notes intact but use one voice for each contour.
    groups = []
    for n in sorted(
        (e for e in events if e["type"] == "note"),
        key=lambda n: (n["time"], -n["importance"], -n["pitch"]),
    ):
        if groups and n["time"] < groups[-1][-1]["end"] - 0.09:
            continue
        if (
            not groups
            or n["time"] - groups[-1][-1]["end"] > 0.36
            or n["end"] - groups[-1][0]["time"] > 6
        ):
            groups.append([])
        groups[-1].append(n)
    motifs = {}
    for group in groups:
        if len(group) < 2:
            continue
        a, b = group[0]["time"], group[-1]["end"]
        signature = tuple(
            (round(n["pitch"] - group[0]["pitch"]), round((n["time"] - a) * 10))
            for n in group
        )
        legato = all(
            right["time"] - left["end"] < 0.14
            for left, right in itertools.pairwise(group)
        )
        contour = [
            v
            for i, n in enumerate(group)
            for v in n["contour"]
            if i == len(group) - 1 or v["time"] < group[i + 1]["time"]
        ]
        phrase = event(
            "phrase",
            a,
            b,
            np.mean([n["importance"] for n in group]),
            np.mean([n["confidence"] for n in group]),
            contour=contour,
            pitch=group[0]["pitch"],
            articulation="legato" if legato else "detached",
            motif=motifs.setdefault(signature, len(motifs)),
        )
        yield phrase


def verify(path, expected):
    sha = digest(path)
    if expected and sha != expected:
        raise ValueError(f"{path.name}: fingerprint mismatch")
    return sha


def run(manifest, pitch="basic"):
    data = json.loads(manifest.read_text())
    if data["version"] != 1:
        raise ValueError("Unsupported manifest version")
    root = manifest.parent
    master = root / data["master"]
    audio, x = read_audio(master)
    audio["sha256"] = verify(master, data.get("audio", {}).get("sha256"))
    master_env = envelope(x)
    sources = []
    report = {"version": 1, "audio": audio, "sources": sources}
    existing = root / "analysis.json"
    if existing.exists():
        original = json.loads(existing.read_text())
        if original["audio"]["sha256"] != audio["sha256"]:
            raise ValueError("analysis.json does not match master")
        report.update(
            {
                k: original[k]
                for k in ("bpm", "beats", "measures", "tempo")
                if k in original
            }
        )
    if "grid" in data:
        grid = data["grid"]
        for field in ("anchor", "bpm", "meter"):
            if field in grid and (
                not isinstance(grid[field], (float, int))
                or not math.isfinite(grid[field])
            ):
                raise ValueError(f"Invalid grid {field}")
        if not (
            0 <= grid.get("anchor", 0) <= audio["duration"]
            and grid.get("bpm", 120) > 0
            and grid.get("meter", 4) > 0
        ):
            raise ValueError("Invalid beat grid")
        report["grid"] = grid
    for entry in data.get("sources", []):
        path = root / entry["path"]
        sid = entry["id"]
        role = entry["role"]
        if (
            not isinstance(sid, str)
            or not sid.strip()
            or any(s["id"] == sid for s in sources)
            or role not in ROLES
        ):
            raise ValueError(f"Unknown role or duplicate source {sid}")
        offset = float(entry.get("offset", 0))
        if not math.isfinite(offset):
            raise ValueError("Invalid source offset")
        s = {
            "id": sid,
            "role": role,
            "instrument": entry.get("instrument", role),
            "sha256": verify(path, entry.get("sha256")),
            "offset": offset,
            "warnings": [],
        }
        if path.suffix.lower() in {".mid", ".midi"}:
            meta, events, env = midi_data(path, role)
            s.update(meta, format="midi", midi=True)
        else:
            meta, y = read_audio(path)
            s.update(meta, format="audio")
            env = envelope(y)
            events = audio_events(path, s, y, env, pitch)
            if meta["sampleRate"] != audio["sampleRate"]:
                s["warnings"].append("different-sample-rate")
        if abs(meta["duration"] - audio["duration"]) > 0.05:
            s["warnings"].append("different-duration")
        align = alignment(master_env, env)
        s["alignment"] = align
        s["match"] = {
            "offset": align["suggestedOffset"] or 0,
            "confidence": align["confidence"],
        }
        if align["confidence"] < 0.4:
            s["warnings"].append("ambiguous-alignment")
        elif abs(align["suggestedOffset"] - offset) > 0.02:
            s["warnings"].append("possible-offset")
        events.extend(list(phrases(events)))
        events.extend(sections(env, meta["duration"]))
        events.sort(key=lambda e: (e["time"], e["type"], e.get("pitch", 0)))
        sequence = {}
        for e in events:
            key = f"{sid}:{e['type']}:{round(e['time'] * 10000)}"
            sequence[key] = sequence.get(key, 0) + 1
            e.update(sourceId=sid, role=role, id=f"{key}:{sequence[key]}")
        s["events"] = events
        sources.append(s)
    return report


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("manifest", type=Path)
    parser.add_argument("--out", type=Path)
    parser.add_argument("--pitch", choices=["basic", "spectral"], default="basic")
    args = parser.parse_args()
    report = run(args.manifest, args.pitch)
    out = args.out or args.manifest.with_name("stems.analysis.json")
    protected = {
        args.manifest.resolve(),
        args.manifest.with_name("analysis.json").resolve(),
    }
    files = json.loads(args.manifest.read_text())
    for name in [files["master"]] + [s["path"] for s in files.get("sources", [])]:
        protected.add((args.manifest.parent / name).resolve())
    if out.resolve() in protected:
        raise ValueError("Refusing to overwrite an input")
    out.write_text(json.dumps(report, ensure_ascii=False, allow_nan=False))
    for s in report["sources"]:
        print(s["id"], s["alignment"], s["warnings"], len(s["events"]))
