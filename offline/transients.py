"""Refine local attacks against the original mix with 2 ms spectral differences."""
import hashlib
import subprocess
import numpy as np
from scipy.signal import find_peaks


def transients(path, digest):
    if hashlib.sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError("Source audio mismatch")
    raw = subprocess.check_output(["ffmpeg", "-v", "error", "-i", str(path),
        "-ac", "1", "-ar", "24000", "-f", "f32le", "-"])
    x = np.frombuffer(raw, dtype="<f4")
    frames = np.lib.stride_tricks.sliding_window_view(np.pad(x, 192), 384)[::48]
    win = np.hanning(384)
    flux = []
    for i in range(0, len(frames), 2048):
        spec = np.abs(np.fft.rfft(frames[max(0, i-2):i+2048] * win))
        flux.extend(np.maximum(np.sqrt(spec[2:]) - np.sqrt(spec[:-2]), 0).sum(axis=1))
    threshold = np.percentile(flux, 92)
    peaks = find_peaks(flux, distance=23, height=threshold, prominence=threshold*.4)[0]
    return (peaks + 1) * .002
