"""Private synthetic audio, generated only in a temporary directory."""

import json
import tempfile
import unittest
from pathlib import Path

import mido
import numpy as np
from scipy.io.wavfile import write


def fixture(root):
    root.mkdir(exist_ok=True, parents=True)
    (root / "stems").mkdir(exist_ok=True)
    (root / "midi").mkdir(exist_ok=True)
    sr = 24000
    master = np.zeros(12 * sr)
    drums = master.copy()
    lead = master.copy()
    # Sparse test impulses on a 120 BPM clock with gaps and a pickup.
    for i, t in enumerate(
        [0.25, 0.75, 1.25, 2.75, 3.25, 3.5, 6.25, 7.25, 8.25, 9.75, 10.25]
    ):
        x = np.arange(sr // 8) / sr
        j = round(t * sr)
        drums[j : j + len(x)] += (
            (0.76 - 0.03 * i) * np.sin(x * 2 * np.pi * 83) * np.exp(-x * 52)
        )
    song = mido.MidiFile(ticks_per_beat=480)
    line = song.add_track("Test synth")
    line.append(mido.MetaMessage("set_tempo", tempo=500000))
    line.append(mido.MetaMessage("time_signature", numerator=4, denominator=4))
    tick = 0
    for start in [1.25, 6.25]:
        for i, pitch in enumerate([65, 69, 72, 67]):
            t = start + i * 0.5
            x = np.arange(int(0.48 * sr)) / sr
            j = round(t * sr)
            freq = 440 * 2 ** ((pitch - 69) / 12)
            lead[j : j + len(x)] = (
                0.2
                * np.sin(2 * np.pi * freq * x)
                * np.clip(np.minimum(x, 0.48 - x) * 60, 0, 1)
            )
            line.append(
                mido.Message(
                    "note_on", time=round(t * 960) - tick, note=pitch, velocity=100
                )
            )
            line.append(mido.Message("note_off", time=461, note=pitch))
            tick = round(t * 960) + 461
    line.append(mido.MetaMessage("end_of_track", time=12 * 960 - tick))
    song.save(root / "midi/lead.mid")
    for path, data in [
        ("music", drums + lead),
        ("stems/drums", drums),
        ("stems/lead", lead),
        ("stems/kick", np.roll(drums, round(0.125 * sr))),
    ]:
        write(root / (path + ".wav"), sr, (data * 32767).astype(np.int16))
    manifest = {
        "version": 1,
        "master": "music.wav",
        "grid": {"bpm": 120, "meter": 4, "anchor": 0.25},
        "sources": [
            {"id": name, "role": role, "instrument": name, "path": path}
            for name, role, path in [
                ("drums", "drums", "stems/drums.wav"),
                ("lead", "lead", "stems/lead.wav"),
                ("kick", "kick", "stems/kick.wav"),
                ("synth", "lead", "midi/lead.mid"),
            ]
        ],
    }
    path = root / "source-manifest.json"
    path.write_text(json.dumps(manifest, indent=2))
    return path


class Sources(unittest.TestCase):
    def setUp(self):
        tmp = tempfile.TemporaryDirectory()
        self.addCleanup(tmp.cleanup)
        self.root = Path(tmp.name)
        self.manifest = fixture(self.root)
        self.data = json.loads(self.manifest.read_text())

    def analyze(self):
        from stems import run

        self.manifest.write_text(json.dumps(self.data))
        return run(self.manifest, "spectral")

    def test_alignment_and_events(self):
        result = self.analyze()
        self.assertEqual(result["audio"]["sampleRate"], 24000)
        self.assertEqual(result["grid"]["bpm"], 120)
        self.assertNotIn(str(self.root), json.dumps(result))
        drums, lead, kick, midi = result["sources"]
        self.assertEqual(drums["duration"], kick["duration"])
        self.assertAlmostEqual(drums["match"]["offset"], 0, delta=0.003)
        self.assertGreater(drums["match"]["confidence"], 0.75)
        notes = [e for e in drums["events"] if e["type"] == "onset"]
        self.assertEqual(len(notes), 11)
        self.assertAlmostEqual(notes[0]["time"], 0.25, delta=0.004)
        self.assertIn("possible-offset", kick["warnings"])
        self.assertAlmostEqual(kick["match"]["offset"], -0.125, delta=0.003)
        for source in [midi, lead]:
            attacks = [e for e in source["events"] if e["type"] == "note"]
            self.assertEqual(len(attacks), 8)
            self.assertAlmostEqual(attacks[0]["pitch"], 65, delta=0.1)
            phrases = [e for e in source["events"] if e["type"] == "phrase"]
            self.assertEqual(len(phrases), 2)
            self.assertEqual(phrases[0]["motif"], phrases[1]["motif"])
            self.assertEqual(phrases[0]["articulation"], "legato")
            self.assertEqual(
                len({e["id"] for e in source["events"]}), len(source["events"])
            )
        self.assertEqual(midi["tempo"][0]["bpm"], 120)
        self.data["sources"] = [dict(self.data["sources"][2], offset=-0.125)]
        fixed = self.analyze()["sources"][0]
        self.assertNotIn("possible-offset", fixed["warnings"])
        self.assertEqual(fixed["events"], kick["events"])

    def test_master_only_and_digest(self):
        self.data["sources"] = []
        result = self.analyze()
        self.assertEqual(result["sources"], [])
        analysis = self.root / "analysis.json"
        analysis.write_text(
            json.dumps({"audio": result["audio"], "beats": [0.1, 0.4, 0.7]})
        )
        self.assertEqual(self.analyze()["beats"], [0.1, 0.4, 0.7])
        analysis.write_text(json.dumps({"audio": {"sha256": "wrong"}}))
        with self.assertRaisesRegex(ValueError, "match master"):
            self.analyze()
        analysis.unlink()
        self.data["sources"] = [
            {"path": "stems/lead.wav", "id": "lead", "role": "lead", "sha256": "wrong"}
        ]
        with self.assertRaisesRegex(ValueError, "fingerprint"):
            self.analyze()

    def test_short_silent_stem(self):
        write(self.root / "stems/lead.wav", 16000, np.zeros(24000, dtype=np.int16))
        self.data["sources"] = [self.data["sources"][1]]
        source = self.analyze()["sources"][0]
        self.assertCountEqual(
            source["warnings"],
            ["different-sample-rate", "different-duration", "ambiguous-alignment"],
        )
        self.assertIsNone(source["alignment"]["suggestedOffset"])
        self.assertTrue(all(e["kind"] == "silence" for e in source["events"]))


if __name__ == "__main__":
    unittest.main()
