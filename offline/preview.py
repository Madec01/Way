"""Render a private comparison with sample-aligned gesture clicks and a score plot."""

from pathlib import Path
import numpy as np
import subprocess, json, argparse, hashlib
import matplotlib.pyplot as plt

p = argparse.ArgumentParser()
p.add_argument("folder", type=Path)
p.add_argument("out", type=Path)
p.add_argument("--seconds", type=float, default=30)
p.add_argument("--start", type=float, default=0)
p.add_argument("--levels", nargs="+", default=["normal", "reference"])
args = p.parse_args()
args.out.mkdir(exist_ok=True, parents=True)
src = next(
    item
    for item in args.folder.glob("music.*")
    if item.suffix.lower() in [".mp3", ".wav"]
)
sr = 44100
buf = np.frombuffer(
    subprocess.check_output(
        [
            "ffmpeg",
            "-v",
            "error",
            "-i",
            str(src),
            "-ac",
            "1",
            "-ar",
            str(sr),
            "-f",
            "f32le",
            "-",
        ]
    ),
    dtype="<f4",
)
first = round(args.start * sr)
x = buf[first : first + round(sr * args.seconds)]
fig, axes = plt.subplots(len(args.levels) + 1, 1, figsize=(14, 6), sharex=True)
fig.patch.set_facecolor("#061123")
axes[0].plot(
    np.arange(len(x))[::32] / sr + args.start, x[::32], lw=0.4, color="#59ecd7"
)
axes[0].set_title(
    "WAY   /   RIFT      •      "
    + args.folder.name.upper()
    + "      /      Gestes et signal audio",
    color="white",
    loc="left",
    pad=18,
)
axes[0].set_yticks([])
for ax, key in zip(axes[1:], args.levels):
    root = args.folder if key == "reference" else args.folder / "v30"
    data = json.loads((root / (key + ".rift.json")).read_text())
    assert hashlib.sha256(src.read_bytes()).hexdigest() == data["audio"]["sha256"]
    mix = x.copy() * 0.68
    for beat in data["beats"]:
        if args.start <= beat <= args.start + args.seconds:
            ax.axvline(beat, lw=0.6, c="#274261")
    for n in data["notes"]:
        j = round(n["time"] * sr) - first
        if not 0 <= j < len(mix):
            continue
        t = np.arange(min(1500, len(mix) - j)) / sr
        mix[j : j + len(t)] += (
            0.21
            * np.sin(2 * np.pi * (920 if n["side"] == -1 else 1330) * t)
            * np.exp(-t * 135)
        )
        k = n["kind"]
        color = {
            "tap": "#56edff",
            "hold": "#ffb830",
            "flow": "#ca82ff",
            "cut": "#ff5868",
        }[k]
        y = -n["side"]
        ax.plot([n["time"], n["end"]], [y, y], lw=6, c=color)
        ax.scatter(n["time"], y, marker="D" if k == "cut" else "o", s=50, c=color)
        if k == "flow":
            ax.plot(
                [p["time"] for p in n["path"]],
                [y + (0.55 - p["y"]) * 2 for p in n["path"]],
                color="white",
            )
    ax.set_ylim(-1.9, 1.9)
    ax.set_yticks([1, -1], ["G", "D"])
    ax.set_ylabel(key, color="white")
    subprocess.run(
        [
            "ffmpeg",
            "-v",
            "error",
            "-y",
            "-f",
            "f32le",
            "-ar",
            str(sr),
            "-ac",
            "1",
            "-i",
            "-",
            "-b:a",
            "160k",
            str(args.out / (key + ".mp3")),
        ],
        input=mix.tobytes(),
        check=True,
    )
for ax in axes:
    ax.set_facecolor("#0c1e39")
    ax.tick_params(colors="white")
    ax.set_xlim(args.start, args.start + args.seconds)
    for s in ax.spines.values():
        s.set_visible(False)
axes[-1].set_xlabel(
    "Temps du morceau (s)     •     Bleu   frappe      /      Rouge   coupe      /      Or   maintien      /      Violet   Flow",
    color="white",
)
fig.tight_layout()
fig.savefig(args.out / "comparison.png", dpi=145)
