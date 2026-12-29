"""Fuse independent estimates without quantizing notes onto the drum grid."""

import numpy as np
from pathlib import Path
import json, argparse


H = 220 / 44100


def r(x):
    return round(float(x), 4)


def unit(x):
    return r(max(0, min(1, x)))


def midi_data(path, attacks, duration):
    import pretty_midi

    midi = pretty_midi.PrettyMIDI(str(path))
    events = [
        (n.start, n.end, n.pitch, n.velocity / 127, [])
        for part in midi.instruments
        if not part.is_drum
        for n in part.notes
    ]
    starts = np.unique([n.start for part in midi.instruments for n in part.notes])
    if not len(events) or midi.get_end_time() > duration + 0.1:
        raise ValueError("MIDI duration mismatch or no pitched notes")
    error = [min(abs(attacks - t)) for t in starts]
    if np.median(error) > 0.055 or np.quantile(error, 0.85) > 0.14:
        raise ValueError("Verify MIDI alignment before use")
    return events, midi


def analyze(cache, midi_path=None, source=None):
    d = dict(np.load(cache))
    audio = json.loads(str(d["audio"]))
    duration = float(d["duration"])
    flux, drums, bands = d["flux"], d["drums"], d["bands"]
    # Centered 1024-sample onset envelope: locally refine the peak towards its leading edge.
    norm = np.quantile(flux, 0.985) + 1e-7
    attack_ids = []
    for f in d["onset"]:
        j = max(0, int(f) - 3)
        if attack_ids and (j - attack_ids[-1]) * H < 0.074:
            if flux[f] > flux[attack_ids[-1] + 3]:
                attack_ids[-1] = j
        else:
            attack_ids.append(j)
    times = np.array(attack_ids) * H
    if len(times) < 2:
        raise ValueError("Insufficient onsets")
    if source:
        from transients import transients
        peaks = transients(source, audio["sha256"])
        for j, t in enumerate(times):
            if len(peaks):
                nearest = peaks[np.argmin(abs(peaks - t))]
                if abs(t - nearest) <= 0.026:
                    times[j] = nearest
    ticks = d["ticks"].astype(float)
    lb = d["lb"] * H
    raw = json.loads(str(d["events"]))
    midi = None
    if midi_path:
        raw, midi = midi_data(midi_path, times, duration)
        ticks = midi.get_beats()
    if len(ticks) < 2:
        raise ValueError("Insufficient beats")
    beats = []
    agreement = []
    for t in ticks:
        near = times[np.argmin(abs(times - t))]
        adjusted = near if not midi and abs(near - t) < 0.045 else t
        if beats and adjusted - beats[-1] < 0.14:
            continue
        beats.append(r(adjusted))
        agreement.append(
            unit(
                0.35
                + 0.35 * (len(lb) > 0 and min(abs(lb - t)) < 0.055)
                + 0.3 * (abs(near - t) < 0.05)
            )
        )
    dt = np.diff(beats)

    def period(t):
        i = np.searchsorted(beats, t)
        return float(np.median(dt[max(0, i - 3) : i + 3]))

    grid = np.array(beats)
    accents = []
    ceilings = np.quantile(bands, 0.97, axis=1) + 1e-6
    for j, idx in enumerate(attack_ids):
        t = times[j]
        f = idx + 3
        after = bands[:, idx : idx + 12].mean(axis=1) / ceilings
        before = bands[:, max(0, idx - 12) : max(1, idx)].mean(axis=1) / ceilings
        bass, mid, high = after
        band = ["bass", "mid", "high"][np.argmax(after - before)]
        strength = unit(flux[f] / norm)
        ratio = drums[f] / (flux[f] + 0.01)
        if ratio < 1.04:
            kind = "instrument"
        elif bass > 0.48 and bass - before[0] > 0.24:
            kind = "kick"
        elif high > 0.75 and mid > 0.52:
            kind = "snare"
        elif high > 0.5:
            kind = "cymbal" if strength > 0.78 else "hat"
        elif strength > 0.67:
            kind = "impact"
        else:
            kind = "instrument"
        offset = min(abs(grid - t)) / period(t)
        importance = unit(
            0.64 * strength
            + 0.15 * min(ratio / 1.6, 1)
            + 0.12 * (offset < 0.13)
            + 0.09 * (kind in ["snare", "kick", "impact"])
        )
        accents.append(
            dict(
                id="a" + str(j),
                time=r(t),
                strength=strength,
                band=band,
                type=kind,
                importance=importance,
                confidence=unit(0.22 + 0.39 * strength + 0.15 * abs(ratio - 1)),
                syncopated=bool(0.23 < offset < 0.57 and importance > 0.47),
            )
        )
    weights = [
        sum(a["importance"] for a in accents if abs(a["time"] - t) < 0.066)
        for t in beats
    ]
    phase = int(np.argmax([sum(weights[i::4]) for i in range(4)]))
    measures = list(map(r, midi.get_downbeats())) if midi else beats[phase::4]
    subdivisions = [
        r(a + u * (b - a)) for a, b in zip(beats, beats[1:]) for u in [0.25, 0.5, 0.75]
    ]
    tempo = [
        dict(
            time=t,
            bpm=r(60 / period(t)),
            confidence=agreement[i],
            strong=any(abs(m - t) < 0.04 for m in measures),
        )
        for i, t in enumerate(beats)
    ]
    pitch = d["pitch"]
    pc = d["pc"]
    notes = []
    if source and not midi:
        def align(entry):
            t, *rest = entry
            near = times[np.argmin(abs(times - t))]
            if abs(near - t) < 0.038 and rest[0] - near > 0.081:
                t = near
            return [t, *rest]
        raw = list(map(align, raw))
    for start, end, p, amp, bends in sorted(raw, key=lambda a: a[:3]):
        start = r(max(0, start))
        end = r(min(duration, end))
        if end - start < 0.08:
            continue
        sl = slice(int(start / H), int(end / H))
        f = pitch[sl]
        good = (f > 0) & (pc[sl] > 0)
        match = np.abs(69 + 12 * np.log2(np.maximum(1, f) / 440) - p) < 0.85
        support = np.mean(match & good)
        notes.append(
            dict(
                id="n" + str(len(notes)),
                time=start,
                end=end,
                duration=r(end - start),
                pitch=int(p),
                amplitude=unit(amp),
                bends=(bends or [])[::5],
                confidence=1 if midi else unit(0.84 * amp + 0.47 * support),
                support=unit(support),
                sustained=end - start >= 0.46,
            )
        )
    # Merge successive estimates of one pitch. Prefer candidates backed by both engines.
    lead = []
    for n in notes:
        if n["pitch"] < 48 or n["confidence"] < 0.41:
            continue
        if lead and n["time"] < lead[-1]["end"] - 0.06:
            if n["confidence"] < lead[-1]["confidence"] + 0.17:
                continue
            if n["time"] - lead[-1]["time"] < 0.13:
                lead.pop()
            else:
                lead[-1]["end"] = n["time"]
        if (
            lead
            and n["pitch"] == lead[-1]["pitch"]
            and n["time"] - lead[-1]["end"] < 0.13
        ):
            lead[-1]["end"] = max(lead[-1]["end"], n["end"])
            lead[-1]["ids"].append(n["id"])
        else:
            lead.append(
                dict(
                    time=n["time"],
                    end=n["end"],
                    pitch=n["pitch"],
                    ids=[n["id"]],
                    confidence=n["confidence"],
                )
            )
    groups = []
    for n in lead:
        if (
            not groups
            or n["time"] - groups[-1][-1]["end"] > 0.32
            or n["end"] - groups[-1][0]["time"] > 6.1
            or abs(n["pitch"] - groups[-1][-1]["pitch"]) > 10
        ):
            groups.append([])
        groups[-1].append(n)
    phrases = []
    for group in groups:
        t = group[0]["time"]
        end = group[-1]["end"]
        intervals = np.diff([n["pitch"] for n in group]).tolist()
        rhythm = [round((n["time"] - t) / period(t), 1) for n in group]
        phrase = dict(
            id="p" + str(len(phrases)),
            time=t,
            end=end,
            contour=intervals,
            rhythm=rhythm,
            legato=len(group) > 1
            and all(b["time"] - a["end"] < 0.15 for a, b in zip(group, group[1:])),
            segments=group,
            confidence=r(np.mean([n["confidence"] for n in group])),
        )
        for old in phrases:
            if len(group) < 2 or len(old["rhythm"]) != len(group):
                continue
            if (
                max(abs(np.subtract(old["rhythm"], rhythm))) < 0.35
                and max(abs(np.subtract(old["contour"], intervals))) <= 2
            ):
                phrase["motif"] = old.get("motif", old["id"])
                phrase["variant"] = old["contour"] != intervals
                break
        for seg in group:
            for ident in seg["ids"]:
                notes[int(ident[1:])]["phrase"] = phrase["id"]
        phrases.append(phrase)
    envelope = []
    for i in range(0, bands.shape[1], 40):
        vals = bands[:, i : i + 40].mean(axis=1) / ceilings
        envelope.append(
            dict(
                time=r(i * H),
                bass=unit(vals[0]),
                mid=unit(vals[1]),
                high=unit(vals[2]),
                intensity=unit(vals @ [0.38, 0.42, 0.2]),
            )
        )
    # Compare successive bars via average chroma and within-bar attack pattern.
    sections = []
    vectors = []
    edges = sorted(set([0] + [m for m in measures if m < duration] + [r(duration)]))
    for a, b in zip(edges, edges[1:]):
        env = [v for v in envelope if a <= v["time"] < b]
        energy = r(np.mean([v["intensity"] for v in env])) if env else 0
        last = sections[-1]["intensity"] if sections else 0
        kind = (
            "intro"
            if a < 2
            else "outro"
            if b > duration - 0.5
            else "silence"
            if energy < 0.035
            else "drop"
            if energy - last > 0.17 and energy > 0.48
            else "build"
            if energy - last > 0.075
            else "calm"
            if energy < 0.33
            else "pulse"
        )
        chroma = d["chroma"][:, int(a * 50) : max(int(a * 50) + 1, int(b * 50))].mean(
            axis=1
        )
        hist = np.histogram(times[(times >= a) & (times < b)], bins=16, range=(a, b))[0]
        density = int(hist.sum())
        if kind == "pulse":
            if (
                density >= 5
                and len(sections) > 1
                and (
                    sections[-1]["attacks"] <= 2
                    or density >= max(10, sections[-1]["attacks"] * 3)
                )
            ):
                kind = "drop"
            elif energy < 0.42 or density <= 1 and energy < 0.5:
                kind = "calm"
            elif len(sections) > 2 and energy - sections[-3]["intensity"] > 0.07:
                kind = "build"
        vec = np.r_[
            chroma / (np.linalg.norm(chroma) + 1e-7),
            hist / (np.linalg.norm(hist) + 1e-7),
        ]
        seq = dict(
            time=a,
            end=b,
            kind=kind,
            intensity=energy,
            attacks=density,
            chroma=list(map(r, chroma)),
        )
        if vectors:
            scores = np.array(vectors) @ vec / 2
            if max(scores) > 0.89:
                seq["repeat"] = int(np.argmax(scores))
        sections.append(seq)
        vectors.append(vec)
    # Some masters keep a narrow dynamic range. Find sustained returns
    # after a quieter passage, relative to this track's own upper quartile.
    if len(sections) >= 12 and not any(s["kind"] == "drop" for s in sections):
        levels = np.array([s["intensity"] for s in sections])
        upper = np.quantile(levels, 0.75)
        previous = -20
        for i in range(4, len(sections) - 2):
            s = sections[i]
            before = levels[i-4:i].mean()
            after = levels[i:i+3].mean()
            if (s["time"] - previous > 16 and s["attacks"] >= 4
                and levels[i] - levels[i-1] > 0.035
                and after >= max(0.26, 0.85 * upper)
                and after - before > max(0.09, 0.24 * upper)):
                s["kind"] = "drop"
                s["detection"] = "relative-return"
                previous = s["time"]
    return dict(
        version=2,
        audio=audio,
        duration=r(duration),
        bpm=r(480 / np.median(grid[8:] - grid[:-8]))
        if len(grid) > 8
        else r(60 / np.median(dt)),
        essentiaBpm=r(d["bpm"]),
        rhythmConfidence=r(d["conf"]),
        beats=beats,
        measures=measures,
        subdivisions=subdivisions,
        tempo=tempo,
        accents=accents,
        notes=notes,
        phrases=phrases,
        sections=sections,
        energy=envelope,
        # Three normalized channels, interleaved at ~40 Hz, sampled from the mix.
        spectrum=dict(step=5 * H, rgb=np.minimum(255, np.rint(
            bands[:, :bands.shape[1]//5*5].reshape(3, -1, 5).mean(axis=2).T /
            ceilings * 255)).astype(int).flatten().tolist()),
        melodia=[
            dict(time=r(i * H), hz=r(pitch[i]), confidence=r(pc[i]))
            for i in range(0, len(pitch), 10)
        ],
        midiTracks=[
            dict(
                program=i.program,
                name=i.name,
                drums=i.is_drum,
                notes=[
                    dict(
                        time=r(n.start),
                        end=r(n.end),
                        pitch=n.pitch,
                        velocity=n.velocity,
                    )
                    for n in i.notes
                ],
            )
            for i in midi.instruments
        ]
        if midi
        else [],
        midiTempo=[list(map(r, a)) for a in midi.get_tempo_changes()] if midi else None,
    )


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("cache")
    p.add_argument("output")
    p.add_argument("--midi")
    p.add_argument("--source", type=Path)
    a = p.parse_args()
    result = analyze(a.cache, a.midi, a.source)
    Path(a.output).write_text(
        json.dumps(result, allow_nan=False, separators=(",", ":"))
    )
    print(
        result["bpm"],
        [(k, len(result[k])) for k in ["notes", "accents", "beats", "phrases"]],
    )
