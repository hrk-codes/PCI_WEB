# PCI Cables — Trusted By (client film), shot list v2

50 s, 16:9, 4K 60 fps master, 72 bpm (1 beat = 0.833 s), 60 beats. Plays after the exhibition film at the booth as a
separate file: its first frame is the exhibition film's last frame (the Earth over India), and its last frame is the
exhibition film's first frame, so exhibition → clients → exhibition runs as one loop with no black.

Background: a 3-D cable studio (`studio/src/clients.ts`, bundled to `lib/studio.js` with
`EXHIBITION_ENTRY=clients.ts EXHIBITION_OUT=pci-clients/lib/studio.js node build.mjs`): six of PCI's conductors
(the site's models: AACSR, ACSR, TACSR, AAAC, ACSS, ACAR) lying in lanes on a black mirror floor, each turning slowly
on its axis, PCI-orange light lines between the lanes with a current running toward the camera; one slow glide forward
that leans in on each screen change. Sharp, no depth of field. `?bg=1` previews it without the 2-D layer.

| beats | time | shot |
|---|---|---|
| 0–2 | 0–1.7 s | The exhibition film's last frame; the camera dives into India and the Earth dissolves into the studio. |
| 1.4–7.8 | 1.2–6.5 s | PCI CABLES INDUSTRIES · TRUSTED BY rises out of an orange rule · tagline · 34 CLIENTS / 4 SECTORS / 8 COUNTRIES. |
| 8–17 | 6.7–14.2 s | Screen 1: 8 cards (4 × 2), power utilities 1–8. |
| 17–26 | 14.2–21.7 s | Screen 2: 8 cards, utilities 9–12 and rail 1–4. |
| 26–35 | 21.7–29.2 s | Screen 3: 9 cards (5 + 4), rail 5–9 and international 1–4. |
| 35–44 | 29.2–36.7 s | Screen 4: 9 cards, international 5–7 and renewables 1–6. |
| 44–49 | 36.7–41 s | The wall: all 34 around the PCI card, pulling back; a wave runs across. |
| 49–51 | 41–42.5 s | Push into the PCI card; it opens into the navy end card. |
| 50.6–57.4 | 42.2–47.8 s | End card: PCI mark · THANK YOU FOR YOUR TRUST · Dankuni, West Bengal · pcicablesindustries.com. |
| 57.4–60 | 47.8–50 s | Pull back out of India to the exhibition film's first frame. |

Each card: white face, the client's logo as the client draws it (upscaled, unaltered), a navy foot band with its
sector; name and place beneath. Cards land in a diagonal cascade on the screen's downbeat, standing up from lying
back with a spring and a soft orange glow on the floor, breathe while they hold, and lift away a beat before the next
screen. The header shows the sectors on screen, the screen number, four progress bars and a running client count.

Sound: `audio/score.py` (D minor, the exhibition film's voice; opens and ends on its D drone), `sfx.mjs` from HITS,
mixed to −14 LUFS / −1 dBTP. Render: `CHUNK_WORKERS=3 tools/chunks.sh pci-clients 2 60` (about 1.5 h on CPU).
