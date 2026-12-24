# PCI Cables: From Dankuni to the Grid (shot list v10)

**v10: 159.67 s, the applications film inside the film.** The applications film ("Where our conductors work",
pci-applications, real footage with the current lit on the real cables) now runs between 05 TRUSTED BY and 06
REACH: who trusts PCI, where its conductors work, how far it reaches. It is rendered in embed mode
(`RENDER_QUERY=embed=1`, 0 to its b52 = 34.67 s): no end card or fades, and its seven application chapters are
unnumbered, so they read as a feature inside the film's six numbered chapters. The film's own chapter bar hands over
at both ends: it is drawn exactly as here, 05 complete as it leaves and 06 at its start as it returns, so the cut back
to the night Earth matches frame for frame. Everything else is v9; Reach and the finale run 34.67 s later.
Built by `tools/merge_applications.sh` (v9's 4K chunks stream-copied, the 108-120 s chunk split at 111 s).

| Chapter | Time (s) | Shot |
|---|---|---|
| 01-05 | 0–111 | as v9 |
| Where our conductors work | 111–145.67 | Transmission, 800 kV conductors, HTLS, substations, renewables, railways (catenary and buried earth conductor), underground (X-ray of a city's LT cable network, stepped XLPE cable), distribution (an Indian street, ABC section, substation-to-home chain) |
| 06 Reach | 145.67–153.17 | as v9 |
| Finale | 153.17–159.67 | as v9 (loops) |

Sound: the v9 mix to 111 s, the applications mix to its b52 (its lift lands on Reach), then the v9 mix from 111 s.

---

## Earlier: shot list v9

**v9: 125 s, six chapters, the clients inside the film.** The client logo section (built first as the separate
pci-clients film) now runs inside the main film as its own chapter, 05 TRUSTED BY, where the split-flap board of
client names was: after the proof (800 kV, PCI in numbers) and before the reach, so the international clients
hand over to the night Earth. It replaces the board rather than repeating it, and the client film's own Earth
opening and end card are left out (the main film has both). Chapters 01-04 are unchanged; Reach and the finale run
30 s later.

125 s · 80 bpm · 166.7 beats · 16:9, 4K master (3840 × 2160, 60 fps) · loops.

| Chapter | Time (s) | Beats | Shot |
|---|---|---|---|
| 01 Arrival | 0–12 | 0–16 | as v8 |
| 02 The making | 12–42 | 16–56 | as v8 |
| 03 The range | 42–63 | 56–84 | as v8 |
| 04 Proof | 63–75 | 84–100 | 800 kV grid; PCI in numbers |
| 05 Trusted by | 75–78 | 100–104 | Dip into the 3D cable studio (src/clients.ts): PCI's conductors turning in lanes on a black mirror floor, orange current lines. "05 · TRUSTED BY" / OUR CLIENTS / the four sectors and their counts |
| | 78–87 | 104–116 | Power utilities only: 12 cards, 6 × 2 |
| | 87–93 | 116–124 | Rail & public sector only: 9 cards, 5 over 4 |
| | 93–99 | 124–132 | International only: 7 cards, 4 over 3 |
| | 99–105 | 132–140 | Renewables only: 6 cards, 3 × 2 |
| | 105–111 | 140–148 | The wall: all 34 around the PCI card, pulling back; a wave; it releases from the centre outward |
| 06 Reach | 111–118.5 | 148–158 | Night Earth, 23 locations and 9 countries |
| Finale | 118.5–125 | 158–166.7 | The PCI mark, end card, loop |

The client chapter's 2D layer is pci-exhibition/clients.js; logos come from pci-clients/assets/logos (upscaled,
unaltered). Each screen shows one sector, never mixed; the card band carries the client's place. Render:
`CHUNK_WORKERS=3 tools/chunks.sh pci-exhibition 2 60`.

---

## Earlier: shot list v8

**v8: 95 s, the making all real footage, a natural 3D look** (after the client asked to drop the 3D works hall and
the 3D making shots, to cut the making from their own footage so each step reads clearly, to keep v6's opening and
ending, and to make the 3D less glossy: natural colours, less glow). The 3D works and product shots now run through
a natural-look pass (src/exhibition.ts `naturalise`): little clearcoat, rougher paint and plastic, paint, lights,
haze and backdrops pulled toward neutral, bloom at 40 % with a higher threshold, the anamorphic streak at 16 %.
The Earth shots keep their v6 look.

95 s · 80 bpm · 126.7 beats · 16:9, 4K master (3840 × 2160, 60 fps) and a 1080p copy · loops.

| Chapter | Time (s) | Beats | Shot |
|---|---|---|---|
| 01 Arrival | 0–12 | 0–16 | Earth from space, descent through the clouds onto Dankuni (0–7.5 s); cut on b10, with a warm flash, a thud and the arrival bell, into the drum hall, rebuilt in 3D after the client's footage (7.5–9.75 s, src/drumhall.ts): a steel portal shed with blue lattice columns, cream cladding over a blue dado, roof lights, and dense rows of finished drums with black flanges and white wraps printed with the PCI mark; then real footage of a winding line at work. "DANKUNI · WEST BENGAL" / "SINCE 2013" |
| 02 The making | 12–18 | 16–24 | Footage: drawn aluminium wire filling its spool; the drawing and spooling lines; drawn wire over a multi-groove capstan. "01 · ALUMINIUM: ROD TO WIRE" |
| | 18–23.25 | 24–31 | Footage: rigid strander laying wires on (slowed); wires through the cage plate. "02 STRANDING" |
| | 23.25–29.25 | 31–39 | Footage: the freshly insulated core leaving the crosshead; a sheathed core leaving the extruder; the cooling trough; the haul-off capstan. "03 INSULATION & SHEATH" |
| | 29.25–36 | 39–48 | Footage: a core winding onto its drum; take-up drums. "04 ON THE DRUM" |
| | 36–42 | 48–56 | Footage: stranded aluminium winding on; the conductor drum; finished drums waiting to ship. "UP TO 5000 MT A MONTH" |
| 03 The range | 42–63 | 56–84 | Four hero products, then all 21 (as v6, natural look) |
| 04 Proof | 63–81 | 84–108 | 800 kV grid, PCI in numbers, trusted by (as v6) |
| 05 Reach | 81–88.5 | 108–118 | Night Earth, 23 locations and 9 countries |
| Finale | 88.5–95 | 118–126.7 | The PCI mark, end card, loop |

Footage sources (supplied by the client; tools/footage.sh): previous-year film at 29.7 s (extrusion), 62.4 s
(wire spool), 70.7 s (yellow core winding), 114.6 s (drawing and spooling lines), 83.4 s (capstan), 103.3 s (cage), 117 s (warehouse), 121 s (drum hall, now rebuilt in 3D), 199.6 s (haul-off,
nameplate blanked), 205.1 s (strander), 208.6 s (red drum), 229.1 s (conductor drum), 231.3 s (winding line,
cropped clear of a figure in the background), 233 s (aluminium winding, cropped clear of a caption); reference
clip 3 (trough, take-up). Clips from the film are upscaled ×4 from native 1080p crops (tools/sr/srnative.py,
Real-ESRGAN general-x4v3 blended with its denoise weights); clip 3 is a 720-px phone video and stays the softest. Every frame was checked for people, captions and logos;
clip 2 is left out (maker's logo). The capacity figure is the client's own, from the previous-year film.

---

## Earlier: shot list v7

**v7: 119 s, a real end-to-end aluminium cable making** (after the client asked for the making to be real
footage cut from their previous-year film and the two clips they sent: machines only, no people, no logos, clear and
well framed). The making chapter grows from 30 s to 54 s and intercuts real footage with the best 3D close-ups;
everything after it is unchanged, 24 s later. Each footage shot gets a slow eased push in or pull out.

119 s · 80 bpm · 158.7 beats · 16:9, 4K master (3840 × 2160, 60 fps) and a 1080p copy · loops.

| Chapter | Time (s) | Beats | Shot |
|---|---|---|---|
| 01 Arrival | 0–12 | 0–16 | Earth from space, descent through the clouds onto Dankuni (0–7.5 s); cut on b10, with a warm flash, a thud and the arrival bell, into the works hall (7.5–12 s, src/hall.ts): sun shafts through the roof lights, yellow walkway lines, a cable running out of the line on its rollers, take-up drums turning, wooden drums in rows, the overhead crane, the bay door open at the far end; a slow crane down the aisle. No people. "DANKUNI · WEST BENGAL" / "SINCE 2013" over the hall |
| 02 The making | 12–18 | 16–24 | Footage: hot rod through the rolling stands; wet drawing over the capstans; drawn aluminium wire over a multi-groove capstan. "01 · ALUMINIUM: ROD TO WIRE" |
| | 18–21 | 24–28 | 3D: the drawing die close-up |
| | 21–25.5 | 28–34 | Footage: rigid strander laying wires on; wires through the cage plate. "02 STRANDING" |
| | 25.5–31.5 | 34–42 | 3D: the heavy strander, conductor at the lens |
| | 31.5–36 | 42–48 | Footage: extruder crosshead; a sheathed core leaving the extruder; the cooling trough. "03 XLPE INSULATION" |
| | 36–40.5 | 48–54 | 3D: four coloured cores down the trough |
| | 40.5–42 | 54–56 | Footage: the haul-off capstan |
| | 42–48 | 56–64 | 3D: armour & sheath. "04 ARMOUR & SHEATH" |
| | 48–54 | 64–72 | 3D: PCI test bay, the sample parts on b70. "05 TESTED TO BREAKING" |
| | 54–63 | 72–84 | Footage: take-up drums (three lines), stranded aluminium conductor on its drum, finished drums, the drum hall. "06 READY TO SHIP", "UP TO 5000 MT A MONTH" |
| | 63–66 | 84–88 | 3D: the stencilled PCI drum |
| 03 The range | 66–87 | 88–116 | Four hero products, then all 21 (as v6) |
| 04 Proof | 87–105 | 116–140 | 800 kV grid, PCI in numbers, trusted by (as v6) |
| 05 Reach | 105–112.5 | 140–150 | Night Earth, 23 locations and 9 countries |
| Finale | 112.5–119 | 150–158.7 | The PCI mark, end card, loop |

Footage sources (supplied by the client; tools/footage.sh): previous-year film at 29.7 s (extrusion), 83.4 s
(capstan), 103.3 s (cage), 117 s (warehouse), 121 s (drum hall), 199.6 s (haul-off), 205.1 s (strander), 208.6 s
(red drum), 224.8 s (portal take-up), 229.1 s (conductor drum); reference clip 3 (rolling, drawing, crosshead,
trough, take-up). Every frame was checked for people, captions and logos; clip 2 is left out (maker's logo).
The capacity figure is the client's own, from the previous-year film.

---

## Earlier: shot list v6

**v6: 95 s in five chapters** (after the client asked for a longer, well-structured film, all polished 3D,
no reference footage and no PCI photos). A thin numbered chapter bar runs along the top margin throughout;
captions stay lower left.

95 s · 80 bpm · 126.7 beats (1 beat = 0.75 s) · 16:9, 4K master (3840 × 2160, 60 fps) and a 1080p copy · loops.

| Chapter | Time (s) | Beats | Shot |
|---|---|---|---|
| 01 Arrival | 0–12 | 0–16 | Earth from space, descent through the clouds onto Dankuni, the beacon. "BUILT IN BENGAL." / "SINCE 2013" |
| 02 The making | 12–16.5 | 16–22 | 01 Wire drawing: the glowing die, coolant spray, the capstan, on the works floor (lamp rows, haze, machines down the hall) |
| | 16.5–22.5 | 22–30 | 02 Stranding: the heavy rigid strander spinning up, the conductor coming at the lens |
| | 22.5–27 | 30–36 | 03 XLPE insulation: crosshead, four coloured cores down the cooling trough |
| | 27–33 | 36–44 | 04 Armour & sheath: the cable assembles in reverse of its cutaway, armouring cage behind; the PCI legend lands |
| | 33–39 | 44–52 | 05 Tested to breaking: PCI test bay, an ACSR sample in a universal testing machine between chrome columns; the load climbs on the console and in a readout (kN), the strands part on b50 in slow motion with sparks. "25 IN-HOUSE TESTS" |
| | 39–42 | 52–56 | 06 Ready to ship: black cable winding onto a wooden drum stencilled PCI CABLES INDUSTRIES · DANKUNI, finished drums down the bay |
| 03 The range | 42–54 | 56–72 | Four hero products in the gallery, 3 s each: control cable, aerial bunched cable, ACSR, GI earth wire |
| | 54–63 | 72–84 | All 21 catalogue products on the two-tier display, named, a wave of layers opening. "21 PRODUCTS" |
| 04 Proof | 63–69 | 84–92 | The grid at blue hour, current running the line. "BUILT FOR LINES UP TO 800 kV" |
| | 69–75 | 92–100 | PCI in numbers over the empty gallery, one counter per beat: 2013 founded · 21 products · 25 in-house tests · 3 ISO systems · 8 BIS licences |
| | 75–81 | 100–108 | Trusted by: a split-flap board of client names (names only) under Utilities, Rail & PSU, Renewables, International, turning over twice |
| 05 Reach | 81–88.5 | 108–118 | Night Earth, arcs from the works to 23 locations in India and 9 countries |
| Finale | 88.5–95 | 118–126.7 | The PCI mark draws itself over the Earth at sunrise, end card, dissolve back to frame 0 |

Sources: everything is rendered from code (three.js) except the Earth imagery (NASA, Sentinel-2 by EOX).
Licensed testing footage was looked for (Pexels, Pixabay, Mixkit, Coverr, Wikimedia, archive.org): none showed
cable testing under a commercial licence, and other channels' YouTube videos can't be used, so the test is 3D.
Facts from the site's content/ files: founded 6 Sep 2013, 21 catalogue products, 25 tests, ISO 9001/14001/45001,
8 BIS licences, 34 named clients.

---

## Earlier: shot list v5

**Changes in v5 (after the first delivery):**
- **Making 01 and 03 are real machine footage**, cut from reference clip 3 (no logo on it): hot rod through the
  rolling mill and wire over the drawing capstans (12–16.5 s), the extruder crosshead, the cooling trough and the
  take-up drum (21–25.5 s). Tight crops show the machine, not the hall; upscaled to 4K, graded to the film, cut on
  the beat with a short warm flash on the way in. Reference clip 2 is not used: its maker's logo is on every frame.
- **Making 02 and 04 stay 3D but heavier**: a big rigid strander (four bolted ring frames, 18 bobbins) and the
  armouring line, both on a works floor with weathered blue enamel, worn steel, tread plate, haze and high-bay lamps.
- **The range**: the four hero products are kept (now 2.25 s each), then a new 6 s shot shows **all 21 catalogue
  products** on a two-tier display grouped by family (13 conductors; 6 cables and 2 earth wires), each named,
  with a wave of layers opening along the rows. New gallery backdrop: charcoal, soft light panels, a polished black
  reflective floor and copper accents (the orange-brown backdrop is gone).
- **4K master** (3840 × 2160, 60 fps).

60 s · 80 bpm · 80 beats (1 beat = 0.75 s, 1 bar = 3 s) · format: 16:9 YouTube, 4K master for the booth screen
Music: bespoke synthesized cinematic score in D minor: slow drone and piano, a low pulse from the product range on, resolving on the logo · VO: none
Pace: premium and unhurried. Shots of 4.5–12 s with slow, weighted camera moves; at most one short caption on screen at a time.
Loop: the last frame matches the first (Earth in space), so the booth screen can loop it all day.

**Changes from v3:** the PCI 3D logo now appears at two moments only, so it stays special: as the
beacon at Dankuni (Act 1) and rising over the Earth for the finale (Act 4). The factory and the showroom
show the product alone. The making act is back to four clean process steps.

**The 3D logo:** PCI's own cable-built mark from the site (`lib/pci-mark.ts`, `lib/pci-logo-geometry.ts`,
used on the About page, the header and the homepage hero film). Every stroke is a real round cable whose
straight-on view matches the flat logo exactly: the orange P ends in a cut cable showing its insulation and
strands, the blue C, the blue I, and CABLES in satin steel. No company-suffix line, as on the site.

**Facts updated during the build:** the site computes its counts from live data, which now give 21 products,
23 Indian locations and 9 international destinations (the older notes said 14, 17 and 7).

Facts used (all from PCI's own site content in this repo): founded 2013 in Dankuni, West Bengal ·
21 products · 25 in-house tests · 3 ISO certifications · 8 BIS licences · conductors for lines up to
800 kV · clients in 23 Indian locations · 9 international destinations. Tagline from the site: "Built in Bengal.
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

## Act 2: Making (12–30 s): four hero steps, one material followed down the line

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 2 | 16–22 | 12.0–16.5 | **Wire drawing** | Aluminium rod through the die under warm light, fine coolant mist, drawn wire running onto a capstan. Caption: **WIRE DRAWING** | Slow macro track alongside the rod, rack focus from die to wire | Wires run on toward the stranding cage | metal hum @16, soft hiss @18 |
| 3 | 22–28 | 16.5–21.0 | **Stranding** (ref 2 hero) | Dozens of silver wires fan in from bobbins and converge into the closing die; the lay-up cage turns behind. Caption: **STRANDING** | Low camera down the convergence, very slow pull back and a quarter orbit | The stranded conductor slides into the crosshead | rising hum @22, click @27 |
| 4 | 28–34 | 21.0–25.5 | **Insulation** (ref 3) | Conductor leaves the crosshead in XLPE, then four coloured cores (red, yellow, blue, black) glide through the cooling trough with soft steam. Caption: **XLPE INSULATION** | One continuous side dolly from the crosshead along the trough | The four cores rise and twist together | low thud @28, water and steam @30 |
| 5 | 34–40 | 25.5–30.0 | **Laying up, armour, sheath** | The cores twist into one assembly, galvanised armour wires wrap it at a raking angle (ref 2), and the black outer sheath closes with "PCI CABLES" printed on it. Caption: **ARMOUR & SHEATH** | Camera spirals slowly with the lay, then settles on the print | The finished cable glides onto a dark showroom plinth | metallic ticks @34–36, hiss @38, whoosh @39.5 |

## Act 3: The range (30–45 s)

A dark, premium showroom: a single plinth, a warm key light, soft reflections, haze. Each product arrives,
turns slowly and opens its layers (using the site's layer-separation models), then hands over to the next.
One caption per product.

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 6 | 40–44 | 30.0–33.0 | **Power cables** | Armoured XLPE power cable opens: sheath, armour, bedding, coloured cores, conductor. **POWER & CONTROL CABLES** | Slow 30° orbit, layers part along the length | Layers close; the cable slides off the plinth as the next product glides in | soft whoosh @40, layer ticks @41–43 |
| 7 | 44–48 | 33.0–36.0 | **Aerial bunched cable** | Aerial bunched cable twists into view, its cores parting. **AERIAL BUNCHED CABLES** · up to 1.1 kV | Low angle, slow rise | Same hand-over move | whoosh @44 |
| 8 | 48–52 | 36.0–39.0 | **Overhead conductors** | ACSR: aluminium layers lift away to show the steel core; AAAC and HTLS profiles glide in beside it. **OVERHEAD CONDUCTORS** · AAC · AAAC · ACSR · AACSR · HTLS | End-on to side-on reveal | Same hand-over move | layer ticks @48–50 |
| 9 | 52–60 | 39.0–45.0 | **Earth wire, then the full family** | Galvanised earth wire, then the camera pulls back as all products stand together on the plinth. **21 PRODUCTS · ONE WORKS** | Slow wide pull back, held for 3 s | The conductor in front stretches out of frame into a power line | soft impact @56, swell @58 |

## Act 4: Proof, reach, finale (45–60 s): the mark over the Earth

| # | beats | time | shot | on screen | motion | out (transition) | sound (hits) |
|---|-------|------|------|-----------|--------|------------------|--------------|
| 10 | 60–66 | 45.0–49.5 | **To the grid** | Lattice towers at blue hour, PCI conductors spanning to the horizon, a warm current pulse travelling the line. **FOR LINES UP TO 800 kV**, small line beneath: 25 in-house tests · 3 ISO · 8 BIS licences | Slow crane up the tower, pitching up to the sky | The sky becomes orbit and the photoreal Earth again (bookend) | riser @60, lift @64 |
| 11 | 66–72 | 49.5–54.0 | **Reach** | Photoreal Earth at night; thin orange arcs rise from the Dankuni beacon to client states, then export countries. **23 LOCATIONS IN INDIA · 9 COUNTRIES** | Slow orbit, arcs drawn on the half-beats | The arcs gather back into the beacon | soft pluck per arc, swell @70 |
| 12 | 72–76 | 54.0–57.0 | **Finale: the mark over the Earth** | The beacon's cable rises off the planet and redraws the full 3D mark above the curve of the Earth as the sun crests the horizon behind it (P, C, I, CABLES in one sweep) | Mark turns to face camera, sunrise glint across it @75 | — | boom @72, plucks @73–74, bell @75 |
| 13 | 76–80 | 57.0–60.0 | End card (hold) | Mark over Earth + **PCI Cables Industries** · "Built in Bengal. Strung across India and beyond." · pcicablesindustries.com · small imagery credit | Held; in the last beat the mark folds back into the beacon and the view eases out to the opening Earth frame | Last frame = first frame (loop) | resolve chord @76, tail into drone @79 |

Longest stretch without a new event: shot 1 has four events in 12 s (one every 3 s); every other shot changes
within 4.5 s. Captions hold for at least 3 s so they read from the aisle.

## Exhibition logic
- **Muted-first:** the whole story reads in type; the score is a bonus where the booth has sound.
- **Brand at both ends of the loop:** the mark opens and closes every pass, so the booth shows the PCI logo
  about every minute; "PCI CABLES" is also printed on the sheath in Act 2.
- **Distance-readable:** caption words ≥ 4% of frame height, one caption at a time, 6% safe margin for LED walls.
- **Seamless loop:** frame 0 and the final frame match.
- **Deliverables:** `PCI_exhibition_4K.mp4` (3840 × 2160, booth screen), `PCI_exhibition_1080p.mp4` (YouTube) and a poster frame.
