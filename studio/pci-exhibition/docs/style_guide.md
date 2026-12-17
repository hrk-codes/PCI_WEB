# Style guide (from the three supplied references)

References: `ref1_open` (16:9 corporate plant film, first 45 s only), `ref2` (9:16 stranding/armouring
close-ups), `ref3` (9:16 rolling → drawing → extrusion → water trough → drum). Cut data in
`docs/reference/*/cuts.json`.

## What we take from each
- **ref1 (the opening idea):** one unbroken 10 s descent from space to the plant (Earth → India → cloud
  layer → aerial), then a quick rhythm of captioned shots (median 1.24 s, cuts land every 2 beats
  at ~100 bpm). Caption device: a thin vertical accent bar, small upper-case label above a bold word,
  lower-left.
- **ref2 (the close-up language):** macro lenses on moving metal: many wires fanning into a closing
  die, lay-up cages turning, tape/armour wrapping at a raking angle. Shots of 1.4–2.8 s, camera
  almost still while the material moves.
- **ref3 (the process chain):** one material visibly transforming down a line: hot rod → drawn wire
  with coolant spray → coloured insulation leaving the crosshead → steam off the water trough → a
  full drum. Each step hands the material to the next shot.

## Rhythm (for this film: slower and more premium than the references)
80 bpm, 0.75 s per beat, 3 s per bar. Act 1 is a single 12 s photoreal one-take (the idea of ref1).
Process and product shots run 4–6 beats (3–4.5 s), longer than the references' 1.2–2.8 s, with slow,
weighted camera moves. At most one short caption at a time, each held at least 3 s. Big changes on bar
lines; small accents on beats.

## Motion vocabulary
- Camera: slow, heavy dollies and orbits on springs (`SPRING.gentle`), log-space zooms. No handheld
  shake except one impact (the drum landing).
- Signature move: **the material is the transition.** The rod in shot 4 is the wire in shot 5, the
  stranded conductor exits frame into the extruder in shot 7, and so on. The camera follows one
  continuous product from the map pin to the grid.
- Entrances: captions wipe in behind the accent bar (mask from the bar outwards), 8–10 frames,
  no fades. Numbers count up on a mechanical odometer roll.
- Exits: caption slides back into the bar; 3D cuts on the beat, never to black.

## Composition
Left-aligned editorial captions on a 12-column grid, safe margin 6% (big LED walls crop edges).
Subject on the right two-thirds, type on the left third. Strong scale contrast: macro detail vs
continental scale.

## Colour + texture (brand wins)
- Opening and reach: photoreal Earth (satellite colour, clouds, atmosphere, city lights).
- Process and showroom: PCI deep navy `#081b2e` → `#102439`, studio-dark, lit with a cool rim and a warm key.
- Accent (the only one): PCI orange `#fd8b01` / web `#ff7444`: caption bar, current pulses,
  the hot rod, the map pin.
- Materials: aluminium (neutral silver, as in PCI's approved cable film), galvanised steel armour,
  insulation in the standard red / yellow / blue / black, black outer sheath. Logo blue `#2196f3`
  only inside the PCI mark.
- Light: volumetric haze, subtle bloom on emissive only (0.25, threshold 0.9), fine grain in post.

## Type in motion
Inter Display Bold (display) + Inter Medium (UI), both installed locally. Captions: label 34 px caps
tracked +12%, word 96 px bold at 1080p (≥ 4% of frame height, readable at 8–10 m on a booth screen).
Facts as large numerals (220 px) with a short unit line.

## Do / don't
- Do keep every word readable with the sound off: exhibitions play muted.
- Do make the last frame match the first so the film loops seamlessly all day.
- Do use only PCI's real facts from the website content (`content/*.ts`).
- Don't fade from black, flash on cuts, or use particle bursts.
- Don't show invented machine brand plates, people or a fake factory exterior.
- Don't stack more than one caption at a time.
