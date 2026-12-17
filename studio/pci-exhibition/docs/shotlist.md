# PCI Cables: From Dankuni to the Grid (shot list v3)
60 s · 80 bpm · 80 beats (1 beat = 0.75 s, 1 bar = 3 s) · format: 16:9 YouTube, 4K master for the booth screen
Music: bespoke synthesized cinematic score in D minor: slow drone and piano, a low pulse from the product range on, resolving on the logo · VO: none
Pace: premium and unhurried. Shots of 4.5–12 s with slow, weighted camera moves; at most one short caption on screen at a time.
Loop: the last frame matches the first (Earth in space), so the booth screen can loop it all day.

**Changes from v2:** the PCI 3D logo from the site now runs through every act as the film's signature
("the mark is made, not drawn"): it is the pin at Dankuni (Act 1), the production line manufactures
it stroke by stroke (Act 2), it stands as the showroom's monument behind the products (Act 3), and it
rises over the Earth for the finale (Act 4).

**The 3D logo:** PCI's own cable-built mark from the site (`lib/pci-mark.ts`, `lib/pci-logo-geometry.ts`,
used on the About page, the header and the homepage hero film). Every stroke is a real round cable whose
straight-on view matches the flat logo exactly: the orange P ends in a cut cable showing its insulation and
strands, the blue C, the blue I, and CABLES in satin steel. No company-suffix line, as on the site.

Facts used (all from PCI's own site content in this repo): founded 2013 in Dankuni, West Bengal ·
14 products · 25 in-house tests · 3 ISO certifications · 8 BIS licences · conductors for lines up to
800 kV · clients in 17 Indian states · 7 export countries. Tagline from the site: "Built in Bengal.
Strung across India and beyond."

Other 3D models reused from the site: conductors (`lib/conductor-models.ts`), power-cable cores and layers
(`lib/power-cable-cores.ts`, `lib/cable-models.ts`, `lib/layer-separation.ts`), aerial bunched cable
(`lib/aerial-bunched-model.ts`) and control cable (`lib/control-cable-model.ts`). Conductors are aluminium.

## Act 1: Arrival (0–12 s): the logo is the pin

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 1 | 0–16 | 0.0–12.0 | **One-take photoreal descent** | Photoreal Earth in space: satellite colour, moving clouds, thin blue atmosphere, city lights over India on the night side. Camera descends through the cloud layer (b8) to satellite imagery of the Hooghly and Dankuni. At b12 the pin arrives: **the orange cable end of the PCI P**, standing upright over the works like a beacon, its strands glowing. Caption b12: `DANKUNI · WEST BENGAL` / **SINCE 2013** | One continuous log-space dolly from orbit down to the beacon; Earth's turn eases out by b6 | The camera dives into the cut end: its strands become the wire being drawn (b16) | low drone swell @0, soft air through clouds @8, pin chime @12, deep boom @16 |

Imagery: public-domain NASA Blue Marble / Black Marble for the globe, and Copernicus Sentinel-2 cloudless
2016 (CC BY 4.0, credited on the end card in small type) for the close view. If those can't be fetched here I'll
ask you for an approved satellite image of the site.

## Act 2: Making (12–30 s): the line manufactures the logo

The four process steps play as before, but the line now ends in a dark hall where its output forms the
mark. Each step builds one part of the logo, so the viewer watches PCI's identity come off the line.

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 2 | 16–22 | 12.0–16.5 | **Wire drawing** | Aluminium rod through the die under warm light, fine coolant mist, drawn wire running onto a capstan. Caption: **WIRE DRAWING** | Slow macro track alongside the rod, rack focus from die to wire | Wires run on toward the stranding cage | metal hum @16, soft hiss @18 |
| 3 | 22–28 | 16.5–21.0 | **Stranding → the P's core** | Silver wires fan in and close in the die (ref 2 hero). The stranded conductor runs on and, in the hall, becomes the seven glowing strands at the heart of the P's cut end. Caption: **STRANDING** | Low camera down the convergence, then a slow follow along the conductor | The conductor enters the crosshead | rising hum @22, click @27 |
| 4 | 28–34 | 21.0–25.5 | **Insulation → P and C** | Conductor leaves the crosshead in orange insulation, glides through the cooling trough with soft steam (ref 3), then rises out of the water and **draws the orange P** in the hall, its cut end opening. A blue core beside it sweeps round into the **blue C**. Caption: **INSULATION** | One continuous side dolly along the trough, craning up as the cable lifts | The camera follows the blue cable up into the I | thud @28, steam @30, swoosh as the P closes @32, C @33 |
| 5 | 34–40 | 25.5–30.0 | **Armour & sheath → I and CABLES** | Galvanised armour wires wrap a cable at a raking angle (ref 2); the finished, sheathed cable raises the **I** and then strings **CABLES** letter by letter in satin steel. The complete 3D mark stands in the hall; one light glint crosses it at b39. Caption: **ARMOUR & SHEATH** | Spiral with the lay, then a slow pull back to reveal the whole mark | The hall lights rise: the hall is the showroom | metallic ticks @34–36, one pluck per letter @36–38, bell glint @39 |

## Act 3: The range (30–45 s): in front of the mark

The finished mark stays as a monumental backdrop, softly rim-lit and slightly out of focus. Products are
presented on a dark plinth in front of it. Each hand-over sends a light sweep across the mark.

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 6 | 40–44 | 30.0–33.0 | **Power cables** | Armoured XLPE power cable opens: sheath, armour, bedding, coloured cores, conductor. **POWER & CONTROL CABLES** | Slow 30° orbit, layers part along the length; the mark glows behind | Layers close; light sweeps the mark as the next product glides in | soft whoosh @40, layer ticks @41–43 |
| 7 | 44–48 | 33.0–36.0 | **Aerial bunched cable** | Aerial bunched cable twists into view, its cores parting. **AERIAL BUNCHED CABLES** · up to 1.1 kV | Low angle, slow rise | Same light sweep | whoosh @44 |
| 8 | 48–52 | 36.0–39.0 | **Overhead conductors** | ACSR: aluminium layers lift away to show the steel core; AAAC and HTLS profiles glide in beside it. **OVERHEAD CONDUCTORS** · AAC · AAAC · ACSR · AACSR · HTLS | End-on to side-on reveal | Same light sweep | layer ticks @48–50 |
| 9 | 52–60 | 39.0–45.0 | **Earth wire, then the family under the mark** | Galvanised earth wire, then the camera pulls back as all products stand together on the plinth beneath the full mark, now in sharp focus. **14 PRODUCTS · ONE WORKS** | Slow wide pull back, held for 3 s | The conductor in front stretches out of frame into a power line | soft impact @56, swell @58 |

## Act 4: Proof, reach, finale (45–60 s): the mark over the Earth

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 10 | 60–66 | 45.0–49.5 | **To the grid** | Lattice towers at blue hour, PCI conductors spanning to the horizon, a warm current pulse travelling the line. **FOR LINES UP TO 800 kV**, small line beneath: 25 in-house tests · 3 ISO · 8 BIS licences | Slow crane up the tower, pitching up to the sky | The sky becomes orbit and the photoreal Earth again (bookend) | riser @60, lift @64 |
| 11 | 66–72 | 49.5–54.0 | **Reach** | Photoreal Earth at night; thin orange arcs rise from the Dankuni beacon to client states, then export countries. **17 STATES · 7 COUNTRIES** | Slow orbit, arcs drawn on the half-beats | The arcs gather back into the beacon | soft pluck per arc, swell @70 |
| 12 | 72–76 | 54.0–57.0 | **Finale: the mark over the Earth** | The beacon's cable rises off the planet and redraws the full 3D mark above the curve of the Earth as the sun crests the horizon behind it (P, C, I, CABLES in one sweep) | Mark turns to face camera, sunrise glint across it @75 | — | boom @72, plucks @73–74, bell @75 |
| 13 | 76–80 | 57.0–60.0 | End card (hold) | Mark over Earth + **PCI Cables Industries** · "Built in Bengal. Strung across India and beyond." · pcicablesindustries.com · small imagery credit | Held; in the last beat the mark folds back into the beacon and the view eases out to the opening Earth frame | Last frame = first frame (loop) | resolve chord @76, tail into drone @79 |

Longest stretch without a new event: shot 1 has four events in 12 s (one every 3 s); every other shot changes
within 4.5 s. Captions hold for at least 3 s so they read from the aisle.

## Exhibition logic
- **Muted-first:** the whole story reads in type; the score is a bonus where the booth has sound.
- **Brand on screen throughout:** the mark appears in every act, so anyone glancing at the booth at any moment
  sees PCI's logo or its cable within a few seconds.
- **Distance-readable:** caption words ≥ 4% of frame height, one caption at a time, 6% safe margin for LED walls.
- **Seamless loop:** frame 0 and the final frame match.
- **Deliverables:** `PCI_exhibition_4K.mp4` (3840 × 2160, booth screen), `PCI_exhibition_1080p.mp4` (YouTube) and a poster frame.
