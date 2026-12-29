"""Signal and composition regression tests. No distributed audio fixtures."""

import unittest
from tempfile import TemporaryDirectory
from pathlib import Path
import numpy as np
from scipy.io.wavfile import write
from analyze import analyze
from compose import compose, path


class Pipeline(unittest.TestCase):
    def test_contour(self):
        for direction in [-1, 1]:
            points = path(
                [
                    dict(time=i, end=i + 1, pitch=60 + direction * 3 * i)
                    for i in range(3)
                ],
                -1,
                1,
                [dict(hz=0, confidence=0)],
            )
            self.assertGreater((points[0]["y"] - points[-1]["y"]) * direction, 0.15)
            self.assertTrue(all(0.09 < p["x"] < 0.45 for p in points))
            self.assertEqual(points[-1]["time"], 3)

    def test_occupancy(self):
        step = 60 / 130
        beats = [round(i * step, 4) for i in range(64)]
        d = dict(
            duration=30,
            audio=dict(sha256="0" * 64, duration=30),
            beats=beats,
            bpm=130,
            tempo=[dict(bpm=130)] * len(beats),
            phrases=[],
            energy=[],
            sections=[dict(time=0, end=30, intensity=0.72, kind="pulse")],
            accents=[],
            notes=[],
        )
        for i, t in enumerate(beats[4:]):
            d["accents"].append(
                dict(
                    type="kick",
                    id=str(i),
                    time=t,
                    importance=0.95,
                    confidence=0.9,
                    syncopated=False,
                )
            )
        d["notes"] = [
            dict(
                time=beats[27], id="bass", pitch=43, duration=0.4, amplitude=0.95, confidence=0.91
            )
        ]
        chart = compose(d, 1)
        self.assertEqual(len(chart["notes"]), 61)
        self.assertEqual(
            {n["side"] for n in chart["notes"] if n["time"] == beats[27]}, {-1, 1}
        )
        d["accents"][17]["time"] += 0.115
        d["accents"][17]["syncopated"] = True
        self.assertTrue(
            any(n["time"] == d["accents"][17]["time"] for n in compose(d, 2)["notes"])
        )

    def test_signal(self):
        from extract import extract, SR

        # A calibration signal, including leading silence and a tempo transition.
        times = np.r_[
            0.4 + np.arange(32) * 60 / 130,
            0.4 + 32 * 60 / 130 + np.arange(32) * 60 / 112,
        ]
        x = np.zeros(int(SR * (times[-1] + 1)), dtype="f")
        rng = np.random.default_rng(42)
        for t in times:
            j = round(t * SR)
            x[j : j + 1200] += (
                rng.standard_normal(1200) * np.exp(-np.arange(1200) / 230) * 0.35
            )
        for i in [3, 12, 23, 37, 48]:
            j = round(SR * times[i])
            x[j : j + SR] += 0.25 * np.sin(2 * np.pi * 330 * np.arange(SR) / SR)
        with TemporaryDirectory() as folder:
            wav = Path(folder) / "signal.wav"
            npz = Path(folder) / "raw.npz"
            write(wav, SR, x)
            extract(wav, npz)
            result = analyze(npz, source=wav)
        detected = np.array([a["time"] for a in result["accents"]])
        self.assertLess(
            np.quantile([min(abs(detected - t)) for t in times], 0.9), 0.035
        )
        for a, b, expected in [(3, 12, 130), (19, 29, 112)]:
            measured = np.median(
                [q["bpm"] for q in result["tempo"] if a < q["time"] < b]
            )
            print("tempo", expected, measured)
            self.assertLess(abs(measured - expected), 4)
        self.assertTrue(
            any(
                n["duration"] > 0.78 and abs(n["pitch"] - 64) <= 1
                for n in result["notes"]
            )
        )


if __name__ == "__main__":
    unittest.main()
