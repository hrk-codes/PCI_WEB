# Where our conductors work: shot list (v2)

90 bpm, 1 beat = 0.667 s, 60 beats = 40.0 s, 16:9. Real stock footage with tracked motion graphics. All products and figures are from `content/catalogue.json` and `content/page-copy.json`.

The current is light on the real cables. `tools/wires.py` finds the cables in every frame (thin dark lines against the sky, excluding lattice towers, poles and facades), and `current()` in film.js lights only those pixels, with a moving field. The light can't leave the wire.

v2 changes from review: the light follows the real wires; 800 kV now sits over the conductors, not a tower; a real catenary replaces the forest drone; the underground is now an X-ray of the cable network under a city intersection plus a stepped XLPE cable; the city is now an Indian street with its real cables lit, an ABC cross-section and the substation-to-home chain.

| Beats | Shot (footage) | Graphics |
|---|---|---|
| 0-6 | Towers marching into a teal dusk (Mixkit) | Title; current runs down the real wires toward the towers |
| 6-13 | EHV tower (Pexels) | 01 Transmission. Current on the real conductors and jumpers; callouts on the phase conductor and earth wire; ACSR cross-section |
| 13-17 | Three conductors against a blue sky | "Conductors for lines up to 800 kV", current on the conductors |
| 17-21 | Double-circuit tower over forest | 02 HTLS; sag diagram |
| 21-27 | Switchyard aerial, breaker bay | 03 Substations: bare stranded copper |
| 27-31 | Wind and solar, solar park | 04 Renewables: ECO Panther, first order in Madhya Pradesh |
| 31-34.5 | Train under catenary | 05 Railways; current on the catenary; callouts |
| 34.5-38 | Catenary and track, train far | Current on the catenary; buried earth conductor drawn beside the track, bonded to each mast |
| 38-46 | City intersection from above (camera drift fitted from 4 rooftop anchors) | 06 Underground: X-ray scan; trenches with three cables under the pavements, service connections, a road-crossing duct, a feeder pillar, a buried earth conductor; then an LT XLPE armoured cable stripped back layer by layer |
| 46-52 | Indian street with overhead cables | 07 Distribution: the street's real cables lit; ABC cross-section tethered to the real cable; distribution pole; the chain substation, 33 kV covered conductor, transformer, LT ABC, service cable, home |
| 52-60 | Line at sunset | End card |
