# PCI Cables: From Dankuni to the Grid (shot list)
60 s · 100 bpm · 100 beats (1 beat = 0.6 s, 1 bar = 2.4 s) · format: 16:9 YouTube, 4K master for the booth screen
Music: bespoke synthesized cinematic score in D minor (drone → pulse → lift → resolve) · VO: none (plays muted at the booth)
Loop: the last frame matches the first, so the booth screen can loop it all day without a visible jump.

Facts used (all from PCI's own site content in this repo): founded 2013 in Dankuni, West Bengal ·
14 products · 25 in-house tests · 3 ISO certifications · 8 BIS licences · conductors for lines up to
800 kV · clients in 17 Indian states · 7 export countries. Tagline from the site: "Built in Bengal.
Strung across India and beyond."

3D models reused from the site (the approved PCI artwork): Earth globe and land data
(`lib/earth-scene.ts`, `public/geography/earth.json`), conductors (`lib/conductor-models.ts`),
power-cable cores and layers (`lib/power-cable-cores.ts`, `lib/cable-models.ts`), and the cable-drawn
PCI mark (`lib/pci-logo-geometry.ts`). Conductors are aluminium, as in PCI's approved site film.

## Act 1: Arrival (the idea of ref 1)

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 1 | 0–16 | 0.0–9.6 | **One-take descent** | Starfield → Earth (navy oceans, land drawn as fine light) turns to India → camera passes through a cloud layer (b8) → West Bengal outline and the Hooghly river → the orange pin drops on Dankuni (b12) with a coordinate readout. Caption b12: `DANKUNI · WEST BENGAL` / **SINCE 2013** | Continuous log-space dolly from orbit to about 2 km altitude; Earth rotation eases out at b6 | Camera dives into the glowing pin, whose light becomes the hot end of the rod (match cut on b16) | drone swell @0, cloud whoosh @8, pin impact + tick @12, deep impact @16 |

## Act 2: Making (refs 2 and 3: one material, followed down the line)

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 2 | 16–20 | 9.6–12.0 | Rod enters the line | Aluminium rod, orange rim light from the die, through rolling stands. Caption: `STEP 01` / **WIRE DRAWING** | Low side tracking shot that matches the rod's speed | Rod passes into a die and the camera follows the thinner wire out | metallic roll @16, tick @18 |
| 3 | 20–24 | 12.0–14.4 | Drawing die macro | Wire pulled through the die, coolant spray, the wire whipping round a capstan | Macro push-in, shallow depth of field | Several wires leave the frame toward the right, into shot 4 | spray hiss @20, whoosh @23.5 |
| 4 | 24–28 | 14.4–16.8 | **Stranding fan** (ref 2 hero) | Dozens of silver wires fanning in from bobbins and converging into the closing die. Caption: `STEP 02` / **STRANDING** | Low camera looking down the convergence, slow pull back | Die output becomes the rotating conductor | rising hum @24, pop @26 |
| 5 | 28–32 | 16.8–19.2 | Lay-up cage | Layers of wires laid in opposite directions, the cage turning; an orange light runs along one strand | Orbit of 40° around the cage | Camera swings to the conductor's cut end | whoosh @28 |
| 6 | 32–36 | 19.2–21.6 | Cross-section | Conductor end-on: layers counter-rotate and lock; light glints across the strand ends. Caption: **AAC · AAAC · ACSR · AACSR · HTLS** | Static macro with a rack focus | The conductor slides forward into the extruder | lock click @33, @34, @35 |
| 7 | 36–40 | 21.6–24.0 | Insulation extrusion | Conductor enters the crosshead and leaves with XLPE insulation. Caption: `STEP 03` / **XLPE INSULATION** | Side-on tracking shot | Insulated core dips into the water | thud @36, hiss @38 |
| 8 | 40–44 | 24.0–26.4 | Water trough (ref 3) | Red, yellow, blue and black cores gliding through the cooling trough, with steam | High three-quarter dolly along the trough | The four cores rise and converge | water @40, steam @42 |
| 9 | 44–48 | 26.4–28.8 | Laying up | The four cores twist into one round assembly. Caption: `STEP 04` / **LAYING UP & ARMOUR** | Camera spirals with the lay | Inner sheath closes over the cores | whoosh @44, pop @46 |
| 10 | 48–52 | 28.8–31.2 | Armour (ref 2) | Galvanised steel wires wrapping the inner sheath at a raking angle | Macro at a raking angle, strong rim light | Armour is covered by the outer sheath | metallic ticks on each beat @48–51 |
| 11 | 52–56 | 31.2–33.6 | Outer sheath | Black sheath closes; "PCI CABLES" print slides past. Caption: `STEP 05` / **SHEATHING** | Close tracking shot along the print | Cable lifts away onto the drum | hiss @52, whoosh @55.5 |
| 12 | 56–60 | 33.6–36.0 | Drum | The finished cable winds onto a full drum; the camera pulls back to show its scale | Pull back, one heavy settle at b58 | Cut to the cable's cut end in the test rig | thud + small shake @58 |

## Act 3: Proof, reach, mark

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 13 | 60–64 | 36.0–38.4 | Test scan | Cut cable end, layered; a scanning light ring travels along it. Large numeral: **25** / IN-HOUSE TESTS | Odometer count-up, slow push | Cable now held in test grips | scan sweep @60, tick per digit |
| 14 | 64–68 | 38.4–40.8 | Breaking-load test | Conductor sample in tensile grips, tension lines glowing. **3 ISO · 8 BIS LICENCES** | Static, with the camera tilting slightly as tension builds | The sample's line becomes a power line at dusk | tension creak @64, impact @67.5 |
| 15 | 68–72 | 40.8–43.2 | To the grid | Lattice tower at blue hour, PCI conductors spanning away; an orange current pulse runs the line. Caption: `OVERHEAD CONDUCTORS` / **FOR LINES UP TO 800 kV** | Rising crane up the tower | Pulse runs to the horizon | riser @68 |
| 16 | 72–76 | 43.2–45.6 | Span to horizon | Many towers to the horizon, the pulse travelling | Camera climbs and pitches up to the sky | Sky becomes orbit and Earth (bookend of shot 1) | lift @72, whoosh @75.5 |
| 17 | 76–82 | 45.6–49.2 | Reach: India | Earth again; arcs rise from Dankuni to client states. **17 STATES** | Slow orbit; arcs draw one by one on 8ths | Camera pulls wider | pluck per arc, impact @76 |
| 18 | 82–88 | 49.2–52.8 | Reach: world | Wider view: arcs to the export countries. **7 EXPORT COUNTRIES** · 14 PRODUCTS | Wider orbit | All arcs gather back into the Dankuni pin | pluck per arc, riser @86 |
| 19 | 88–94 | 52.8–56.4 | **PCI mark** | The pin unfurls into the cable-drawn 3D PCI CABLES mark: orange P cable draws, blue C sweeps, I rises, CABLES strung | Mark turns to face camera, one light glint @93 | — | impact @88, string plucks @90–92, bell @93 |
| 20 | 94–100 | 56.4–60.0 | End card (hold of 3.6 s) | Mark + **PCI Cables Industries** · "Built in Bengal. Strung across India and beyond." · pcicablesindustries.com | Held; at b99 the mark recedes into the starfield | Last frame = first frame (loop) | resolve chord @94, tail into drone @99 |

Longest stretch without a new event: 4 beats (2.4 s). Captions hold for at least 4 beats so they can be read
from the aisle.

## Exhibition logic
- **Muted-first:** the whole story reads in type; the score is a bonus where the booth has sound.
- **Distance-readable:** caption words ≥ 4% of frame height, one caption at a time, 6% safe margin for LED walls.
- **Seamless loop:** frame 3600 matches frame 0.
- **Deliverables:** `PCI_exhibition_4K.mp4` (3840 × 2160, booth screen, H.264 at high bitrate plus an optional
  ProRes), `PCI_exhibition_1080p.mp4` (YouTube), and a poster frame.
