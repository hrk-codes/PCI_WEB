// PCI Cables Industries: exhibition film, 119 s, 16:9, five chapters (docs/shotlist.md v7).
// The 3-D picture comes from lib/exhibition.js (built from studio/src by build.mjs); this file lays the
// type over it: the chapter bar, captions, the test readout, PCI in numbers, the client board, the end card, and
// the loop back to the opening frame.
import * as M from './lib/motion.js';
import { createExhibitionFilm, loadEarthAssets, loadAt, BREAK_AT, PEAK_KN, TEST_START } from './lib/exhibition.js';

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
  { t0: B(10), t1: B(14.7), label: 'DANKUNI · WEST BENGAL', word: 'SINCE 2013' },
  { t0: B(16.6), t1: B(23.6), label: 'THE MAKING  01  ·  ALUMINIUM', word: 'ROD TO WIRE' },
  { t0: B(28.4), t1: B(35.6), label: 'THE MAKING  02', word: 'STRANDING' },
  { t0: B(42.4), t1: B(49.6), label: 'THE MAKING  03', word: 'XLPE INSULATION' },
  { t0: B(56.6), t1: B(63.6), label: 'THE MAKING  04', word: 'ARMOUR & SHEATH' },
  { t0: B(64.6), t1: B(71.6), label: 'THE MAKING  05  ·  25 IN-HOUSE TESTS', word: 'TESTED TO BREAKING' },
  { t0: B(72.4), t1: B(79.6), label: 'THE MAKING  06', word: 'READY TO SHIP' },
  { t0: B(80.4), t1: B(87.6), label: 'PRODUCTION CAPACITY  ·  UP TO', num: 5000, word: 'MT A MONTH' },
  { t0: B(88.6), t1: B(91.7), label: 'THE RANGE', word: 'CONTROL CABLES' },
  { t0: B(92.4), t1: B(95.7), label: 'THE RANGE  ·  UP TO 1.1 KV', word: 'AERIAL BUNCHED CABLES' },
  { t0: B(96.4), t1: B(99.7), label: 'AAC · AAAC · ACSR · AACSR · HTLS', word: 'OVERHEAD CONDUCTORS' },
  { t0: B(100.4), t1: B(103.7), label: 'GALVANISED STEEL', word: 'EARTH WIRE' },
  { t0: B(109.6), t1: B(115.6), label: 'THE FULL RANGE  ·  ONE WORKS', num: 21, word: 'PRODUCTS' },
  { t0: B(116.6), t1: B(123.4), label: 'BUILT FOR LINES UP TO', num: 800, word: 'kV' },
  { t0: B(140.6), t1: B(148.6), label: 'OUR REACH', num: 23, word: 'LOCATIONS IN INDIA', sub: 'AND 9 COUNTRIES ABROAD' },
];
const FIN = 112.5;                                  // the mark: the finale's first frame (b150)
const END = { name: B(154), tag: B(154.6), url: B(155.2), out: B(156.97) };
const LOOP = B(157.67);                             // the last beat dissolves into frame 0 (119.0 s)
const DUR = 119;

// The chapter bar across the top: five numbered chapters, the live one filling in orange.
const CHAPTERS = [
  { n: '01', name: 'ARRIVAL', t0: 0, t1: 12 },
  { n: '02', name: 'THE MAKING', t0: 12, t1: 66 },
  { n: '03', name: 'THE RANGE', t0: 66, t1: 87 },
  { n: '04', name: 'PROOF', t0: 87, t1: 105 },
  { n: '05', name: 'REACH', t0: 105, t1: FIN },
];
const TEST0 = TEST_START;                           // the breaking-load test shot starts (b64)

// Real machine footage in the making chapter: the client's own clips (machines only: no people, no marks), upscaled
// to 4K, graded and conformed to 60 fps by tools/footage.sh into assets/clips/<name>/0001.jpg... Each slot sits on
// beats and fills exactly the film's footage windows (exhibition.ts). zoom: a slow push in (+) or pull out (-).
const FOOTAGE = [
  { name: 'rolling', b: 16, n: 2, zoom: .05 },     // hot rod through the rolling stands
  { name: 'drawing', b: 18, n: 4, zoom: -.04 },    // wet drawing: rod down to wire over the capstans
  { name: 'capstan', b: 22, n: 2, zoom: .05 },     // drawn aluminium wire over a multi-groove capstan
  { name: 'strander', b: 28, n: 4, zoom: .04 },    // rigid strander: the cage lays the wires on
  { name: 'cage', b: 32, n: 2, zoom: -.05 },       // wires racing through the cage's guide plate
  { name: 'extrusion', b: 42, n: 2, zoom: .05 },   // the crosshead: insulation flows on
  { name: 'extrude', b: 44, n: 2, zoom: -.04 },    // a sheathed core leaves the extruder
  { name: 'trough', b: 46, n: 2, zoom: .05 },      // the cooling trough
  { name: 'haul', b: 54, n: 2, zoom: .04 },        // the haul-off capstan
  { name: 'drum', b: 72, n: 3, zoom: .05 },        // take-up: the first turns on the drum
  { name: 'reddrum', b: 75, n: 2, zoom: -.04 },
  { name: 'condrum', b: 77, n: 3, zoom: .03 },     // stranded aluminium conductor on its drum
  { name: 'warehouse', b: 80, n: 2, zoom: .05 },   // finished drums waiting to ship
  { name: 'hall', b: 82, n: 2, zoom: -.04 },       // the drum hall
].map((f) => ({ ...f, t0: B(f.b), t1: B(f.b + f.n) }));
const footageAt = (t) => FOOTAGE.find((f) => t >= f.t0 && t < f.t1);
const FLASH_IN = [B(10), B(16)];                           // the cut from orbit into the works gets a short warm flash
// PCI in numbers (b124-132): counters land one per beat. Facts from the site's content/ files.
const NUMBERS = { t0: B(124), t1: B(131.6), items: [
  { n: 2013, label: 'FOUNDED', sub: 'DANKUNI' },
  { n: 21, label: 'PRODUCTS', sub: 'CABLES · CONDUCTORS' },
  { n: 25, label: 'IN-HOUSE TESTS', sub: 'ON EVERY LINE' },
  { n: 3, label: 'ISO SYSTEMS', sub: '9001 · 14001 · 45001' },
  { n: 8, label: 'BIS LICENCES', sub: 'IS 398 · 1554 · 7098 …' },
] };
// Trusted by (b132-140): a split-flap board, client names only (content/clients.json), each row turning over.
const BOARD = { t0: B(132), t1: B(139.7), rows: [
  { tag: 'UTILITIES', names: ['WBSEDCL', 'MSETCL', 'TPNODL'] },
  { tag: 'RAIL & PSU', names: ['RAIL VIKAS NIGAM', 'KONKAN RAILWAY', 'NCRTC'] },
  { tag: 'RENEWABLES', names: ['ACME SOLAR', 'RENEW', 'SPRNG ENERGY'] },
  { tag: 'INTERNATIONAL', names: ['NEA NEPAL', 'UETCL UGANDA', 'TCN NIGERIA'] },
] };
const FLIPS = [B(132), B(135), B(137.5)];            // the board fills, then each row turns over to its next name

// Every accent, voiced by sfx.mjs on its own frame (beats).
const HITS = [
  [4, 'atmosphere', 'whoosh', { len: 3.2, from: 180, to: 900, gain: .18, verb: .5 }],
  [8, 'through the clouds', 'whoosh', { len: 2.6, from: 300, to: 2400, gain: .22, verb: .4 }],
  [10, 'into the works', 'thud', { pitch: 58, to: 38, gain: .3 }],
  [16, 'into the works', 'riser', { len: 2.2, gain: .22 }],
  [16, 'rod rolling', 'impact', { gain: .42 }],
  [18, 'drawing', 'whoosh', { len: 1.2, from: 200, to: 1400, gain: .16 }],
  [22, 'capstan', 'whoosh', { len: 1, from: 300, to: 1600, gain: .13, pan: .2 }],
  [24, 'the die', 'thud', { pitch: 72, to: 46, gain: .26 }],
  [28, 'strander', 'whoosh', { len: 1.4, from: 120, to: 600, gain: .2 }],
  [28, 'cage turns', 'thud', { pitch: 70, to: 45, gain: .22 }],
  [32, 'cage plate', 'whoosh', { len: .9, from: 400, to: 2200, gain: .13, pan: -.2 }],
  [34, 'stranding close-up', 'thud', { pitch: 66, to: 44, gain: .24 }],
  [42, 'extruder', 'impact', { gain: .32 }],
  [44, 'sheath', 'whoosh', { len: 1, from: 200, to: 1200, gain: .14 }],
  [46, 'cooling trough', 'whoosh', { len: 1.6, from: 400, to: 3000, gain: .14 }],
  [48, 'insulation close-up', 'thud', { pitch: 68, to: 44, gain: .22 }],
  [54, 'haul-off', 'whoosh', { len: 1, from: 250, to: 1400, gain: .13, pan: .2 }],
  [56, 'laying up', 'whoosh', { len: 1.2, from: 150, to: 700, gain: .18 }],
  [56.5, 'armour tick', 'tick', { gain: .14 }], [57, 'armour tick', 'tick', { gain: .14 }], [57.5, 'armour tick', 'tick', { gain: .14 }],
  [62.1, 'print lands', 'blip', { pitch: 'A5', gain: .12, verb: .5 }],
  [64, 'test bay', 'thud', { pitch: 64, to: 42, gain: .3 }],
  ...[65, 66, 67, 68, 68.5, 69, 69.5].map((b, i) => [b, 'load climbs', 'tick', { gain: .06 + i * .015 }]),
  [70, 'the sample parts', 'impact', { gain: .55 }],
  [70, 'strands ring', 'crash', { len: 1.6, gain: .1 }],
  [72, 'onto the drum', 'thud', { pitch: 70, to: 45, gain: .28 }],
  ...[75, 77, 82].map((b, i) => [b, 'drum cut', 'whoosh', { len: .9, from: 180, to: 1000, gain: .11, pan: (i % 2 ? .25 : -.25) }]),
  [80, 'capacity', 'thud', { pitch: 66, to: 44, gain: .24 }],
  [80.6, '5000 rolls', 'type', { len: .7, gain: .1 }],
  [84, 'the drum, stencilled', 'thud', { pitch: 62, to: 42, gain: .28 }],
  [88, 'showroom', 'sub', { len: 1.6, gain: .4 }],
  [88, 'control cable glides in', 'whoosh', { len: 1.1, from: 200, to: 1100, gain: .17 }],
  [92, 'aerial bunched', 'whoosh', { len: 1.1, from: 200, to: 1100, gain: .17, pan: .2 }],
  [96, 'overhead conductors', 'whoosh', { len: 1.1, from: 200, to: 1100, gain: .17, pan: -.2 }],
  [100, 'earth wire', 'whoosh', { len: 1.1, from: 200, to: 1100, gain: .17 }],
  [104, 'the full range', 'thud', { pitch: 62, to: 40, gain: .36 }],
  [104, 'range travel', 'whoosh', { len: 3.5, from: 120, to: 700, gain: .14 }],
  [109.8, '21 rolls', 'type', { len: .7, gain: .1 }],
  [116, 'to the grid', 'swell', { len: 2.4, gain: .2 }],
  [116, 'blue hour', 'sub', { len: 2, gain: .36 }],
  [116.8, '800 rolls', 'type', { len: .7, gain: .1 }],
  [124, 'in numbers', 'thud', { pitch: 66, to: 44, gain: .3 }],
  ...NUMBERS.items.map((_, i) => [124 + i, `counter ${i}`, 'type', { len: .6, gain: .09, pan: (i - 2) * .2 }]),
  ...FLIPS.flatMap((f) => [0, 1, 2, 3, 4, 5].map((k) => [f / BEAT + k * .22, 'split-flap', 'tick', { gain: .07, pan: (k % 2 ? .35 : -.35) }])),
  [138.5, 'back to orbit', 'whoosh', { len: 2, from: 120, to: 800, gain: .2, verb: .5 }],
  [140.8, '23 rolls', 'type', { len: .7, gain: .1 }],
  ...[0, 1, 2, 3, 4, 5, 6].map((i) => [142.5 + i * .83, 'arc', 'blip', { pitch: ['D5', 'F5', 'A5', 'C6', 'D6', 'F6', 'A6'][i], gain: .07, verb: .6, pan: (i % 2 ? .3 : -.3) }]),
  [150, 'the mark', 'impact', { gain: .5 }],
  [153, 'sunrise glint', 'bell', { pitch: 'A6', gain: .18, verb: .7 }],
  [154, 'end card', 'crash', { len: 3, gain: .12 }],
  [157.67, 'loop', 'swell', { len: 1.4, gain: .1 }],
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
    for (let j = 0; j < (frac > 1e-4 ? 2 : 1); j++) M.text(ctx, String((base + j) % 10), x + i * dw + dw / 2, y + (j - frac) * lh, f, color, 'center');   // centred in its column: even spacing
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

// The chapter bar: five segments across the top margin; the live chapter's name is bright and its line fills.
function chapterBar(ctx, t) {
  const vis = E.inOutCubic(prog(t, 1.2, 2.2)) * (1 - E.inOutCubic(prog(t, FIN - .5, FIN)));
  if (vis <= 0) return;
  const y = MX * .62, x0 = MX, w = W - 2 * MX, gap = 18 * k;
  const total = FIN;
  ctx.save(); ctx.globalAlpha = vis;
  let x = x0;
  for (const c of CHAPTERS) {
    const sw = (w - gap * (CHAPTERS.length - 1)) * (c.t1 - c.t0) / total;
    const live = t >= c.t0 && t < c.t1, done = t >= c.t1;
    ctx.fillStyle = 'rgba(232,238,244,.22)'; ctx.fillRect(x, y, sw, 2 * k);
    const f = done ? 1 : live ? prog(t, c.t0, c.t1) : 0;
    if (f > 0) { ctx.fillStyle = live ? ORANGE : 'rgba(253,139,1,.55)'; ctx.fillRect(x, y, sw * f, 2 * k); }
    const on = live ? 1 : 0, a = .38 + .62 * on;
    shadowed(ctx, () => {
      M.text(ctx, c.n, x, y - 14 * k, M.font(23 * k, 700, 'Display'), live ? ORANGE : `rgba(255,169,74,${a})`, 'left', 0);
      M.text(ctx, c.name, x + 38 * k, y - 14 * k, M.font(22 * k, 500, 'UI'), `rgba(244,246,248,${a})`, 'left', 19 * k * .16);
    });
    x += sw + gap;
  }
  ctx.restore();
}

// The test readout, right of frame: the live load in kN with a bar against the peak; it freezes on the break.
function testHud(ctx, t) {
  const lt = t - TEST0;
  if (lt < .3 || lt > 6) return;
  const vis = E.outCubic(prog(lt, .3, .8)) * (1 - E.inCubic(prog(lt, 5.55, 5.95)));
  const kn = lt < BREAK_AT ? loadAt(lt) : PEAK_KN;
  const broke = lt >= BREAK_AT;
  const xr = W - MX - 10 * k, yNum = H * .46;
  ctx.save(); ctx.globalAlpha = vis;
  const g = ctx.createRadialGradient(xr, yNum, 0, xr, yNum, W * .32);
  g.addColorStop(0, 'rgba(2,10,20,.7)'); g.addColorStop(1, 'rgba(2,10,20,0)');
  ctx.fillStyle = g; ctx.fillRect(W * .5, 0, W * .5, H);
  shadowed(ctx, () => {
    M.text(ctx, broke ? 'PEAK LOAD AT BREAK' : 'BREAKING LOAD TEST  ·  LOAD', xr, yNum - 150 * k, M.font(26 * k, 500, 'UI'), LABEL, 'right', 26 * k * .16);
    M.text(ctx, kn.toFixed(1), xr - 92 * k, yNum, M.font(150 * k, 700, 'Display'), WHITE, 'right', 0);
    M.text(ctx, 'kN', xr, yNum, M.font(56 * k, 700, 'Display'), ORANGE, 'right', 0);
  });
  const bw = 420 * k, by = yNum + 40 * k;
  ctx.fillStyle = 'rgba(232,238,244,.2)'; ctx.fillRect(xr - bw, by, bw, 4 * k);
  ctx.fillStyle = broke ? '#ffb347' : ORANGE; ctx.fillRect(xr - bw, by, bw * Math.min(1, kn / 150), 4 * k);
  if (broke) {
    const blink = .75 + .25 * Math.cos((lt - BREAK_AT) * 14);
    ctx.globalAlpha = vis * E.outCubic(prog(lt, BREAK_AT, BREAK_AT + .15)) * blink;
    shadowed(ctx, () => M.text(ctx, 'SAMPLE PARTED  ·  ABOVE RATED STRENGTH', xr, by + 56 * k, M.font(26 * k, 600, 'UI'), WHITE, 'right', 26 * k * .12));
  }
  ctx.restore();
}

// PCI in numbers: five counters in a row, each rolling in on its beat, title above.
function numbers(ctx, t) {
  const { t0, t1, items } = NUMBERS;
  if (t < t0 - .1 || t > t1 + .1) return;
  const outAll = E.inCubic(prog(t, t1 - .35, t1));
  ctx.save();
  ctx.globalAlpha = .75 * E.outCubic(prog(t, t0, t0 + .4)) * (1 - outAll);
  ctx.fillStyle = 'rgba(2,8,16,.55)'; ctx.fillRect(0, 0, W, H);
  ctx.restore();
  const head = E.outCubic(prog(t, t0, t0 + .5)) * (1 - outAll);
  ctx.save(); ctx.globalAlpha = head;
  shadowed(ctx, () => {
    M.text(ctx, '04  ·  PROOF', W / 2, H * .25, M.font(28 * k, 500, 'UI'), LABEL, 'center', 28 * k * .2);
    M.text(ctx, 'PCI IN NUMBERS', W / 2, H * .25 + 70 * k, M.font(64 * k, 700, 'Display'), WHITE, 'center', 0);
  });
  ctx.restore();
  const n = items.length, cw = (W - 2 * MX) / n, yNum = H * .6;
  items.forEach((it, i) => {
    const s0 = t0 + i * BEAT;
    const inn = E.outCubic(prog(t, s0, s0 + .35)), out = E.inCubic(prog(t, t1 - .4 + i * .04, t1 + i * .04 - .02));
    const vis = inn * (1 - out);
    if (vis <= 0) return;
    const cx = MX + cw * (i + .5);
    ctx.save(); ctx.globalAlpha = vis;
    ctx.translate(0, (1 - inn) * 30 * k);
    if (i) { ctx.fillStyle = 'rgba(232,238,244,.18)'; ctx.fillRect(MX + cw * i, yNum - 170 * k, 1.5 * k, 250 * k); }
    const size = 120 * k;
    ctx.font = M.font(size, 700, 'Display');
    const wNum = ctx.measureText('0').width * String(it.n).length;   // the odometer sets every digit on the '0' width
    shadowed(ctx, () => {
      odometer(ctx, it.n, cx - wNum / 2, yNum, size, prog(t, s0, s0 + .9), WHITE);
    });
    ctx.fillStyle = ORANGE; ctx.fillRect(cx - 24 * k, yNum + 30 * k, 48 * k * E.outCubic(prog(t, s0 + .2, s0 + .6)), 4 * k);
    shadowed(ctx, () => {
      M.text(ctx, it.label, cx, yNum + 84 * k, M.font(30 * k, 600, 'UI'), WHITE, 'center', 30 * k * .12);
      M.text(ctx, it.sub, cx, yNum + 126 * k, M.font(22 * k, 500, 'UI'), SOFT, 'center', 22 * k * .1);
    });
    ctx.restore();
  });
}

// Trusted by: a split-flap departures board. Each character flips through the drum (seeded, so every frame
// renders the same) before landing; rows turn over to their next client on the FLIPS beats, staggered by row.
const DRUM = ' ABCDEFGHIJKLMNOPQRSTUVWXYZ&·0123456789';
const hash = (a, b) => { let h = Math.imul(a * 374761393 + b * 668265263, 1274126177); h ^= h >>> 13; return ((h >>> 0) % 1000) / 1000; };
function board(ctx, t) {
  const { t0, t1, rows } = BOARD;
  if (t < t0 - .1 || t > t1 + .1) return;
  const inn = E.outCubic(prog(t, t0, t0 + .45)), out = E.inCubic(prog(t, t1 - .4, t1));
  const vis = inn * (1 - out);
  if (vis <= 0) return;
  ctx.save();
  ctx.globalAlpha = .8 * vis; ctx.fillStyle = 'rgba(2,8,16,.6)'; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = vis;
  ctx.translate(0, (1 - inn) * 24 * k);
  const CELLS = 16, cw = 50 * k, ch = 74 * k, cg = 6 * k, rowGap = 26 * k, tagW = 300 * k;
  const bw = tagW + CELLS * (cw + cg), bx = (W - bw) / 2, by = H * .36;
  shadowed(ctx, () => {
    M.text(ctx, '04  ·  PROOF', bx, by - 118 * k, M.font(28 * k, 500, 'UI'), LABEL, 'left', 28 * k * .2);
    M.text(ctx, 'TRUSTED BY', bx, by - 50 * k, M.font(64 * k, 700, 'Display'), WHITE, 'left', 0);
    M.text(ctx, 'A SELECTION OF PCI\u2019S 34 CLIENTS', bx + bw, by - 50 * k, M.font(24 * k, 500, 'UI'), SOFT, 'right', 24 * k * .14);
  });
  // the board's housing
  const hh = rows.length * (ch + rowGap) + 30 * k;
  const hg = ctx.createLinearGradient(0, by - 20 * k, 0, by - 20 * k + hh);
  hg.addColorStop(0, '#11171e'); hg.addColorStop(1, '#0a0e13');
  ctx.fillStyle = hg; ctx.fillRect(bx - 24 * k, by - 20 * k, bw + 48 * k, hh);
  ctx.strokeStyle = 'rgba(253,139,1,.5)'; ctx.lineWidth = 2 * k; ctx.strokeRect(bx - 24 * k, by - 20 * k, bw + 48 * k, hh);
  const flapFont = M.font(54 * k, 700, 'Display');
  rows.forEach((r, ri) => {
    const y = by + ri * (ch + rowGap);
    M.text(ctx, r.tag, bx, y + ch * .62, M.font(26 * k, 600, 'UI'), LABEL, 'left', 26 * k * .14);
    // which name is showing, and how far through its flip each cell is
    let idx = -1, flipAt = 0;
    FLIPS.forEach((f, fi) => { const s0 = f + ri * .12; if (t >= s0) { idx = fi; flipAt = s0; } });
    const word = idx >= 0 ? r.names[idx].padEnd(CELLS, ' ') : ''.padEnd(CELLS, ' ');
    const prev = idx > 0 ? r.names[idx - 1].padEnd(CELLS, ' ') : ''.padEnd(CELLS, ' ');
    for (let c = 0; c < CELLS; c++) {
      const x = bx + tagW + c * (cw + cg);
      const cg2 = ctx.createLinearGradient(0, y, 0, y + ch);
      cg2.addColorStop(0, '#1c232b'); cg2.addColorStop(.5, '#141a20'); cg2.addColorStop(.5, '#0f1418'); cg2.addColorStop(1, '#171d23');
      ctx.fillStyle = cg2; ctx.fillRect(x, y, cw, ch);
      // each cell rolls through the drum for a moment, staggered left to right
      const st = flipAt + c * .035, dur = .22 + hash(ri * 31 + c, idx + 7) * .3;
      let chr = idx >= 0 ? word[c] : ' ', flipping = false;
      if (idx >= 0 && t >= st && t < st + dur && (word[c] !== prev[c] || idx === 0)) {
        const step = Math.floor((t - st) / .045);
        chr = DRUM[Math.floor(hash(ri * 97 + c * 13, step + idx * 50) * DRUM.length)];
        flipping = true;
      } else if (idx >= 0 && t < st) chr = prev[c];
      if (chr !== ' ') M.text(ctx, chr, x + cw / 2, y + ch * .73, flapFont, flipping ? 'rgba(244,246,248,.8)' : WHITE, 'center', 0);
      // the top flap falling: a darker band sweeping down over the upper half while flipping
      if (flipping) {
        const ph = ((t - st) / .045) % 1;
        ctx.fillStyle = `rgba(0,0,0,${.45 * (1 - ph)})`; ctx.fillRect(x, y, cw, ch / 2 * (1 - ph));
      }
      ctx.fillStyle = 'rgba(0,0,0,.75)'; ctx.fillRect(x, y + ch / 2 - 1.2 * k, cw, 2.4 * k);   // the hinge
    }
  });
  ctx.restore();
}

// ------------------------------------------------------------------ film

M.film({
  samples: 1,
  fonts: [M.font(100, 700, 'Display'), M.font(40, 500, 'UI')],
  hits: HITS,
  // Load the footage frame this time needs before draw() (motion.js awaits it).
  async prepare(t) {
    const f = footageAt(t);
    if (!f) { if (S.clip) S.clip.close(); S.clip = null; S.clipSrc = null; return; }
    const i = Math.min(Math.floor((t - f.t0) * 60 + 1e-6), Math.round((f.t1 - f.t0) * 60) - 1) + 1;
    const src = `assets/clips/${f.name}/${String(i).padStart(4, '0')}.jpg`;
    if (S.clipSrc === src) return;
    // an ImageBitmap, closed as soon as the next frame replaces it: 4K frames held by the browser's image cache
    // otherwise pile up across a footage run until the page runs out of memory
    const bm = await createImageBitmap(await (await fetch(src)).blob());
    if (S.clip) S.clip.close();
    S.clip = bm; S.clipSrc = src;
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
    const f = footageAt(t);
    if (f && S.clip) {
      // a slow, eased push in or pull out across the slot, centred: the camera never sits still
      const u = E.inOutSine(prog(t, f.t0, f.t1)), z = 1 + (f.zoom > 0 ? f.zoom * u : -f.zoom * (1 - u));
      const sw = S.clip.width / z, sh = S.clip.height / z;
      ctx.drawImage(S.clip, (S.clip.width - sw) / 2, (S.clip.height - sh) / 2, sw, sh, 0, 0, W, H);
    } else {
      S.film.setTime(Math.min(t, DUR - .01));
      ctx.drawImage(S.canvas, 0, 0);
    }
    for (const c of FLASH_IN) {
      const a = t >= c ? Math.pow(Math.max(0, 1 - (t - c) / .22), 2) * .4 : 0;
      if (a > 0) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(255,232,206,${a})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
    }
    chapterBar(ctx, t);
    testHud(ctx, t);
    numbers(ctx, t);
    board(ctx, t);
    for (const c of CAPTIONS) caption(ctx, c, t);
    endCard(ctx, t);
    // The loop: the end card dims almost to space, and the opening Earth comes up out of it.
    const dim = E.inOutSine(prog(t, LOOP - .45, LOOP + .2)) * .9;
    if (dim > 0) { ctx.fillStyle = `rgba(0,0,0,${dim})`; ctx.fillRect(0, 0, W, H); }
    const back = E.inOutSine(prog(t, LOOP + .05, DUR));
    if (back > 0) { ctx.globalAlpha = back; ctx.drawImage(S.first, 0, 0); ctx.globalAlpha = 1; }
  },
});
