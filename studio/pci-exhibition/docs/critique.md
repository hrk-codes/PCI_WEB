# Critique log

## Round 1 (contact sheet every beat, phone pages, sync.py)

| | score | evidence |
|---|---|---|
| Hook | 6 | b0–5: a small static globe on black; nothing to read until b12 (9 s). |
| Readability (phone) | 7 | Words read; orange labels (32 px) are too small on phone pages, e.g. b28 "THE MAKING 03" over the cores. |
| Motion quality | 7 | Descent, handovers and pulls are weighted; the finale opens on ~1.5 s of empty horizon (b72–73) before the mark draws. |
| Variety | 8 | Orbit → cloud → beacon → four process macros → showroom → grid → night Earth → mark. |
| Brand accuracy | 8 | Site's own 3D mark and product models, PCI orange as the only accent, real facts (21 / 800 kV / 23 / 9 / 25 / 3 ISO / 8 BIS). |
| Sound sync | 8 | 37/48 hits within 20 ms, median 5.3 ms; outliers are caption ticks masked under larger hits. -14.0 LUFS, -1.2 dBTP. |

Checks: no banned defaults ✓ · longest gap 0–4.5 s (b0–6) ✗ · no blank cuts except the planned dip at b60 ✓ · captions readable ✓ (labels marginal) · one accent ✓

Worst three, fixed:
1. Descent showed a hard-edged light rectangle (b5–6) and went soft at b9. Cause: a hazy acquisition patch in EOX's 2016
   z6/z9 tiles, and the ground target still 120 km west of the sharp z12 tile. Dehazed the z6 patch (fitted haze model
   at its edges), dropped the z9 top rows, glided onto Dankuni by 6.8 s. The cloud veil is now an even, billowing whiteout.
2. Finale dead air: the mark now starts drawing on the cut (b72) and settles by b75.
3. Labels 32 → 38 px, subs 31 → 34 px; caption scrim widened. Plus a hook: the site's tagline "BUILT IN BENGAL." on
   b1.5–6 and the globe starts closer (19,000 km), so frame 0 already holds the planet large.
