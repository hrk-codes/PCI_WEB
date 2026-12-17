// PCI Cables Industries: exhibition film, 60 s, 16:9.
// The 3-D picture comes from lib/exhibition.js (built from studio/src by build.mjs); this file lays the
// type over it: captions, fact numerals, the end card, and the loop back to the opening frame.
import * as M from './lib/motion.js';
import { createExhibitionFilm, loadEarthAssets } from './lib/exhibition.js';

const { W, H, E, clamp, prog } = M;
const S = {};
const k = H / 1080;                                 // type scales with the frame
const MX = Math.round(W * .06);                     // 6% safe margin: LED walls crop their edges
const ORANGE = '#fd8b01', LABEL = '#ffa94a', WHITE = '#f4f6f8', SOFT = 'rgba(232,238,244,.78)';
const BEAT = .75;                                   // 80 bpm (beats.json); fixed here because the grid loads after this module
const B = (b) => b * BEAT;                          // beats -> seconds

// One caption at a time, lower left, each held at least 3 s where the cut allows.
// num rolls up like an odometer; sub is a quieter line beneath.
const CAPTIONS = [
  { t0: B(1.5), t1: B(6.2), label: 'PCI CABLES INDUSTRIES', word: 'BUILT IN BENGAL.' },   // the site's own tagline, opened
  { t0: B(12), t1: B(14.7), label: 'DANKUNI · WEST BENGAL', word: 'SINCE 2013' },
  { t0: B(16.8), t1: B(21.6), label: 'THE MAKING  01', word: 'WIRE DRAWING' },
  { t0: B(22.8), t1: B(27.6), label: 'THE MAKING  02', word: 'STRANDING' },
  { t0: B(28.8), t1: B(33.6), label: 'THE MAKING  03', word: 'XLPE INSULATION' },
  { t0: B(34.8), t1: B(39.6), label: 'THE MAKING  04', word: 'ARMOUR & SHEATH' },
  { t0: B(40.4), t1: B(42.75), label: 'THE RANGE', word: 'CONTROL CABLES' },
  { t0: B(43.4), t1: B(45.75), label: 'THE RANGE  ·  UP TO 1.1 KV', word: 'AERIAL BUNCHED CABLES' },
  { t0: B(46.4), t1: B(48.75), label: 'AAC · AAAC · ACSR · AACSR · HTLS', word: 'OVERHEAD CONDUCTORS' },
  { t0: B(49.4), t1: B(51.75), label: 'GALVANISED STEEL', word: 'EARTH WIRE' },
  { t0: B(55.6), t1: B(59.8), label: 'THE FULL RANGE  ·  ONE WORKS', num: 21, word: 'PRODUCTS' },
  { t0: B(60.6), t1: B(65.8), label: 'BUILT FOR LINES UP TO', num: 800, word: 'kV', sub: '25 IN-HOUSE TESTS  ·  3 ISO  ·  8 BIS LICENCES' },
  { t0: B(66.6), t1: B(71.8), label: 'OUR REACH', num: 23, word: 'LOCATIONS IN INDIA', sub: 'AND 9 COUNTRIES ABROAD' },
];
const END = { name: B(75), tag: B(75.6), url: B(76.2), out: B(78.3) };
const LOOP = B(79);                                 // the last beat dissolves into frame 0

// Real machine footage for making 01 and 03: tight crops of reference clip 3 (machines only), upscaled to 4K,
// graded and conformed to 60 fps by tools/clips.sh into assets/clips/<name>/0001.jpg... Cuts sit on beats.
const FOOTAGE = [
  { name: 'rolling', t0: B(16), t1: B(18) },
  { name: 'drawing', t0: B(18), t1: B(22) },
  { name: 'extrusion', t0: B(28), t1: B(29.5) },
  { name: 'trough', t0: B(29.5), t1: B(32) },
  { name: 'drum', t0: B(32), t1: B(34) },
];
const footageAt = (t) => FOOTAGE.find((f) => t >= f.t0 && t < f.t1);
const FLASH_IN = [B(16), B(28)];                     // the cuts from 3D into footage get a short warm flash

// Every accent, voiced by sfx.mjs on its own frame.
const HITS = [
  [4, 'atmosphere', 'whoosh', { len: 3.2, from: 180, to: 900, gain: .18, verb: .5 }],
  [8, 'through the clouds', 'whoosh', { len: 2.6, from: 300, to: 2400, gain: .22, verb: .4 }],
  [12, 'the beacon', 'bell', { pitch: 'D6', gain: .22, verb: .6 }],
  [16, 'into the cut end', 'riser', { len: 2.2, gain: .22 }],
  [16, 'wire drawing', 'impact', { gain: .42 }],
  [18, 'drawing line', 'thud', { pitch: 80, to: 50, gain: .26 }],
  [22, 'stranding', 'whoosh', { len: 1.4, from: 120, to: 600, gain: .2 }],
  [27, 'die closes', 'click', { gain: .18 }],
  [28, 'extruder', 'impact', { gain: .34 }],
  [29.5, 'cooling trough', 'whoosh', { len: 1.6, from: 400, to: 3000, gain: .16 }],
  [32, 'onto the drum', 'thud', { pitch: 70, to: 45, gain: .28 }],
  [34, 'laying up', 'whoosh', { len: 1.2, from: 150, to: 700, gain: .18 }],
  [34.5, 'armour tick', 'tick', { gain: .14 }], [35, 'armour tick', 'tick', { gain: .14 }], [35.5, 'armour tick', 'tick', { gain: .14 }],
  [38.6, 'print lands', 'blip', { pitch: 'A5', gain: .12, verb: .5 }],
  [40, 'showroom', 'sub', { len: 1.6, gain: .4 }],
  [40, 'control cable glides in', 'whoosh', { len: 1.1, from: 200, to: 1100, gain: .17 }],
  [43, 'aerial bunched', 'whoosh', { len: 1.1, from: 200, to: 1100, gain: .17, pan: .2 }],
  [46, 'overhead conductors', 'whoosh', { len: 1.1, from: 200, to: 1100, gain: .17, pan: -.2 }],
  [49, 'earth wire', 'whoosh', { len: 1.1, from: 200, to: 1100, gain: .17 }],
  [52, 'the full range', 'thud', { pitch: 62, to: 40, gain: .36 }],
  [52, 'range travel', 'whoosh', { len: 3, from: 120, to: 700, gain: .14 }],
  [55.8, '21 rolls', 'type', { len: .7, gain: .1 }],
  [60, 'to the grid', 'swell', { len: 2.4, gain: .2 }],
  [60, 'blue hour', 'sub', { len: 2, gain: .36 }],
  [60.8, '800 rolls', 'type', { len: .7, gain: .1 }],
  [66, 'back to orbit', 'whoosh', { len: 2, from: 120, to: 800, gain: .2, verb: .5 }],
  [66.8, '23 rolls', 'type', { len: .7, gain: .1 }],
  ...[67.5, 68, 68.5, 69, 69.5, 70, 70.5].map((b, i) => [b, 'arc', 'blip', { pitch: ['D5', 'F5', 'A5', 'C6', 'D6', 'F6', 'A6'][i], gain: .07, verb: .6, pan: (i % 2 ? .3 : -.3) }]),
  [72, 'the mark', 'impact', { gain: .5 }],
  [75, 'sunrise glint', 'bell', { pitch: 'A6', gain: .18, verb: .7 }],
  [76, 'end card', 'crash', { len: 3, gain: .12 }],
  [79, 'loop', 'swell', { len: 1.6, gain: .1 }],
  // caption entrances: soft ticks, so the type has a touch of its own
  ...CAPTIONS.map((c) => [c.t0 / BEAT, `caption ${c.word}`, 'tick', { gain: .08 }]),
];

// ------------------------------------------------------------------ type

function shadowed(ctx, fn) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,6,14,.55)'; ctx.shadowBlur = 22 * k; ctx.shadowOffsetY = 2 * k;
  fn(); ctx.restore();
}

// An odometer: each digit column rolls up through one full turn (plus its own value) and lands on it.
function odometer(ctx, n, x, y, size, p, color) {
  const digits = String(n).split('').map(Number);
  const f = M.font(size, 700, 'Display');
  ctx.font = f;
  const dw = ctx.measureText('0').width;
  const lh = size * 1.05;                            // roll step: neighbours sit wholly outside the window
  ctx.save();
  ctx.beginPath(); ctx.rect(x - 4, y - size * .8, dw * digits.length + 8, size * .84); ctx.clip();
  digits.forEach((d, i) => {
    const q = E.outCubic(clamp(p * 1.15 - i * .08));
    const pos = q * (10 + d);                        // a whole turn, then the digit
    const base = Math.floor(pos), frac = pos - base;
    for (let j = 0; j < (frac > 1e-4 ? 2 : 1); j++) M.text(ctx, String((base + j) % 10), x + i * dw, y + (j - frac) * lh, f, color);
  });
  ctx.restore();
  return dw * digits.length;
}

function caption(ctx, c, t) {
  if (t < c.t0 - .01 || t > c.t1 + .01) return;
  const inn = E.outCubic(prog(t, c.t0, c.t0 + .2));
  const out = E.inCubic(prog(t, c.t1 - .18, c.t1));
  const vis = inn * (1 - out);
  if (vis <= 0) return;
  const wordSize = 92 * k, numSize = 196 * k, labelSize = 38 * k, subSize = 34 * k;
  const hasNum = c.num != null;
  const yWord = H * (c.sub ? .80 : .855);
  const capH = (hasNum ? numSize : wordSize) * .73;
  const yLabel = yWord - capH - 30 * k;
  const yTop = yLabel - labelSize * .9, yBot = yWord + (c.sub ? 58 * k : 10 * k);
  const tx = MX + 30 * k;

  // A soft scrim, so the type holds over bright Earth and white metal.
  ctx.save();
  ctx.globalAlpha = .8 * vis;
  const g = ctx.createRadialGradient(MX, yWord, 0, MX, yWord, W * .55);
  g.addColorStop(0, 'rgba(2,10,20,.8)'); g.addColorStop(.55, 'rgba(2,10,20,.45)'); g.addColorStop(1, 'rgba(2,10,20,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);      // the gradient reaches zero inside the frame: no edge
  ctx.restore();

  // The accent bar draws first and the type wipes out of it.
  const barH = (yBot - yTop) * E.outCubic(prog(t, c.t0, c.t0 + .14)) * (1 - out);
  ctx.fillStyle = ORANGE;
  ctx.fillRect(MX, yBot - barH, 5 * k, barH);
  const reach = W * .9 * E.outQuint(prog(t, c.t0 + .05, c.t0 + .6)) * (1 - E.inCubic(out));
  ctx.save();
  ctx.beginPath(); ctx.rect(MX + 5 * k, 0, reach, H); ctx.clip();
  const slide = (1 - inn) * -40 * k + out * -40 * k;
  ctx.translate(slide, 0);
  shadowed(ctx, () => {
    M.text(ctx, c.label, tx, yLabel, M.font(labelSize, 500, 'UI'), LABEL, 'left', labelSize * .14);
    let x = tx;
    if (hasNum) {
      x += odometer(ctx, c.num, tx - 6 * k, yWord, numSize, prog(t, c.t0 + .05, c.t0 + 1.0), WHITE) + 22 * k;
    }
    M.text(ctx, c.word, x, yWord, M.font(wordSize, 700, 'Display'), WHITE, 'left', wordSize * -.005);
    if (c.sub) M.text(ctx, c.sub, tx, yWord + 58 * k, M.font(subSize, 500, 'UI'), SOFT, 'left', subSize * .1);
  });
  ctx.restore();
}

function endCard(ctx, t) {
  if (t < END.name) return;
  const fadeOut = 1 - E.inOutCubic(prog(t, END.out, LOOP));
  const line = (t0, str, y, f, color, track) => {
    const a = E.outCubic(prog(t, t0, t0 + .7)) * fadeOut;
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    shadowed(ctx, () => M.text(ctx, str, W / 2, y + (1 - a) * 16 * k, f, color, 'center', track));
    ctx.restore();
  };
  line(END.name, 'PCI Cables Industries', H * .575, M.font(78 * k, 700, 'Display'), WHITE, 0);
  line(END.tag, 'Built in Bengal. Strung across India and beyond.', H * .645, M.font(40 * k, 500, 'UI'), SOFT, 0);
  line(END.url, 'PCICABLESINDUSTRIES.COM', H * .71, M.font(32 * k, 500, 'UI'), LABEL, 32 * k * .2);
  line(END.url, 'Earth imagery: NASA  ·  Sentinel-2 cloudless by EOX (CC BY 4.0)', H - MX * .55, M.font(15 * k, 500, 'UI'), 'rgba(220,228,236,.5)', 0);
}

// ------------------------------------------------------------------ film

M.film({
  samples: 1,
  fonts: [M.font(100, 700, 'Display'), M.font(40, 500, 'UI')],
  hits: HITS,
  // Load the footage frame this time needs before draw() (motion.js awaits it).
  async prepare(t) {
    const f = footageAt(t);
    if (!f) { S.clip = null; return; }
    const i = Math.min(Math.floor((t - f.t0) * 60), Math.round((f.t1 - f.t0) * 60) - 1) + 1;
    const src = `assets/clips/${f.name}/${String(i).padStart(4, '0')}.jpg`;
    if (S.clipSrc === src) return;
    const im = new Image(); im.src = src;
    await im.decode();
    S.clip = im; S.clipSrc = src;
  },
  async init() {
    S.canvas = document.createElement('canvas');
    const earth = await loadEarthAssets('assets/earth');
    S.film = createExhibitionFilm(S.canvas, W, H, earth);
    // The opening frame, kept for the loop: the last beat dissolves back into it, so the film runs all day.
    S.film.setTime(0);
    S.first = document.createElement('canvas'); S.first.width = W; S.first.height = H;
    S.first.getContext('2d').drawImage(S.canvas, 0, 0);
  },
  draw(ctx, u, t) {
    if (footageAt(t) && S.clip) {
      ctx.drawImage(S.clip, 0, 0, W, H);
    } else {
      S.film.setTime(Math.min(t, 59.99));
      ctx.drawImage(S.canvas, 0, 0);
    }
    for (const c of FLASH_IN) {
      const a = t >= c ? Math.pow(Math.max(0, 1 - (t - c) / .22), 2) * .55 : 0;
      if (a > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(255,232,206,${a})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    }
    for (const c of CAPTIONS) caption(ctx, c, t);
    endCard(ctx, t);
    // The loop: the end card dims almost to space, and the opening Earth comes up out of it.
    const dim = E.inOutSine(prog(t, LOOP - .45, LOOP + .2)) * .9;
    if (dim > 0) { ctx.fillStyle = `rgba(0,0,0,${dim})`; ctx.fillRect(0, 0, W, H); }
    const back = E.inOutSine(prog(t, LOOP + .05, 60));
    if (back > 0) { ctx.globalAlpha = back; ctx.drawImage(S.first, 0, 0); ctx.globalAlpha = 1; }
  },
});
