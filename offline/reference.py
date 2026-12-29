"""Reviewed alternative for the first 30 s of Boss 1, bound to this analysis."""

import json
from pathlib import Path
from compose import path, schema

folder = Path("tracks/boss1")
d = json.loads((folder / "analysis.json").read_text())
ref = json.loads((folder / "v30" / "normal.rift.json").read_text())
byid = {n["id"]: n for n in d["notes"] + d["accents"]}
manual = []


def add(ident, side, kind="tap", end=None):
    src = byid[ident]
    note = dict(
        time=src["time"],
        end=end or src["time"],
        side=side,
        kind=kind,
        source="manual",
        sourceId=ident,
        confidence=src["confidence"],
    )
    if kind == "cut":
        note["direction"] = "up-right" if side > 0 else "up-left"
    manual.append(note)
    return note


for i, s in [(1, -1), (2, 1), (4, -1), (6, 1), (7, -1)]:
    add("a" + str(i), s, "cut" if i == 2 else "tap")
add("n28", 1, "hold", byid["n32"]["end"])
add("n33", -1)
add("n43", 1, "hold", byid["n43"]["end"])
add("n56", -1)
add("n68", -1)
add("n77", -1)
group = [
    dict(byid[a], end=byid[b]["end"])
    for a, b in [("n81", "n84"), ("n94", "n96"), ("n105", "n122")]
]
flow = add("n81", 1, "flow", group[-1]["end"])
flow["path"] = path(group, 1, 1, d["melodia"])
flow["sourceIds"] = ["n81", "n84", "n94", "n96", "n105", "n122"]
add("n94", -1)
add("n105", -1)
add("a8", -1)
add("n132", 1)
for i, s in [
    (9, -1),
    (10, 1),
    (11, -1),
    (12, 1),
    (13, -1),
    (14, 1),
    (15, -1),
    (17, 1),
    (18, -1),
    (19, 1),
    (21, -1),
    (22, 1),
    (24, -1),
    (26, 1),
    (27, -1),
    (28, 1),
    (29, -1),
    (31, 1),
]:
    add("a" + str(i), s, "cut" if i in (9, 17, 21, 29) else "tap")
ref.update(
    notes=manual,
    clipEnd=30,
    name="Boss 1 · Référence",
    fx=[f for f in ref["fx"] if f["time"] < 30],
)
schema.validate(ref)
(folder / "reference.rift.json").write_text(json.dumps(ref, separators=(",", ":")))
