# PCI Cables design and delivery

The PCI homepage recording sets the layout and palette: navy framing, warm orange actions, cable imagery, an editorial company story, product cards, proof of capability, news and the inquiry section. Published PCI material supplies the photos, documents and company facts. Updated PCI materials can replace these through the next content review.

| Reference | What carries into PCI |
| --- | --- |
| PCI prototype recording | Two manually controlled cable slides, factory story, featured products, presence, facts, client groups, milestones, testing and the inquiry section. |
| Moving icon recording | Small line drawings of a cable drum, transmission tower, circuit, shield and document. The motion runs once when the section enters view and settles in under five seconds. Decorations stay behind the content and are hidden from assistive technology. |
| Dynamic Cables screen recording | Photo banners on key inner pages, clearly separated product families, and a floating shortcut for useful company information. |

The Quick info panel keeps the product catalogue, product range, quote request and phone number in reach. It opens on demand, traps focus while open, closes with Escape, and returns focus to the trigger. The motion switch is saved on the device. The site also honors the operating system’s reduced motion setting.

Review the homepage, catalogue, product pages and forms at desktop and phone widths. Verify that the motion never hides text or controls, links keep their original meaning, and the site works with just a keyboard. Run the production checks against a separate database, then review the public copy and email delivery in protected staging before changing the domain.

## Spacing: one formula

The reference is a 1920 × 1080 desktop, where one unit is 1px. Write gaps, margins and padding as `calc(24 * var(--s))`. `--s` is a fixed share of the screen width, so layout gaps keep the same proportion from a 1366px laptop to a 4K display; `--u` follows the text size and is for small space (under 24) beside text. `--gutter` is the side margin (6.25% of the width on desktops). At 820px and below one unit is 1px again, because phones have their own tuned layout. All three are defined at the top of `app/(site)/site.css`.

## Homepage hero: "Dawn to current"

The first screen keeps the editorial PCI introduction, product and quote links, facts, and pause/play control. The current v6 film is a 32.5-second loop at native 60 fps. It retains the original 3D work inspired by the user's A–D reference clips in `D:/Hrithik_pci/htdocs/front web view/`; those source videos are not embedded. The blue cable cutaway and the separate glass-insulator close-up have been removed.

1. **Dawn (0–4 s).** Transmission lines across misty fields.
2. **Tower scan (4–7.5 s).** A cyan survey effect travels up the steel lattice.
3. **Stranding (7.5–11.5 s).** An illustrative turning cage feeds aluminium wires into a closing die.
4. **Conductor (11.5–15 s).** The layers of an ACSR conductor open to its steel core.
5. **Core (15–18 s).** Light travels across the exposed strand ends.
6. **Bundle support (18–21.5 s).** Four bare aluminium subconductors sit in visibly lined clamps. A ribbed polymer suspension support connects the assembly to its upper support, with grading rings, metal end fittings and detailed fasteners. The cyan field effects and gentle camera move remain. This shot is still 3.5 seconds long.
7. **Three-phase (21.5–25 s).** Current travels along the line at blue hour.
8. **Storm (25–28.5 s).** An illustrative earth-wire surge and rain sequence.
9. **PCI mark (28.5–32.5 s).** The cable-drawn PCI CABLES mark, then the loop.

Hardware styling references: [PLP CUSHION-GRIP spacer dampers](https://plp.com/energy/transmission/spacers-spacer-dampers/cushion-grip-spacer-damper) for lined clamps, and [Hubbell Quadri*Sil suspension insulators](https://www.hubbell.com/hubbellpowersystems/en/products/quadri-sil-suspension-insulator/p/1442284) for polymer support geometry. The assembly, light effects and relative dimensions are illustrative; no voltage rating or specific PCI hardware product is represented. The four subconductors are one bundle, with consistent field circulation.

Delivery files are `pci-hero-film-landscape-v6.mp4/.webm/.webp` (1920 × 1080) and `pci-hero-film-portrait-v6.mp4/.webm/.webp` (720 × 1280). The phone logo is held above the copy and its pause control sits below the facts, clear of the logo and Quick info. MP4 is preferred, with WebM fallback. Playback pauses off screen and in hidden tabs; reduced motion and saved Quick info motion settings show the poster. New release filenames prevent stale video/poster combinations.

The release reuses completed native-60-fps v5 frames, removes exactly the glass close-up, and inserts a freshly rendered 210-frame bundle-support shot. The v6 assembly script was archived locally under `later/scripts/`. Its v5 and v6 inputs can be recovered from Git history.

**How it starts.** The poster (`*-v8-start.webp`) is the film's exact first frame. Once the page has settled, the film runs behind it until its frames arrive evenly, returns to the first frame, takes the poster's place and gathers speed over a second and a half. Extract new posters from frame 0 of any new film. Nothing heavy may be built while the film is on screen; the About section's 3D waits until the visitor scrolls to it.

**How it fits.** Upright phones up to 600px wide get the portrait film at its own shape. Narrow or squarish windows show the landscape film whole across the top with the words underneath. Wider windows fill the section with it. A window resized across these limits picks the right film and carries on from the same moment.

With the local site running:

- Render the changed shot: `node scripts/render-hero-film.mjs --web --phone-hd --start=17.6166666667 --duration=3.5 --label=field`.
- A future full native render can use `node scripts/render-hero-film.mjs --web --phone-hd`; the scene timeline also excludes the removed close-up. Full master mode is available without `--web`.
- Review stills with `scripts/hero-film-stills.mjs` and verify playback, looping, codecs, motion preferences, no-JavaScript posters and accessibility with `scripts/test-hero.mjs`.

## About PCI: inside every connection

The homepage About section tells one story in three beats on a single pinned stage. The shared timeline lives in `lib/about-timeline.ts` and drives both the CSS variables and the Three.js scene.

1. **Anatomy (progress 0–0.38).** A real-time four-core armoured cable lies across the centre of the stage and separates along its length: outer sheath, galvanised steel armour (fanning outwards), inner bedding, colour-coded XLPE cores and stranded aluminium. Five labels sit in fixed slots either side of the artwork, and live leader lines connect each one to its layer as it moves. Outlined background type ("CABLES · CONDUCTORS · EARTH WIRE") drifts with scroll.
2. **Range (0.34–0.70).** The layers close, the artwork settles into the left column and the companion models (single core, aerial bunched cable, bare conductor, earth wire) fly in. A soft orange energy pulse runs along the conductors. The headline fills word by word from outline to solid ink.
3. **Reach (0.68–1).** The story copy appears and the figures count up: 14 products, 17 Indian states, 7 export countries, making cable since 2013. Chapter ticks and a progress bar track the beats along the baseline.

These models and the captured fallback frames are illustrative and are not technical specifications for a PCI product. The original company catalogue documents remain the source for product details. See [ARTWORK.md](ARTWORK.md) for the rendering approach and how to regenerate the fallbacks.

On viewports wider than 820px and taller than 700px, the stage stays beneath the measured header through 240 viewport heights of natural scrolling. Every stage follows scroll position and reverses when scrolling upward. The energy pulse animates only while it is on screen, at about 30 frames per second, and rests after six seconds without scrolling. On smaller screens the finished composition sits in normal flow: the cable, a numbered layer legend, the copy, and the figures. Reduced motion, the saved Quick info motion preference, Skip animation and keyboard focus on any link in the section show the finished composition without the extended scroll area. The full story, including the layer list and figures, is server rendered and remains readable without JavaScript; decorative layers are hidden from assistive technology.

Run `node scripts/test-about.mjs` against the local preview (or set `PCI_BROWSER_URL`) to verify the three beats, label placement at 1440 × 950 and 1055 × 772, the pulse lifecycle, the forward and reverse sequence, restored scroll position, keyboard access, motion preferences, the phone layout, resizing, context loss, the static fallback and automated accessibility checks. Review the generated `test-results/about-*.png` screenshots for the individual stages.

## About us page: the PCI mark in 3D

`/about-us/` is a designed page (`components/about-page.tsx`) rather than the imported WordPress text. The CMS title, summary and body still apply: an edited title replaces the default headline ("Built in Bengal. Strung across India and beyond."), the summary is the intro, and an edited body appears above the closing call to action.

- **Header stage.** Navy, with the works photo faded behind an engineering grid and three power lines carrying a slow current. On the right, a lit showroom plate shows the PCI mark in 3D (`components/pci-logo-3d.tsx`, `lib/pci-logo-scene.ts`). A facts strip counts up underneath: founded 2013, 14 products, 17 client states, 7 export countries, conductors for lines up to 800 kV.
- **The 3D mark.** `public/media/brand/pci-logo.svg` is a clean vector redraw of the original 165 × 107 logo, and `pci-logo-mark.svg` is the same mark without the "Industries Pvt. Ltd." line. Every stroke is a round cable tube built from the shared centrelines in `lib/pci-logo-geometry.ts`, so face-on it matches the flat logo. The orange cable draws the P, its cut end opens (sheath, cream insulation, seven copper strands that splay), the blue C sweeps round, the I rises and CABLES is strung letter by letter, while the mark turns to face the visitor. The animation does not include the "Industries Pvt. Ltd." line. The intro starts on the first frame the stage is on screen. The finished mark then rests for nine seconds (with one light glint), quickly un-draws and plays again for as long as the visitor stays; clicking the mark (or pressing it with the keyboard) replays it at any time. There is no pointer tilt, caption or Replay button. It renders only while moving and on screen, so returning to the page after a while starts a fresh play. Reduced motion and the Quick info pause show the finished mark. Without WebGL or JavaScript, the vector logo stays.
- **The header logo.** Every page shows the same drawing sequence as one looping picture, `public/media/brand/pci-logo-drawing-v1.webp`, so no page runs 3D just for its logo. `node scripts/render-header-logo.mjs` makes it from the local `/header-logo/` stage. The vector mark shows until it has loaded, and stays when motion is off or the visitor saves data.
- **Each device gets what it can carry** (`lib/device.ts`). Strong devices get every live scene at full sharpness. Modest ones (4 GB memory or 4 processor threads, or saving data) get the same scenes with fewer pixels. Without a usable graphics chip the prepared artwork stays in place of the homepage cable, the globe and the About mark. A scene that still cannot keep up steps down, judged only on continuous motion. The hero film shows its poster on 2G and 3G, with data saving, or when a computer drops over a third of its frames.
- **Sections.** Who we are (works photos, Dankuni pin), What we make (three family cards with product links), Quality built in (three ISO certifications, eight BIS licences, the test lab), Beyond cables (EPC and the ₹45 crore APDCL substation, sister concern ADEEP Industries, the "one umbrella" aim), the journey as a conductor span with a node per milestone, and a call to action. Blocks rise into place once as they are reached (`components/about-motion.tsx`); their images start loading a screen ahead.

Run `node scripts/test-about-page.mjs` (add `--frames` to save intro frames) to check content, links, the drawn 3D mark, play on arrival, click replay, automatic replay, entrances, accessibility, reduced motion and the 820 px and 390 px layouts.

## Turnover: the annual turnover panel

`/turnover/` shows the published financial-year turnover (2015–16 to 2025–26, in ₹ lakh) as a navy panel (`components/turnover.tsx`). A readout gives the selected year in ₹ crore, its value in lakh, and its change on the year before (green for a rise, red for a fall). It starts on the latest year; pointing at, focusing or tapping a bar selects that year, and moving the pointer away returns to the latest. The plot has a ₹ crore scale and a dotted trend line through the bar tops. Three figures sit below it, all computed from the data (35× growth since 2015–16, 43% compound annual growth, and the highest year, FY 2024–25 at ₹277.1 crore), and the full table stays under "View turnover data".

When the bars come into view, they rise year by year, the readout counts up, and the trend line draws across with a spark on its leading edge (about 2.4 s). The entrance plays again after the chart has been scrolled back below the screen. Reduced motion, the Quick info pause and a page without JavaScript show the finished chart. Run `node scripts/test-turnover.mjs` to check the entrance, readout, table, accessibility and the phone layout.

## Featured products: the conductor span

Right after the About story, "Featured products." shows AAC, AAAC, ACSR, AACSR, Aerial Bunched Cable, ECO Panther and a copper control cable hanging from a drawn transmission span between two lattice towers (`components/conductor-line.tsx`). Each product clips onto the wire where it sags and links to its product page. Seven smaller illustrations fit the span, with matching grey connectors. The homepage features Aerial Bunched Cable in the fifth slot; ACAR remains in the catalogue and its own product page. The note distinguishes overhead networks from control-cable applications. The section replaces the earlier three photo cards, whose diagrams did not match the site's look.

The towers are proportioned lattice drawings (tapered, braced legs, two crossarms with disc insulator strings, an earth-wire peak and a small warning light) in the section's muted greys; they keep their shape at every width while the wires stretch between them. While the reader scrolls toward the section only the towers show. The span plays once each time it comes to rest fully in view: the line draws from the left tower to the right (1.5 s), each conductor drops onto the wire as the drawing reaches it, the left tower's light glows, a soft orange spark crosses the span lighting each clamp as it passes (1.75–4.35 s), and the right tower's light answers. It settles in under six seconds; scrolling the span fully out of view re-arms it, so it plays again on the next visit. Keyboard focus reveals it immediately. Reduced motion, the saved pause setting and a page without JavaScript show the finished span with no animation. On phones the conductors become a swipeable row of cards. Run `node scripts/test-featured.mjs` to check the links, the entrance, the sag layout, the phone row, motion preferences, no-JS and accessibility.
## Our Reach: a living Earth

The navy and teal palette is retained on a live Three.js globe with accurate Natural Earth land geometry. India starts facing the visitor. Hovering over India previews a curved close view; click or touch locks it open. Raised arcs link the Dankuni hub to 17 client-linked destination states and seven international client locations. Compact map labels and keyboard-focusable points identify the organisations; the former large information panel and dropdown are removed. Nepal and Uganda retain their dated export milestones in the source records. Motion controls, static geographic artwork, state lists, pointer and keyboard interaction are documented and tested. See [geography and evidence notes](GEOGRAPHY.md).

## Homepage clients: a live showcase

The homepage shows eight client logos in a four-column, two-row display. Each column draws from one of the four published client groups, so the first view is balanced. Individual tiles crossfade in sequence through all 34 logos in the local collection. Names remain visible beneath the logos. The display runs only while in view and pauses on hover, keyboard focus, the local Pause control, the site motion setting, or reduced-motion preference. Without JavaScript, the initial eight remain visible. The category tabs and full directory remain at `/clients/`. Run `node scripts/test-client-showcase.mjs` with the local site running to verify the sequence, responsive layout, and motion controls.
