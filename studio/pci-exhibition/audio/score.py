# /// script
# requires-python = ">=3.10"
# dependencies = ["librosa>=0.10", "numpy", "scipy", "soundfile"]
# ///
"""PCI Cables Industries, exhibition film: the score. 80 BPM, 4/4, 166.7 beats = 125.0 s, D minor.

    MOTION_REEL_SKILL=<skill> uv run pci-exhibition/audio/score.py

Arc (beats):
  0-16    01 arrival   a wide Dm drone opens from dark, high shimmer; heartbeat sub on each bar;
                       the arrival bell at b10 (D6 A5 F5), on the cut from orbit into the real works, a riser into b16
  16-56   02 making    the line starts: half-time kick, ticking 8ths, a bass ostinato and a
                       plucked D-minor arpeggio, one chord per bar, under the real footage;
                       Bb - C carry the drums and the warehouse into the range
  56-84   03 range     fuller: claps on 2 and 4, brighter pads; each hero product owns a bar
  84-92   04 grid      lift: Bb - C, rising arpeggio, open hats
  92-100  04 numbers   Dm - F, four-on-the-floor so each counter lands on a kick
  100-148 05 trusted   the client chapter: a title bar, then a screen per sector (b104, 116, 124, 132), each
                       arriving on a crash; 16th hats lift under the wall (b140-148)
  148-158 06 reach     drums drop out; pad and plucks under the arcs; a riser into the mark
  158-167 the mark     braam + sub on b158, Bb(add9) - F/A, resolving to F major for the end card;
                       the last beat thins to the D drone the film opens on, so the loop is seamless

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
BPM = 80
BEAT = 60 / BPM
DUR = 125.0
N = int(SR * DUR)
seed(20261217)

CHORDS = {  # voicings: pad (mid), bass root, arpeggio tones
    "Dm": (["D3", "F3", "A3", "D4"], "D2", ["D4", "F4", "A4", "D5", "A4", "F4"]),
    "Bb": (["Bb2", "D3", "F3", "Bb3"], "Bb1", ["Bb3", "D4", "F4", "Bb4", "F4", "D4"]),
    "F": (["F3", "A3", "C4", "F4"], "F2", ["F4", "A4", "C5", "F5", "C5", "A4"]),
    "C": (["C3", "E3", "G3", "C4"], "C2", ["C4", "E4", "G4", "C5", "G4", "E4"]),
    "Gm": (["G2", "Bb2", "D3", "G3"], "G1", ["G3", "Bb3", "D4", "G4", "D4", "Bb3"]),
    "Bbadd9": (["Bb2", "F3", "C4", "D4"], "Bb1", ["Bb3", "F4", "C5", "D5", "C5", "F4"]),
    "F/A": (["A2", "F3", "C4", "A4"], "A1", ["A3", "C4", "F4", "A4", "F4", "C4"]),
    "A": (["A2", "C#3", "E3", "A3"], "A1", ["A3", "C#4", "E4", "A4", "E4", "C#4"]),
}
# one chord per bar from b16 to b156
PROG = (["Dm", "Bb", "F", "C", "Dm", "Bb", "F", "C"]                 # b16-48, the making
        + ["Bb", "C"]                                               # b48-56, the drums, the warehouse
        + ["Dm", "Bb", "F", "C", "Dm", "Bb", "C"]                   # b56-84, the range (heroes b56-72, full range b72-84)
        + ["Bb", "C"]                                               # b84-92, the grid lift
        + ["Dm", "F"]                                               # b92-100, PCI in numbers
        + ["Bb"]                                                    # b100-104, trusted by: the title
        + ["Dm", "Bb", "F", "C", "Dm", "Bb", "F", "Gm", "C", "Bb"]   # b104-144, the four sector screens and the wall
        + ["C"]                                                     # b144-148, the wall lets go
        + ["Dm", "Bb"])                                             # b148-156, reach settles
assert len(PROG) * 4 == 156 - 16
BAR0 = 16
MARK = 158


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
    """The finale's low brass-like hit: detuned saws through an opening then closing low-pass."""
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

    # ---- Act 1: orbit (b0-16)
    drone = pad_chord(["D2", "A2", "D3", "F3"], T(17), (180, 900), attack=4.0, release=1.5, voices=5, detune=.1)
    music.add(drone, 0, .55)
    air.add(shimmer(["A5", "D6", "F6"], T(16)), 0, .16)
    for b in (0, 4, 8, 12):                          # a heartbeat sub on each bar, soft
        drums.add(kick(soft=True), b, .42)
        drums.add(kick(soft=True), b + .5, .22)
    for b, nt in ((10, "D6"), (10.5, "A5"), (11, "F5")):  # arrival in the works (the cut at b10)
        music.add(bell(nt, 3.2), b, .22, pan=(.25 if nt == "A5" else -.1))
    fx.add(riser(T(3)), 13, .28)                     # ends on b16

    # ---- Acts 2-5: the line (b16-116)
    for i, name in enumerate(PROG):
        b0 = BAR0 + 4 * i
        pad, root, arp = CHORDS[name]
        making, testing, rng_ = b0 < 56, False, 56 <= b0 < 84
        grid, numbers, trusted, reach = 84 <= b0 < 92, 92 <= b0 < 100, 100 <= b0 < 148, b0 >= 148
        lift = grid or numbers or trusted
        bright = 1500 if making else 2400 if rng_ else 3200
        music.add(pad_chord(pad, T(4.2), (bright * .6, bright), attack=.25, release=.6), b0, .34 if making else .4)
        # bass ostinato: root on 8ths, octave jumps on the off-beats of beat 2 and 4
        if not reach:
            for k in range(8):
                nt = root if k not in (3, 7) else root[:-1] + str(int(root[-1]) + 1)
                bass.add(bass_note(nt, BEAT * .45, 700 if making else 1000), b0 + k * .5, .5 if not testing else .58)
        else:
            bass.add(bass_note(root, T(4), 400), b0, .4)
        # plucked arpeggio, 8ths; in the lift bars it climbs an octave in the second half
        for k in range(8):
            nt = arp[k % len(arp)]
            if lift and k >= 4:
                nt = nt[:-1] + str(int(nt[-1]) + 1)
            music.add(pluck([nt], .3, 2600 if making else 3600), b0 + k * .5, .2 if not reach else .13,
                      pan=(-.35 if k % 2 else .35))
        # drums
        if not reach:
            drums.add(kick(), b0, .75)
            if numbers:
                for o in (1, 2, 3):
                    drums.add(kick(), b0 + o, .6)
            else:
                drums.add(kick(), b0 + 2.5 if rng_ or lift else b0 + 2, .55)
            for k in range(8):
                drums.add(hat(open_=grid and k == 7), b0 + k * .5, .1 if k % 2 else .06, pan=.2)
            if trusted:                                  # 16th ticks under the cards, fuller under the wall
                for k in range(16):
                    drums.add(hat(), b0 + k * .25, .05 if b0 >= 140 else .03, pan=(-.3 if k % 2 else .3))
            if testing:                                  # tension: 16th hats building through the pull
                for k in range(16):
                    drums.add(hat(), b0 + k * .25, .03 + .03 * k / 16 + (.02 if b0 >= 68 else 0), pan=-.2)
            if rng_ or lift:
                drums.add(clap(), b0 + 1, .32); drums.add(clap(tight=True), b0 + 3, .32)
            elif b0 >= 24:
                drums.add(clap(tight=True), b0 + 3, .18)
        if b0 in (56, 84, 92, 100, 104, 116, 124, 132, 140):
            drums.add(crash(2.2), b0, .12)
    # the grid lift: a riser into b92; the wall at b140, a whoosh back to orbit at b148
    fx.add(riser(T(4)), 88, .2)
    fx.add(riser(T(4)), 136, .22)                      # into the wall
    drums.add(sub_drop(1.4, 66, 30), 140, .45)
    fx.add(whoosh(T(3), 200, 3000, .7), 146.3, .15)    # the wall lets go, back to orbit
    air.add(shimmer(["D6", "F6", "A6"], T(10)), 148, .14)
    # reach to the mark: hold D minor under a riser
    music.add(pad_chord(CHORDS["Dm"][0], T(2.4), (900, 2000), attack=.2, release=.4), 156, .36)
    fx.add(riser(T(3)), 155, .26)

    # ---- the mark (b158-167)
    fx.add(braam(T(5)), 158, .5)
    drums.add(sub_drop(1.8, 70, 28), 158, .6)
    drums.add(crash(3.0), 158, .12)
    music.add(pad_chord(CHORDS["Bbadd9"][0], T(2.2), (900, 2600), attack=.05, release=.5), 158, .45)
    music.add(pad_chord(CHORDS["F/A"][0], T(2.2), (900, 2600), attack=.3, release=.5), 160, .42)
    for k, nt in enumerate(["Bb4", "D5", "F5", "C6", "A5", "F5", "C5", "A4"]):  # glint plucks over the mark
        music.add(pluck([nt], .5, 4200), 158.5 + k * .5, .14, pan=(-.4 if k % 2 else .4))
    music.add(bell("A5", 3.5), 161, .18, pan=.2)
    # end card: F major, the relative major, warm and resolved; then thin to the D drone
    music.add(pad_chord(["F2", "C3", "F3", "A3", "C4"], T(4.5), (1800, 500), attack=.25, release=1.2), 162, .5)
    bass.add(bass_note("F1", T(3), 300), 162, .45)
    music.add(bell("F5", 4), 162, .16, pan=-.15)
    # the loop: the opening drone fades back in under the last beat so 95.0 s meets 0.0 s
    music.add(pad_chord(["D2", "A2", "D3", "F3"], T(2.6), (180, 300), attack=1.6, release=.01), 164.07, .45)
    air.add(shimmer(["A5", "D6", "F6"], T(2.2)), 164.47, .1)

    # ---- mix
    kick_t = [T(BAR0 + 4 * i + o) for i, nm in enumerate(PROG) for o in (0, 2) if BAR0 + 4 * i < 148]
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
    grid = measure_beats(grid_src, SR, BPM, n_beats=167)
    grid.update({"designed_bpm": BPM, "downbeats": grid["beats"][::4],
                 "sections": [{"name": "arrival", "beat": 0}, {"name": "making", "beat": 16},
                              {"name": "ship", "beat": 48}, {"name": "range", "beat": 56},
                              {"name": "grid", "beat": 84}, {"name": "numbers", "beat": 92},
                              {"name": "trusted", "beat": 100}, {"name": "reach", "beat": 148},
                              {"name": "mark", "beat": 158}, {"name": "end", "beat": 162}],
                 "duration": DUR,
                 "source": "pci-exhibition/audio/score.py drum stem, librosa beat_track + onsets, linear fit"})
    (FILM / "beats.json").write_text(json.dumps(grid, indent=1))
    print(f"beats: {grid['bpm']} bpm, offset {grid['offset'] * 1000:.1f} ms, "
          f"{grid['fit_inliers']}/{len(grid['detected'])} inliers, fit rms {grid['fit_residual_ms']} ms")


if __name__ == "__main__":
    main()
