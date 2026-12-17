# PCI Cables: From Dankuni to the Grid (shot list v2)
60 s · 80 bpm · 80 beats (1 beat = 0.75 s, 1 bar = 3 s) · format: 16:9 YouTube, 4K master for the booth screen
Music: bespoke synthesized cinematic score in D minor: slow drone and piano, a low pulse from the product range on, resolving on the logo · VO: none
Pace: premium and unhurried. Shots of 4.5–12 s with slow, weighted camera moves; at most one short caption on screen at a time.
Loop: the last frame matches the first (Earth in space), so the booth screen can loop it all day.

**Changes from v1:** photoreal Earth opening, a new product range section (Act 3), and a slower,
more premium pace with fewer, longer shots and less text (20 shots → 13).

Facts used (all from PCI's own site content in this repo): founded 2013 in Dankuni, West Bengal ·
14 products · 25 in-house tests · 3 ISO certifications · 8 BIS licences · conductors for lines up to
800 kV · clients in 17 Indian states · 7 export countries. Tagline from the site: "Built in Bengal.
Strung across India and beyond."

3D models reused from the site (PCI's approved artwork): conductors (`lib/conductor-models.ts`),
power-cable cores and layers (`lib/power-cable-cores.ts`, `lib/cable-models.ts`, `lib/layer-separation.ts`),
aerial bunched cable (`lib/aerial-bunched-model.ts`), control cable (`lib/control-cable-model.ts`)
and the cable-drawn PCI mark (`lib/pci-logo-geometry.ts`). Conductors are aluminium, as in PCI's approved site film.

## Act 1: Arrival (0–12 s)

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 1 | 0–16 | 0.0–12.0 | **One-take photoreal descent** | Photoreal Earth in space: real satellite colour, moving cloud layer, thin blue atmosphere, the day/night line with city lights over India. Camera descends through the cloud layer (b8) to satellite imagery of the Hooghly and Dankuni, where an orange pin settles on the works (b12). Caption b12: `DANKUNI · WEST BENGAL` / **SINCE 2013** | One continuous log-space dolly from orbit to low altitude; Earth's turn eases out by b6 | The camera dives into the pin's glow, which becomes the warm light of the drawing die (b16) | low drone swell @0, soft air through clouds @8, pin chime @12, deep boom @16 |

Imagery: public-domain NASA Blue Marble / Black Marble for the globe, and Copernicus Sentinel-2 cloudless
2016 (CC BY 4.0, credited on the end card in small type) for the close view. If those can't be fetched here I'll
ask you for an approved satellite image of the site.

## Act 2: Making (12–30 s): four hero steps, one material followed down the line

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 2 | 16–22 | 12.0–16.5 | **Wire drawing** | Aluminium rod passing through the die under warm light, fine coolant mist, drawn wire running onto a capstan. Caption: **WIRE DRAWING** | Slow macro track alongside the rod, rack focus from die to wire | Wires run out of frame toward a bank of bobbins | metal hum @16, soft hiss @18 |
| 3 | 22–28 | 16.5–21.0 | **Stranding** (ref 2 hero) | Dozens of silver wires fan in from bobbins and converge into the closing die; the lay-up cage turns behind. Caption: **STRANDING** | Low camera down the convergence, very slow pull back and a quarter orbit | The stranded conductor slides into the crosshead | rising hum @22, click @27 |
| 4 | 28–34 | 21.0–25.5 | **Insulation** (ref 3) | Conductor leaves the crosshead in XLPE, then four coloured cores (red, yellow, blue, black) glide through the cooling trough with soft steam. Caption: **XLPE INSULATION** | One continuous side dolly from the crosshead along the trough | The four cores rise and twist together | low thud @28, water and steam @30 |
| 5 | 34–40 | 25.5–30.0 | **Laying up, armour, sheath** | The cores twist into one assembly, galvanised armour wires wrap it at a raking angle (ref 2), and the black outer sheath closes with "PCI CABLES" printed on it. Caption: **ARMOUR & SHEATH** | Camera spirals slowly with the lay, then settles on the print | The finished cable glides onto a dark showroom plinth | metallic ticks @34–36, hiss @38, whoosh @39.5 |

## Act 3: The range (30–45 s): new

A dark, premium showroom: a single plinth, a warm key light, soft reflections, haze. Each product arrives,
turns slowly and opens its layers (using the site's layer-separation models), then hands over to the next.
One caption per product: the family name, with an optional rating line from the catalogue.

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 6 | 40–44 | 30.0–33.0 | **Power cables** | Armoured XLPE power cable opens: sheath, armour, bedding, coloured cores, conductor. **POWER & CONTROL CABLES** | Slow 30° orbit, layers part along the length | Layers close; the cable slides off the plinth as the next product glides in | soft whoosh @40, layer ticks @41–43 |
| 7 | 44–48 | 33.0–36.0 | **Aerial bunched cable** | The aerial bunched cable twists into view, its cores parting. **AERIAL BUNCHED CABLES** · up to 1.1 kV | Low angle, slow rise | Same hand-over move | whoosh @44 |
| 8 | 48–52 | 36.0–39.0 | **Overhead conductors** | ACSR: aluminium layers lift away to show the steel core; then AAAC and HTLS profiles glide in beside it. **OVERHEAD CONDUCTORS** · AAC · AAAC · ACSR · AACSR · HTLS | End-on to side-on reveal | Same hand-over move | layer ticks @48–50 |
| 9 | 52–60 | 39.0–45.0 | **Earth wire, then the full family** | Galvanised earth wire, then the camera pulls back as all products stand together on the plinth. **14 PRODUCTS · ONE WORKS** | Slow wide pull back, held for 3 s | The conductor in front stretches out of frame into a power line | soft impact @56, swell @58 |

## Act 4: Proof, reach, mark (45–60 s)

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 10 | 60–66 | 45.0–49.5 | **To the grid** | Lattice towers at blue hour, PCI conductors spanning to the horizon, a warm current pulse travelling the line. **FOR LINES UP TO 800 kV**, small line beneath: 25 in-house tests · 3 ISO · 8 BIS licences | Slow crane up the tower, pitching up to the sky | The sky becomes orbit and photoreal Earth again (bookend) | riser @60, lift @64 |
| 11 | 66–72 | 49.5–54.0 | **Reach** | Photoreal Earth at night; thin warm arcs rise from Dankuni to client states, then to export countries. **17 STATES · 7 COUNTRIES** | Slow orbit, arcs drawn on the half-beats | The arcs gather back into the Dankuni pin | soft pluck per arc, swell @70 |
| 12 | 72–76 | 54.0–57.0 | **PCI mark** | The pin's light unfurls into the cable-drawn 3D PCI CABLES mark: orange P, blue C, rising I, CABLES strung | Mark turns to face camera, one light glint @75 | — | boom @72, string plucks @73–74, bell @75 |
| 13 | 76–80 | 57.0–60.0 | End card (hold) | Mark + **PCI Cables Industries** · "Built in Bengal. Strung across India and beyond." · pcicablesindustries.com · small imagery credit | Held; in the last beat the mark recedes and the view eases back to the opening Earth frame | Last frame = first frame (loop) | resolve chord @76, tail into drone @79 |

Longest stretch without a new event: shot 1 has four events in 12 s (one every 3 s); every other shot changes
within 4.5 s. Captions hold for at least 3 s so they read from the aisle.

## Exhibition logic
- **Muted-first:** the whole story reads in type; the score is a bonus where the booth has sound.
- **Distance-readable:** caption words ≥ 4% of frame height, one caption at a time, 6% safe margin for LED walls.
- **Seamless loop:** frame 0 and the final frame match.
- **Deliverables:** `PCI_exhibition_4K.mp4` (3840 × 2160, booth screen), `PCI_exhibition_1080p.mp4` (YouTube) and a poster frame.
