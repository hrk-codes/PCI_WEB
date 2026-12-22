# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""PCI Cables Industries, client film: the score. 72 BPM, 4/4, 60 beats = 50.0 s, D minor, the exhibition film's
voice at a statelier pace. It follows the main film at the booth: it opens on the D drone the main film's loop ends
on, and ends on it again, so main -> clients -> main plays as one piece.

    MOTION_REEL_SKILL=<skill> uv run pci-clients/audio/score.py

Arc (beats):
  0-8     open      the D drone, a high shimmer, heartbeat sub; a bell on the title (b2), a riser into b8
  8-44    screens   four screens of logos, 9 beats each (b8, 17, 26, 35): kick, hats, bass ostinato, plucked
                    arpeggio, a chord a bar; each screen a little fuller; a crash and a soft whoosh on each change
  44-50   the wall  braam + sub on b44, Bb(add9) - F/A, glint plucks as the logos land
  50-60   the mark  F major for the end card, then back to the D drone for the main film's opening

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
BPM = 72
BEAT = 60 / BPM
NB = 60
DUR = NB * BEAT
N = int(SR * DUR)
seed(20261221)

CHORDS = {  # voicings: pad (mid), bass root, arpeggio tones
    "Dm": (["D3", "F3", "A3", "D4"], "D2", ["D4", "F4", "A4", "D5", "A4", "F4"]),
    "Bb": (["Bb2", "D3", "F3", "Bb3"], "Bb1", ["Bb3", "D4", "F4", "Bb4", "F4", "D4"]),
    "F": (["F3", "A3", "C4", "F4"], "F2", ["F4", "A4", "C5", "F5", "C5", "A4"]),
    "C": (["C3", "E3", "G3", "C4"], "C2", ["C4", "E4", "G4", "C5", "G4", "E4"]),
    "Gm": (["G2", "Bb2", "D3", "G3"], "G1", ["G3", "Bb3", "D4", "G4", "D4", "Bb3"]),
    "Bbadd9": (["Bb2", "F3", "C4", "D4"], "Bb1", ["Bb3", "F4", "C5", "D5", "C5", "F4"]),
    "F/A": (["A2", "F3", "C4", "A4"], "A1", ["A3", "C4", "F4", "A4", "F4", "C4"]),
}
BAR0 = 8
WALL = 44
# one chord a bar, b8-44
PROG = ["Dm", "Bb", "F", "C", "Dm", "Bb", "Gm", "C", "C"]
assert len(PROG) * 4 == WALL - BAR0
SCREENS = [8, 17, 26, 35]
SECTIONS = [("open", 0), ("screen1", 8), ("screen2", 17), ("screen3", 26), ("screen4", 35), ("wall", 44), ("mark", 50)]


def section(b):
    name = "open"
    for n, s in SECTIONS:
        if b >= s:
            name = n
    return name


def bell(note, length=3.0):
    """Struck bell: inharmonic partials, the higher ones dying first."""
    n = int(length * SR)
    t = tvec(n)
    f = hz(note)
    x = np.zeros(n)
    for ratio, amp, dec in ((1, 1, 1.6), (2.0, .5, 1.0), (2.76, .35, .6), (5.4, .2, .3), (8.93, .1, .15)):
        x += amp * np.sin(2 * np.pi * f * ratio * t) * np.exp(-t / dec)
    return x * (1 - np.exp(-t / .002)) / 2


def shimmer(notes, length):
    """High glassy pad: sines with slow vibrato and a long fade in/out."""
    n = int(length * SR)
    t = tvec(n)
    L, R = np.zeros(n), np.zeros(n)
    for i, nt in enumerate(notes):
        f = hz(nt)
        vib = 1 + .003 * np.sin(2 * np.pi * (.21 + .07 * i) * t)
        x = np.sin(2 * np.pi * np.cumsum(f * vib) / SR)
        p = .5 + (.3 if i % 2 else -.3)
        L += x * np.sqrt(1 - p); R += x * np.sqrt(p)
    env = np.minimum(1, t / (length * .35)) * np.minimum(1, (length - t) / (length * .3))
    return np.stack([L, R]) * env / len(notes)


def braam(length=3.5):
    """The wall's low brass-like hit: detuned saws through an opening then closing low-pass."""
    n = int(length * SR)
    t = tvec(n)
    x = np.zeros(n)
    for nt in ("Bb0", "F1", "Bb1", "D2"):
        for d in (.996, 1.0, 1.005):
            x += saw(hz(nt) * d, n, phase0=rng.uniform())
    fc = 150 + 1600 * np.exp(-t / .35) * (1 - np.exp(-t / .03))
    x = sweep_filter(x, fc, "lowpass", 1.1)
    return np.tanh(1.4 * x / 6) * np.exp(-t / 1.6)


def main():
    T = lambda b: b * BEAT
    drums = Bus(DUR, BPM); bass = Bus(DUR, BPM); music = Bus(DUR, BPM); air = Bus(DUR, BPM); fx = Bus(DUR, BPM)

    # ---- open (b0-8)
    drone = pad_chord(["D2", "A2", "D3", "F3"], T(9), (180, 900), attack=1.2, release=1.5, voices=5, detune=.1)
    music.add(drone, 0, .55)
    air.add(shimmer(["A5", "D6", "F6"], T(8)), 0, .16)
    for b in (0, 4):
        drums.add(kick(soft=True), b, .42)
        drums.add(kick(soft=True), b + .5, .22)
    for b, nt in ((2, "D6"), (2.5, "A5"), (3, "F5")):  # the title
        music.add(bell(nt, 3.2), b, .2, pan=(.25 if nt == "A5" else -.1))
    fx.add(riser(T(3)), 5, .26)                        # ends on b8

    # ---- the screens (b8-44)
    for i, name in enumerate(PROG):
        b0 = BAR0 + 4 * i
        pad, root, arp = CHORDS[name]
        lvl = min(3, (b0 + 2 - 8) // 9)                 # which screen the bar mostly belongs to: 0..3
        bright = (1500, 2100, 2800, 3400)[lvl]
        music.add(pad_chord(pad, T(4.2), (bright * .6, bright), attack=.25, release=.6), b0, .34 + .02 * lvl)
        for k in range(8):
            nt = root if k not in (3, 7) else root[:-1] + str(int(root[-1]) + 1)
            bass.add(bass_note(nt, BEAT * .45, 700 + 120 * lvl), b0 + k * .5, .5)
        for k in range(8):
            nt = arp[k % len(arp)]
            if lvl >= 2 and k >= 4:
                nt = nt[:-1] + str(int(nt[-1]) + 1)
            music.add(pluck([nt], .3, 2600 + 400 * lvl), b0 + k * .5, .2, pan=(-.35 if k % 2 else .35))
        drums.add(kick(), b0, .75)
        drums.add(kick(), b0 + (2 if lvl == 0 else 2.5), .55)
        for k in range(8):
            drums.add(hat(open_=lvl == 3 and k == 7), b0 + k * .5, .1 if k % 2 else .06, pan=.2)
        if lvl >= 1:
            for k in range(16):
                drums.add(hat(), b0 + k * .25, .03 + .01 * lvl, pan=(-.3 if k % 2 else .3))
        if lvl >= 2:
            drums.add(clap(), b0 + 1, .28); drums.add(clap(tight=True), b0 + 3, .28)
        else:
            drums.add(clap(tight=True), b0 + 3, .18)
    for b in SCREENS[1:]:
        drums.add(crash(2.2), b, .12)
        fx.add(whoosh(T(2), 300, 3000, .7), b - 1, .12)
    air.add(shimmer(["D6", "F6", "A6"], T(9)), 26, .1)
    fx.add(riser(T(4)), 40, .3)                        # into the wall

    # ---- the wall (b44-50)
    fx.add(braam(T(5)), WALL, .5)
    drums.add(sub_drop(1.8, 70, 28), WALL, .6)
    drums.add(crash(3.0), WALL, .12)
    music.add(pad_chord(CHORDS["Bbadd9"][0], T(4.2), (900, 2600), attack=.05, release=.5), WALL, .45)
    music.add(pad_chord(CHORDS["F/A"][0], T(2.4), (900, 2600), attack=.3, release=.5), 48, .42)
    for k, nt in enumerate(["Bb4", "D5", "F5", "C6", "A5", "F5", "C5", "A4"]):
        music.add(pluck([nt], .5, 4200), WALL + .5 + k * .5, .14, pan=(-.4 if k % 2 else .4))
    for b in (44, 46, 48):
        drums.add(kick(soft=True), b, .4)
    # ---- the mark (b50-60): F major, resolved, then the D drone the main film opens on
    music.add(bell("A5", 3.5), 50.5, .18, pan=.2)
    music.add(pad_chord(["F2", "C3", "F3", "A3", "C4"], T(6.5), (1800, 500), attack=.25, release=1.2), 50.5, .5)
    bass.add(bass_note("F1", T(3), 300), 50.5, .45)
    music.add(bell("F5", 4), 51, .16, pan=-.15)
    music.add(pad_chord(["D2", "A2", "D3", "F3"], T(3.2), (180, 300), attack=1.6, release=.01), NB - 3.2, .45)
    air.add(shimmer(["A5", "D6", "F6"], T(2.6)), NB - 2.6, .1)

    # ---- mix
    kick_t = [T(BAR0 + 4 * i + o) for i in range(len(PROG)) for o in (0, 2)]
    pump = sidechain(kick_t, music.x.shape[1], .3, .14)
    ir = reverb_ir(2.6, .8)
    wet_src = music.x * .45 + air.x * .8 + fx.x * .3 + drums.x * .05
    wet = np.stack([signal.fftconvolve(wet_src[c], ir[c])[: wet_src.shape[1]] for c in range(2)])
    bed = drums.x * .8 + bass.x * pump * .7 + music.x * pump * .8 + air.x * .9 + fx.x * .7 + wet * .5
    bed = np.stack([filt(ch, "highpass", 26) for ch in bed])[:, :N]
    bed /= np.abs(bed).max() + 1e-9
    bed *= .5
    sf.write(HERE / "music.wav", bed.T, SR, subtype="PCM_24")

    grid_src = drums.x[:, :N].mean(axis=0)
    grid = measure_beats(grid_src, SR, BPM, n_beats=NB)
    if grid["bpm"] > BPM * 1.5:   # the eighth-note hats can lock the tracker at double time: keep every other beat
        grid["offset"] = grid["beats"][0]
        grid["period"] *= 2; grid["bpm"] = round(grid["bpm"] / 2, 3)
        grid["beats"] = [round(grid["offset"] + i * grid["period"], 5) for i in range(NB)]
    grid.update({"designed_bpm": BPM, "downbeats": grid["beats"][::4],
                 "sections": [{"name": n, "beat": b} for n, b in SECTIONS],
                 "duration": DUR,
                 "source": "pci-clients/audio/score.py drum stem, librosa beat_track + onsets, linear fit"})
    (FILM / "beats.json").write_text(json.dumps(grid, indent=1))
    print(f"beats: {grid['bpm']} bpm, offset {grid['offset'] * 1000:.1f} ms, "
          f"{grid['fit_inliers']}/{len(grid['detected'])} inliers, fit rms {grid['fit_residual_ms']} ms")


if __name__ == "__main__":
    main()
