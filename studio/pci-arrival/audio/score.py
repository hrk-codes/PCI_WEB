# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""PCI Cables, arrival options: sound for the five scenes, 12 s each -> audio/mix_1.wav ... mix_5.wav.

    MOTION_REEL_SKILL=<skill> uv run pci-arrival/audio/score.py [scene...]

The first 1.5 s is the exhibition film's own mix (6.0-7.5 s), so each option is heard coming out of the real arrival.
From there: 80 bpm, D minor to F, the film's palette (pads, plucks, bells, braam) under recorded effects (Mixkit,
audio/sfx). An effect is placed by its audible onset, so hits land on the picture's events."""
import os
import subprocess
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal

SKILL = Path(os.environ["MOTION_REEL_SKILL"])
sys.path.insert(0, str(SKILL / "scripts"))
from dsp import *  # noqa: E402,F403

HERE = Path(__file__).resolve().parent
BPM, BEAT, LEAD, DUR = 80, .75, 1.5, 12.0
N = int(SR * DUR)
MASTER = HERE.parents[1] / "out/pci-exhibition/pci-exhibition_v10_4k.mp4"
seed(20261226)


def decode(path, ss=0, t=None):
    c = ["ffmpeg", "-v", "error", "-ss", str(ss), *(["-t", str(t)] if t else []), "-i", str(path), "-ac", "2", "-ar", str(SR), "-f", "f32le", "-"]
    return np.frombuffer(subprocess.run(c, capture_output=True, check=True).stdout, np.float32).reshape(-1, 2).T.astype(float)


class Mix:
    def __init__(self): self.x = np.zeros((2, N + SR * 4))
    def put(self, sig, s, gain=1.0, pan=0.0):
        """s: seconds after the cut (picture time minus the lead-in)."""
        sig = np.atleast_2d(sig); sig = np.repeat(sig, 2, 0) if sig.shape[0] == 1 else sig
        i = int((s + LEAD) * SR); a = max(0, -i); n = min(sig.shape[1] - a, self.x.shape[1] - max(i, 0))
        if n > 0: self.x[:, max(i, 0):max(i, 0) + n] += sig[:, a:a + n] * gain * np.array([[1 - max(0, pan)], [1 + min(0, pan)]])


def fx(m, name, s, onset, gain=.5, t=None, fade=.4, pre=.05, lp=None, hp=None, pan=0, rate=1.0):
    """Recorded effect `name`: its audible onset (seconds into the file) lands at s."""
    x = decode(HERE / f"sfx/{name}.mp3", max(0, onset - pre), t)
    if rate != 1.0: x = np.stack([signal.resample(c, int(len(c) / rate)) for c in x])
    if lp: x = np.stack([filt(c, "lowpass", lp) for c in x])
    if hp: x = np.stack([filt(c, "highpass", hp) for c in x])
    n = x.shape[1]; q = min(int(fade * SR), n); e = np.ones(n); e[-q:] = np.linspace(1, 0, q) ** 1.5; e[:int(.004 * SR)] *= np.linspace(0, 1, int(.004 * SR))
    pk = np.abs(x).max() + 1e-9
    m.put(x / pk * e, s - min(pre, onset) / rate, gain, pan)


def bell(note, length=3.0):
    n = int(length * SR); t = tvec(n); f = hz(note); x = np.zeros(n)
    for r, a, d in ((1, 1, 1.6), (2.0, .5, 1.0), (2.76, .35, .6), (5.4, .2, .3)): x += a * np.sin(2 * np.pi * f * r * t) * np.exp(-t / d)
    return x * (1 - np.exp(-t / .002)) / 2


def braam(length=4.0, notes=("Bb0", "F1", "Bb1", "D2")):
    n = int(length * SR); t = tvec(n); x = np.zeros(n)
    for nt in notes:
        for d in (.996, 1.0, 1.005): x += saw(hz(nt) * d, n, phase0=rng.uniform())
    fc = 150 + 1500 * np.exp(-t / .4) * (1 - np.exp(-t / .03))
    return np.tanh(1.4 * sweep_filter(x, fc, "lowpass", 1.1) / 6) * np.exp(-t / 1.7) * np.minimum(1, (length - t) / .5)


def swell(length, notes, f0=200, f1=2400):
    x = pad_chord(notes, length, (f0, f1), attack=length * .8, release=.15, voices=5, detune=.12); x = np.atleast_2d(x)
    return x * np.linspace(.15, 1, x.shape[1]) ** 1.4


def rumble(length, lo=28, hi=110):
    n = int(length * SR); x = filt(filt(rng.standard_normal(n), "lowpass", hi), "highpass", lo); x /= np.abs(x).max()
    t = np.linspace(0, 1, n); return x * np.sin(np.pi * t ** 1.6) ** .8


def finish(m, music, at, big=1.0):
    """The mark's arrival: braam, sub, the two bright chords, plucks and a bell, then a held F."""
    music.put(braam(4.5), at, .42 * big); music.put(sub_drop(1.8, 70, 28), at, .55 * big); music.put(crash(3.0), at, .10 * big)
    left = DUR - LEAD - at
    music.put(pad_chord(["Bb2", "F3", "C4", "D4"], 1.8, (900, 2600), attack=.05, release=.5), at, .40)
    music.put(pad_chord(["F2", "C3", "F3", "A3", "C4"], max(1.5, left - 1.4), (3000, 1200), attack=.3, release=1.2), at + 1.5, .72)
    music.put(bass_note("F1", max(1.2, left - 1.6), 320), at + 1.5, .5)
    for i, nt in enumerate(["Bb4", "D5", "F5", "C6", "A5", "F5", "C5", "A4"]):
        music.put(pluck([nt], .5, 4200), at + .375 * (i + 1), .13, pan=(-.4 if i % 2 else .4))
    music.put(bell("A5", 3.0), at + 2.25, .13, .2); music.put(bell("F5", 4.0), at + 3.0, .14, -.15)


def pulse(m, a, b, notes, gain=.30, step=.375):
    s, i = a, 0
    while s < b - 1e-6: m.put(bass_note(notes[i % len(notes)], step * .9, 700), s, gain); s += step; i += 1


def scene(k):
    f, mu = Mix(), Mix()
    if k == 1:          # storm, strike, power-on
        mu.put(pad_chord(["D2", "A2", "D3", "F3"], 6.0, (180, 900), attack=.6, release=.6), 0, .42)
        fx(f, 1279, 0, .82, 1.0, 4, 1.5, pre=.25); fx(f, 1286, .75, .60, .80, 3, 1.0); fx(f, 1296, .75, .15, .60, 6); fx(f, 1298, 3.0, 1.05, .7, 5); fx(f, 1267, -.2, 4, .10, 3.6, 1.0)
        for i in range(8): mu.put(kick(soft=True), i * .75, .35)
        fx(f, 2601, 3.02, 2.35, .55, 2.5); fx(f, 2138, 3.3, 8.0, .42, 2.4, .1, hp=90); mu.put(riser(2.4), 3.2, .32); mu.put(swell(2.3, ["D3", "A3", "D4", "F4"]), 3.3, .30)
        fx(f, 2599, 5.625, 3.65, .80, 3.0, 1.2); fx(f, 2600, 5.80, .55, .40, 2.2); fx(f, 2598, 6.15, .35, .24, 1.2, pan=.2); fx(f, 2598, 6.53, .35, .22, 1.2, pan=.4)
        finish(f, mu, 5.625); fx(f, 1296, 7.9, .15, .30, 4, 2.5, lp=500)
    if k == 2:          # dawn over the city: air, a deep rise, a warm arrival
        fx(f, 1267, -.1, 10, .16, 11, 2.5); fx(f, 1489, 0, .65, .22, 1.6)
        mu.put(pad_chord(["D3", "A3", "D4", "F4"], 3.2, (400, 1500), attack=.5, release=.5), 0, .36); mu.put(bass_note("D2", 3.0, 300), 0, .40)
        for i, nt in enumerate(["D4", "F4", "A4", "D5", "A4", "F4", "A4", "D5"]): mu.put(pluck([nt], .5, 3000), .375 * i, .12, -.35 if i % 2 else .35)
        f.put(rumble(3.6), .7, .75); mu.put(swell(3.2, ["Bb2", "F3", "Bb3", "D4", "F4"]), .95, .42); mu.put(riser(3.0), 1.1, .20); fx(f, 1177, .8, 30, .30, 3.6, 1.0)
        fx(f, 2980, 4.12, .20, .22, 1.9, lp=1400); finish(f, mu, 4.125, .85); fx(f, 1492, 4.7, .80, .16, .9)
    if k == 3:          # metal, close: the cable races, then three locks
        mu.put(pad_chord(["D2", "A2", "D3"], 3.2, (200, 1300), attack=.1, release=.4), 0, .42); pulse(mu, 0, 4.5, ["D2", "D2", "A2", "D2", "Bb1", "Bb1", "F2", "Bb1"], .42)
        fx(f, 1486, 0, .40, .55, 3.0, 1.0); fx(f, 2160, 0, 0, .26, 1.3, hp=300); fx(f, 2604, 1.1, .20, .30, 2.4)
        for i in range(12): mu.put(hat(), i * .1875 * 2, .07, pan=(-.3 if i % 2 else .3))
        mu.put(riser(3.2), 1.0, .24); mu.put(swell(1.5, ["Bb2", "F3", "Bb3", "D4"]), 3.0, .30)
        for at, g in ((3.0, .55), (3.75, .50), (4.35, .60)): fx(f, 2609, at, .20, g, 2.2, 1.0); fx(f, 2980, at, .20, g * .5, 1.2); mu.put(kick(), at, .6)
        for i in range(6): fx(f, 1485, 4.45 + i * .09, .05, .13, .4, .2, pan=-.4 + .16 * i, rate=1.3)
        finish(f, mu, 4.5); fx(f, 2604, 5.2, .20, .22, 2.6, 1.2, hp=400)
    if k == 4:          # inside: hum and heartbeat, then out into the open
        fx(f, 1486, 0, .40, .60, 3.4, 1.0); fx(f, 2138, -.1, 8, .40, 3.6, .3, hp=70); f.put(rumble(3.5, 30, 90), 0, .5)
        for i in range(5): mu.put(kick(soft=True), i * .75, .40); mu.put(kick(soft=True), i * .75 + .2, .22)
        mu.put(pad_chord(["D2", "A2", "D3", "F3"], 3.5, (160, 1600), attack=.3, release=.2), 0, .42); mu.put(riser(2.6), .85, .34); fx(f, 2596 if (HERE / "sfx/2596.mp3").exists() else 1492, 1.7, .5, .22, 1.0)
        fx(f, 2782, 3.45, 0, .95, 3.5, 2.0, lp=5000); fx(f, 1143, 3.45, .35, .60, 2.5, 1.2); fx(f, 2908, 3.45, .92, .35, 2.0, 1.2); mu.put(sub_drop(1.6, 70, 28), 3.45, .5); mu.put(pad_chord(["D3", "A3", "E4", "F4"], 2.2, (2600, 700), attack=.02, release=.8), 3.45, .36)
        fx(f, 2980, 5.25, .20, .34, 1.8, .8); finish(f, mu, 5.25, .85); fx(f, 1492, 6.1, .80, .14, .9)
    if k == 5:          # fire and metal
        mu.put(pad_chord(["D2", "A2", "D3", "F3"], 4.6, (180, 1500), attack=.2, release=.3), 0, .42); pulse(mu, 0, 4.5, ["D2", "D2", "D2", "A2", "Bb1", "Bb1", "F2", "C2"], .40)
        fx(f, 1331, 0, .40, .60, 5.0, 1.0); fx(f, 1348 if (HERE / 'sfx/1348.mp3').exists() else 1328, 0, .3, .4, 1.6); fx(f, 2603, 0, 2.0, .30, 5.2, 1.0, hp=900); fx(f, 1335, 1.5, .90, .60, 2.4, .8); fx(f, 1328, 3.0, .80, .45, 2.0, .8)
        for at in (0, 1.5, 3.0): mu.put(kick(), at, .75); fx(f, 563, at, .15, .42, 2.0, 1.0)
        mu.put(riser(2.6), 1.9, .30); mu.put(swell(1.5, ["Bb2", "F3", "Bb3", "D4"]), 3.0, .32)
        fx(f, 1343, 4.5, 1.30, .85, 3.5, 1.5); finish(f, mu, 4.5); fx(f, 2603, 4.6, 3.6, .30, 3.6, 2.6, hp=1500); fx(f, 2609, 6.6, .20, .20, 3.0, 1.5)
    ir = reverb_ir(2.6, .9); src = mu.x * .40 + f.x * .22
    wet = np.stack([signal.fftconvolve(src[c], ir[c])[:src.shape[1]] for c in range(2)])
    bed = np.stack([filt(c, "highpass", 26) for c in mu.x * .85 + f.x * .85 + wet * .42])[:, :N]
    t = np.arange(N) / SR; bed *= np.where(t < LEAD, np.clip((t - LEAD + .35) / .35, 0, 1) ** 2, 1)            # reverse tails may lean into the cut
    bed /= np.abs(bed).max() + 1e-9
    # level the new part by loudness, then lay it against the film's own mix
    sf.write(HERE / f"_b{k}.wav", bed[:, int(LEAD * SR):].T, SR)
    lufs = ebur128(HERE / f"_b{k}.wav"); lufs = lufs[0] if isinstance(lufs, tuple) else lufs["I"] if isinstance(lufs, dict) else lufs
    bed = limit(bed * 10 ** ((-14 - float(lufs)) / 20), -1.2)
    head = decode(MASTER, 6.0, 1.9)[:, :int(1.85 * SR)]; h = np.zeros((2, N)); h[:, :head.shape[1]] = head
    h *= np.clip((LEAD + .22 - t) / .24, 0, 1) ** 1.2
    out = limit(bed + h, -1.0); out *= np.minimum(1, (DUR - t) / .8)
    sf.write(HERE / f"mix_{k}.wav", out.T, SR, subtype="PCM_24"); (HERE / f"_b{k}.wav").unlink()
    print(k, "bed", lufs, "final", ebur128(HERE / f"mix_{k}.wav"))


for k in [int(a) for a in sys.argv[1:]] or range(1, 6): scene(k)
