"""Re-orchestrate the melodic voice for two thumbs with isolated Flow passages.

Run python offline/solo.py tracks/boss1 (or omit the folder for the catalogue).
No decoding or retiming. The backing track, beat map and effects stay shared.
"""
import json
import sys
from pathlib import Path
from compose import modes, schema


def arrange(chart, analysis):
    mode = modes.index(chart["difficulty"])
    source = chart["notes"]
    accents = analysis["accents"]
    # One prominent ribbon per phrase group. Prefer contour and confidence,
    # penalise masking strong drum attacks, especially double accents.
    spacing = (8, 9, 10, 10)[mode]
    selected = []
    candidates = []
    for n in source:
        if n["kind"] != "flow":
            continue
        curve = [p["y"] for p in n["path"]]
        span = max(curve) - min(curve)
        cost = sum(a["importance"] ** 2 for a in accents
                   if n["time"] - .55 < a["time"] < n["end"] + .55)
        merit = n["confidence"] + 2 * span - .13 * cost
        candidates.append((merit, n))
    for _, n in sorted(candidates, key=lambda pair: -pair[0]):
        if any(f["time"] - spacing < n["time"] < f["end"] + spacing
               or n["time"] <= f["time"] < n["end"] + spacing for f in selected):
            continue
        selected.append({k: v for k, v in n.items() if k not in ("finishDirection", "finalAccent")})

    def clear(n):
        for f in selected:
            gap = .8 if n["side"] == f["side"] else .55
            if n["end"] > f["time"] - gap and n["time"] < f["end"] + gap:
                return False
        return True

    notes = selected + [n for n in source if n["kind"] != "flow" and clear(n)]
    # For the other phrases play the actual melody. Restore attacks and
    # sustaining notes that were hidden under a ribbon in the full chart.
    gap = max((.36, .31, .255, .215)[mode], min(.47, 60 / chart["bpm"] * (.82,.66,.48,.42)[mode]))
    voices = {p["id"]: p for p in analysis["phrases"]}
    options = []
    for n in source:
        if n["kind"] != "flow" or any(n["time"] == f["time"] for f in selected):
            continue
        for s in voices[n["sourceId"]]["segments"]:
            if not n["time"] <= s["time"] < n["end"]:
                continue
            hold = .65 <= s["end"] - s["time"] <= 2.4
            options.append((s["confidence"] + .22, n["side"], dict(
                source="sustain" if hold else "melody", sourceId=s["ids"][0],
                time=s["time"], end=s["end"] if hold else s["time"],
                kind="hold" if hold else "tap", confidence=s["confidence"])))
        for a in accents:
            if n["time"] <= a["time"] < n["end"] and a["importance"] >= (.64,.51,.44,.38)[mode]:
                options.append((a["importance"], -n["side"], dict(
                    source=a["type"], sourceId=a["id"], time=a["time"], end=a["time"],
                    kind="tap", confidence=a["confidence"])))
    for _, preferred, n in sorted(options,key=lambda item:-item[0]):
        if n["end"] > chart["audio"]["duration"]-.28:
            continue
        if any(abs(q["time"]-n["time"]) < (.39,.24,.17,.13)[mode] for q in notes):
            continue
        for side in (preferred,-preferred):
            n["side"]=side
            if not clear(n):
                continue
            if all(q["side"] != side or
                   q["time"] >= n["end"] + gap + (.09 if n["kind"] == "hold" else 0) or
                   n["time"] >= q["end"] + gap + (.09 if q["kind"] != "tap" else 0)
                   for q in notes):
                notes.append(n)
                break
    result = {k: chart[k] for k in ("version","track","difficulty","audio","bpm")}
    result.update(arrangement="solo", notes=sorted(notes,key=lambda n:n["time"]))
    schema.validate(result)
    return result


if __name__ == "__main__":
    for folder in map(Path, sys.argv[1:] or [f.parent for f in sorted(Path("tracks").glob("*/v30"))]):
        analysis=json.loads((folder/"analysis.json").read_text())
        folder=folder.resolve()
        dest=folder/"solo"
        dest.mkdir(exist_ok=True)
        for key in modes:
            chart=json.loads((folder/"v30"/(key+".rift.json")).read_text())
            assert chart["audio"]["sha256"] == analysis["audio"]["sha256"]
            result=arrange(chart,analysis)
            print(folder.name,key,len(result["notes"]),sum(n["kind"]=="flow" for n in result["notes"]))
            (dest/(key+".rift.json")).write_text(json.dumps(result,separators=(",",":")))
