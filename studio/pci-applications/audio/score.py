# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""PCI Cables, "Where our conductors work": the score. 90 BPM, 4/4, 60 beats = 40.0 s, D minor.
The PCI exhibition film's palette (pads, plucked arpeggio, bass ostinato, bells, braam), so the two sit together.

    MOTION_REEL_SKILL=<skill> uv run pci-applications/audio/score.py

Arc (beats):
  0-6    open          drone and shimmer under the marching towers; a riser lands the line on b6
  6-22   transmission  the line starts: kick, 8th hats, bass ostinato, plucked arpeggio (Dm Bb F C)
  22-38  substation,   claps join; the arpeggio climbs; crash on each chapter's downbeat
         renewables,
         railways
  38-46  underground   drums thin to a muffled kick and sub, Gm - Bb, under the X-ray of the streets; a riser into b46
  46-52  distribution  everything back, open hats, along the street; a two-beat lift (b50-52) into the mark
  52-60  the mark      braam + sub on b52, Bb(add9) - F/A, F major for the end card, a bell, fade

Writes <film>/audio/music.wav and <film>/beats.json (grid measured on the drum stem).
"""
import json
import os
import sys
from pathlib import Path

import numpy as np
import soundfile as sf
from scipy import signal


def _skill_dir():
    if os.environ.get("MOTION_REEL_SKILL"):
        return Path(os.environ["MOTION_REEL_SKILL"])
    found = sorted((Path.home() / ".claude/plugins").glob("**/skills/motion-reel/scripts/dsp.py"))
    if found:
        return found[-1].parent.parent
    sys.exit("can't find the motion-reel skill: set MOTION_REEL_SKILL to the folder that holds its SKILL.md")


SKILL = _skill_dir()
sys.path.insert(0, str(SKILL / "scripts"))
from dsp import *  # noqa: E402,F403

HERE = Path(__file__).resolve().parent
FILM = HERE.parent
BPM = 90
BEAT = 60 / BPM
NB = 60
DUR = round(NB * BEAT, 3)
N = int(SR * DUR)
seed(20261224)

CHORDS = {
    "Dm": (["D3", "F3", "A3", "D4"], "D2", ["D4", "F4", "A4", "D5", "A4", "F4"]),
    "Bb": (["Bb2", "D3", "F3", "Bb3"], "Bb1", ["Bb3", "D4", "F4", "Bb4", "F4", "D4"]),
    "F": (["F3", "A3", "C4", "F4"], "F2", ["F4", "A4", "C5", "F5", "C5", "A4"]),
    "C": (["C3", "E3", "G3", "C4"], "C2", ["C4", "E4", "G4", "C5", "G4", "E4"]),
    "Gm": (["G2", "Bb2", "D3", "G3"], "G1", ["G3", "Bb3", "D4", "G4", "D4", "Bb3"]),
    "Bbadd9": (["Bb2", "F3", "C4", "D4"], "Bb1", ["Bb3", "F4", "C5", "D5", "C5", "F4"]),
    "F/A": (["A2", "F3", "C4", "A4"], "A1", ["A3", "C4", "F4", "A4", "F4", "C4"]),
}
BAR0 = 6
PROG = ["Dm", "Bb", "F", "C",        # b6-22   transmission, the 800 kV spin, HTLS
        "Dm", "Bb", "F", "C",        # b22-38  substations, renewables, railways
        "Gm", "Bb",                  # b38-46  underground
        "C"]                         # b46-50  distribution
assert BAR0 + 4 * len(PROG) == 50
MARK = 52
CRASH = (6, 17, 21, 27, 31, 38, 46)  # chapter starts that open on a crash


def bell(note, length=3.0):
    n = int(length * SR); t = tvec(n); f = hz(note); x = np.zeros(n)
    for ratio, amp, dec in ((1, 1, 1.6), (2.0, .5, 1.0), (2.76, .35, .6), (5.4, .2, .3), (8.93, .1, .15)):
        x += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t / dec)
    return x * (1 - np.exp(-t / .002)) / 2


def shimmer(notes, length):
    n = int(length * SR); t = tvec(n); L, R = np.zeros(n), np.zeros(n)
    for i, nt in enumerate(notes):
        f = hz(nt)
        vib = 1 + .003 * np.sin(2 * np.pi * (.21 + .07 * i) * t)
        x = np.sin(2 * np.pi * np.cumsum(f * vib) / SR)
        p = .5 + (.3 if i % 2 else -.3)
        L += x * np.sqrt(1 - p); R += x * np.sqrt(p)
    env = np.minimum(1, t / (length * .35)) * np.minimum(1, (length - t) / (length * .3))
    return np.stack([L, R]) * env / len(notes)


def braam(length=3.5):
    n = int(length * SR); t = tvec(n); x = np.zeros(n)
    for nt in ("Bb0", "F1", "Bb1", "D2"):
        for d in (.996, 1.0, 1.005):
            x += saw(hz(nt) * d, n, phase0=rng.uniform())
    fc = 150 + 1600 * np.exp(-t / .35) * (1 - np.exp(-t / .03))
    x = sweep_filter(x, fc, "lowpass", 1.1)
    return np.tanh(1.4 * x / 6) * np.exp(-t / 1.6)


def main():
    T = lambda b: b * BEAT
    drums = Bus(DUR, BPM); bass = Bus(DUR, BPM); music = Bus(DUR, BPM); air = Bus(DUR, BPM); fx = Bus(DUR, BPM)

    # ---- open (b0-6)
    music.add(pad_chord(["D2", "A2", "D3", "F3"], T(7), (200, 1100), attack=2.2, release=1.0, voices=5, detune=.1), 0, .55)
    air.add(shimmer(["A5", "D6", "F6"], T(7)), 0, .16)
    for b in (0, 2, 4):
        drums.add(kick(soft=True), b, .4)
    for b, nt in ((2, "D6"), (2.5, "A5"), (3, "F5")):
        music.add(bell(nt, 3.0), b, .16, pan=(.25 if nt == "A5" else -.1))
    fx.add(riser(T(3)), 3, .3)

    # ---- the line (b6-50)
    for i, name in enumerate(PROG):
        b0 = BAR0 + 4 * i
        pad, root, arp = CHORDS[name]
        under, city, full = 38 <= b0 < 46, b0 >= 46, b0 >= 22
        bright = 900 if under else 2200 if not full else 3200
        music.add(pad_chord(pad, T(4.2), (bright * .6, bright), attack=.25, release=.6), b0, .36)
        if not under:
            for k in range(8):
                nt = root if k not in (3, 7) else root[:-1] + str(int(root[-1]) + 1)
                bass.add(bass_note(nt, BEAT * .45, 900), b0 + k * .5, .5)
        else:
            bass.add(bass_note(root, T(4), 300), b0, .5)
        for k in range(8):
            nt = arp[k % len(arp)]
            if (full and k >= 4 and not under) or city:
                nt = nt[:-1] + str(int(nt[-1]) + 1)
            music.add(pluck([nt], .3, 1800 if under else 3400), b0 + k * .5, .1 if under else .19,
                      pan=(-.35 if k % 2 else .35))
        if under:
            drums.add(kick(soft=True), b0, .6); drums.add(kick(soft=True), b0 + 2.5, .4)
            for k in range(8):
                drums.add(hat(), b0 + k * .5, .03, pan=.2)
        else:
            drums.add(kick(), b0, .75); drums.add(kick(), b0 + 2.5, .55)
            for k in range(8):
                drums.add(hat(open_=city and k == 7), b0 + k * .5, .1 if k % 2 else .06, pan=.2)
            if full:
                drums.add(clap(), b0 + 1, .3); drums.add(clap(tight=True), b0 + 3, .3)
            if city:
                for k in range(16):
                    drums.add(hat(), b0 + k * .25, .04, pan=(-.3 if k % 2 else .3))
    for b in CRASH:
        drums.add(crash(2.2), b, .12)
    drums.add(sub_drop(1.4, 66, 30), 38, .45)          # the ground opens
    fx.add(riser(T(4)), 42, .24)                       # back up into the street
    # the lift into the mark (b50-52): C held, 16th hats, a riser
    music.add(pad_chord(CHORDS["C"][0], T(2.2), (2400, 3600), attack=.1, release=.3), 50, .36)
    bass.add(bass_note("C2", T(2), 700), 50, .45)
    for k in range(8):
        drums.add(hat(), 50 + k * .25, .05 + .03 * k / 8, pan=(-.3 if k % 2 else .3))
    drums.add(kick(), 50, .7); drums.add(clap(), 51, .3)
    fx.add(riser(T(2.5)), 49.5, .26)

    # ---- the mark (b50-58)
    fx.add(braam(T(5)), MARK, .5)
    drums.add(sub_drop(1.8, 70, 28), MARK, .6)
    drums.add(crash(3.0), MARK, .12)
    music.add(pad_chord(CHORDS["Bbadd9"][0], T(2.2), (900, 2600), attack=.05, release=.5), MARK, .45)
    music.add(pad_chord(CHORDS["F/A"][0], T(2.2), (900, 2600), attack=.3, release=.5), MARK + 2, .42)
    for k, nt in enumerate(["Bb4", "D5", "F5", "C6", "A5", "F5", "C5", "A4"]):
        music.add(pluck([nt], .5, 4200), MARK + .5 + k * .5, .14, pan=(-.4 if k % 2 else .4))
    music.add(pad_chord(["F2", "C3", "F3", "A3", "C4"], T(4.4), (1800, 500), attack=.25, release=1.4), MARK + 4, .5)
    bass.add(bass_note("F1", T(3.5), 300), MARK + 4, .45)
    music.add(bell("F5", 4), MARK + 4, .16, pan=-.15)
    music.add(bell("A5", 3.5), MARK + 3, .14, pan=.2)

    # ---- mix
    kick_t = [T(BAR0 + 4 * i + o) for i in range(len(PROG)) for o in (0, 2.5)]
    pump = sidechain(kick_t, music.x.shape[1], .3, .14)
    ir = reverb_ir(2.4, .8)
    wet_src = music.x * .45 + air.x * .8 + fx.x * .3 + drums.x * .05
    wet = np.stack([signal.fftconvolve(wet_src[c], ir[c])[: wet_src.shape[1]] for c in range(2)])
    bed = drums.x * .8 + bass.x * pump * .7 + music.x * pump * .8 + air.x * .9 + fx.x * .7 + wet * .5
    bed = np.stack([filt(ch, "highpass", 26) for ch in bed])[:, :N]
    fade = np.minimum(1, (N - np.arange(N)) / (SR * 1.2))   # the last bar fades out
    bed = bed * fade
    bed /= np.abs(bed).max() + 1e-9
    bed *= .5
    sf.write(HERE / "music.wav", bed.T, SR, subtype="PCM_24")

    # every note is placed on the designed grid (b0 = 0.0 s), so the grid is written as designed; measure_beats
    # is still run on the drum stem as a check and its reading kept alongside
    meas = measure_beats(drums.x[:, :N].mean(axis=0), SR, BPM, n_beats=NB)
    grid = {"bpm": BPM, "period": BEAT, "offset": 0.0, "beats": [round(i * BEAT, 5) for i in range(NB)],
            "measured": {"bpm": meas["bpm"], "offset": meas["offset"]}}
    grid.update({"designed_bpm": BPM, "downbeats": [b for i, b in enumerate(grid["beats"]) if i >= BAR0 and (i - BAR0) % 4 == 0],
                 "sections": [{"name": "open", "beat": 0}, {"name": "transmission", "beat": 6},
                              {"name": "substations", "beat": 21}, {"name": "renewables", "beat": 27},
                              {"name": "railways", "beat": 31}, {"name": "underground", "beat": 38},
                              {"name": "distribution", "beat": 46}, {"name": "mark", "beat": 52}],
                 "duration": DUR, "source": "pci-applications/audio/score.py drum stem"})
    (FILM / "beats.json").write_text(json.dumps(grid, indent=1))
    print(f"beats: {grid['bpm']} bpm, offset {grid['offset'] * 1000:.1f} ms, dur {DUR}")


if __name__ == "__main__":
    main()
