"""CPU extraction. Temporary separation never goes into a track folder."""

from pathlib import Path
import numpy as np
import librosa as lr
import json, subprocess, tempfile, hashlib
import essentia.standard as es
from basic_pitch.inference import predict
import soundfile as sf

SR = 44100
H = 220


def decode(path):
    return np.frombuffer(
        subprocess.check_output(
            [
                "ffmpeg",
                "-v",
                "error",
                "-i",
                str(path),
                "-map",
                "0:a:0",
                "-ar",
                str(SR),
                "-ac",
                "1",
                "-f",
                "f32le",
                "-",
            ]
        ),
        dtype="<f4",
    ).copy()


def extract(path, out, seconds=None, stem=None):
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
    x = decode(path)
    audio = dict(
        sha256=hashlib.sha256(path.read_bytes()).hexdigest(),
        duration=len(x) / SR,
        stream=info,
    )
    if seconds:
        x = x[: int(seconds * SR)]
    print("Essentia", audio, flush=True)
    bpm, ticks, conf, _, _ = es.RhythmExtractor2013(method="multifeature")(x)
    pitch, pc = es.PredominantPitchMelodia(hopSize=H, sampleRate=SR)(x)
    print("Librosa", bpm, conf, flush=True)
    y = lr.resample(x, orig_sr=SR, target_sr=SR // 2)
    D = lr.stft(y, n_fft=2048, hop_length=441)
    harmonic, perc = lr.decompose.hpss(D, kernel_size=17)
    # Bound piptrack's local-maximum buffer on long mixes. Only estimate
    # tuning on a subset. Keep every frame for chroma and event timing.
    power = abs(harmonic) ** 2
    stride = max(1, (power.shape[1] + 5999) // 6000)
    tuning = lr.estimate_tuning(S=np.asfortranarray(power[:, ::stride]), sr=SR // 2, n_fft=2048)
    chroma = lr.feature.chroma_stft(
        S=power, sr=SR // 2, n_fft=2048, hop_length=441, tuning=tuning
    )
    del power
    mel = lr.istft(harmonic, hop_length=441, length=len(y))
    per = lr.istft(perc, hop_length=441, length=len(y))
    if stem:
        raw = decode(stem)
        if abs(len(raw) / SR - audio["duration"]) > 0.05:
            raise ValueError("stem duration mismatch")
        mel = lr.resample(raw[: len(x)], orig_sr=SR, target_sr=SR // 2)
    del D, harmonic, perc

    def env(signal):
        return lr.onset.onset_strength(
            y=signal, sr=SR // 2, hop_length=H // 2, n_fft=1024
        )

    flux = env(y)
    drums = env(per)
    onset = lr.onset.onset_detect(onset_envelope=flux, sr=SR // 2, hop_length=H // 2)
    _, lb = lr.beat.beat_track(
        onset_envelope=flux, sr=SR // 2, hop_length=H // 2, start_bpm=float(bpm) or 120
    )
    S = np.abs(lr.stft(y, n_fft=1024, hop_length=H // 2))
    bands = np.array(
        [np.linalg.norm(S[a:b], axis=0) for a, b in [(1, 7), (7, 100), (100, 513)]]
    )
    print("Basic Pitch ONNX", flush=True)
    with tempfile.TemporaryDirectory() as tmp:
        f = Path(tmp) / "melody.wav"
        sf.write(f, mel, SR // 2, subtype="FLOAT")
        _, _, events = predict(
            f,
            minimum_frequency=65,
            maximum_frequency=1700,
            minimum_note_length=95,
            frame_threshold=0.28,
            onset_threshold=0.45,
        )
    events = json.dumps(events, default=lambda v: v.tolist())
    np.savez(
        out,
        audio=json.dumps(audio),
        duration=len(x) / SR,
        bpm=bpm,
        ticks=ticks,
        conf=conf,
        pitch=pitch,
        pc=pc,
        chroma=chroma,
        flux=flux,
        drums=drums,
        onset=onset,
        lb=lb,
        bands=bands,
        events=events,
    )


if __name__ == "__main__":
    import argparse

    parser = argparse.ArgumentParser()
    parser.add_argument("music", type=Path)
    parser.add_argument("out")
    parser.add_argument("--seconds", type=float)
    parser.add_argument("--stem")
    extract(
        **{
            ("path" if k == "music" else k): v
            for k, v in vars(parser.parse_args()).items()
        }
    )
