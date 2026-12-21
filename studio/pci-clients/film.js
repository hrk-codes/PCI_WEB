// PCI Cables Industries: the client film. 54 s (72 beats at 80 bpm), 16:9, 4K master. docs/shotlist.md.
// Every client from the website's client section (content/clients.json), sector by sector, a few at a time and large,
// each logo on its own white card exactly as the client draws it; then all 34 come together as a wall around the PCI
// card, and that card opens into the end card. Backdrops are blurred frames of the exhibition film, so the two
// films read as one family at the booth. The last beats fade to black and the film opens from black: it loops.
import * as M from './lib/motion.js';

const { W, H, E, clamp, prog, lerp } = M;
const k = H / 1080;                                 // everything is laid out on a 1080 frame and scaled
const MX = Math.round(W * .06);                     // 6% safe margin: LED walls crop their edges
const ORANGE = '#fd8b01', LABEL = '#ffa94a', WHITE = '#f4f6f8', SOFT = 'rgba(232,238,244,.78)';
const NAVY = [8, 20, 33];

// ------------------------------------------------------------------ the clients, sector by sector
// name: the line under the card; sub: where they are or what they do (only what is certain).
const SECTORS = [
  {
    n: '01', name: 'POWER UTILITIES', tag: 'DISTRIBUTION AND TRANSMISSION ACROSS INDIA', bg: 'utilities', b0: 8, style: 'rise',
    groups: [3, 3, 3, 3], clients: [
      ['wbsedcl', 'WBSEDCL', 'WEST BENGAL'], ['apdcl', 'APDCL', 'ASSAM'], ['aegcl', 'AEGCL', 'ASSAM'],
      ['avvnl', 'AVVNL', 'RAJASTHAN'], ['bsptcl', 'BSPTCL', 'BIHAR'], ['jvvnl', 'JVVNL', 'RAJASTHAN'],
      ['cspdcl', 'CSPDCL', 'CHHATTISGARH'], ['dvvnl', 'DVVNL', 'UTTAR PRADESH'], ['msetcl', 'MSETCL', 'MAHARASHTRA'],
      ['mvvnl', 'MVVNL', 'UTTAR PRADESH'], ['uhbvn', 'UHBVN', 'HARYANA'], ['tpnodl', 'TPNODL', 'ODISHA'],
    ],
  },
  {
    n: '02', name: 'RAIL & PUBLIC SECTOR', tag: 'RAILWAYS, RAPID TRANSIT AND PUBLIC UNDERTAKINGS', bg: 'rail', b0: 26, style: 'slide',
    groups: [3, 3, 3], clients: [
      ['core', 'CORE', 'INDIAN RAILWAYS'], ['ircon', 'IRCON', 'RAIL INFRASTRUCTURE'], ['ncrtc', 'NCRTC', 'REGIONAL RAPID TRANSIT'],
      ['rvnl', 'RAIL VIKAS NIGAM', 'RAIL INFRASTRUCTURE'], ['dfcc', 'DFCC', 'DEDICATED FREIGHT CORRIDOR'], ['konkan-railway', 'KONKAN RAILWAY', 'RAIL CORPORATION'],
      ['northern-railway', 'NORTHERN RAILWAY', 'INDIAN RAILWAYS'], ['east-central-railway', 'EAST CENTRAL RAILWAY', 'INDIAN RAILWAYS'], ['coalindia', 'COAL INDIA', 'MINING'],
    ],
  },
  {
    n: '03', name: 'INTERNATIONAL', tag: 'SEVEN COUNTRIES ACROSS ASIA AND AFRICA', bg: 'international', b0: 40, style: 'flip',
    groups: [4, 3], clients: [
      ['nea-nepal', 'NEA', 'NEPAL'], ['uetcl-uganda', 'UETCL', 'UGANDA'], ['tcn-nigeria', 'TCN', 'NIGERIA'], ['bpc-bhutan', 'BPC', 'BHUTAN'],
      ['edcl-rwanda', 'EDCL', 'RWANDA'], ['edm-mozambique', 'EDM', 'MOZAMBIQUE'], ['linxon-philippines', 'LINXON', 'PHILIPPINES'],
    ],
  },
  {
    n: '04', name: 'RENEWABLES', tag: 'CLEAN-ENERGY DEVELOPERS', bg: 'renewables', b0: 50, style: 'bloom',
    groups: [3, 3], clients: [
      ['acme', 'ACME SOLAR', ''], ['renew', 'RENEW', ''], ['sprng', 'SPRNG ENERGY', ''],
      ['solarcraft', 'SOLARCRAFT', ''], ['oriano', 'ORIANO SOLAR', ''], ['sitac', 'SITAC', ''],
    ],
  },
];
const TOTAL = SECTORS.reduce((n, s) => n + s.clients.length, 0);   // 34
const WALL = 60, END0 = 65.2, ENDCARD = 66.6, BLACK = 70.6, NB = 72;
// where the PCI mark sits on the end card (pixels): the wall's PCI card hands its logo over to exactly this
const MARK_W = () => 640 * k, MARK = () => ({ x: (W - MARK_W()) / 2, y: H * .4 - MARK_W() * 100 / 165 / 2, w: MARK_W(), h: MARK_W() * 100 / 165 });

// Flatten: every client knows its sector, group, slot in the group, and the beat its group arrives and leaves.
const ALL = [];
SECTORS.forEach((s, si) => {
  let i = 0;
  const next = si + 1 < SECTORS.length ? SECTORS[si + 1].b0 : WALL;
  s.groups.forEach((size, g) => {
    const gb = s.b0 + 2 + 4 * g;
    const last = g === s.groups.length - 1;
    for (let j = 0; j < size; j++, i++) {
      const [file, name, sub] = s.clients[i];
      const out = s.style === 'slide' ? (last ? next - 1.3 : gb + 4) : last ? next - .55 : gb + (s.style === 'rise' ? 3.3 : 3.45);
      ALL.push({ file, name, sub, si, g, j, size, gb, out, idx: ALL.length });
    }
  });
});

// ------------------------------------------------------------------ layout
const CARD = {
  3: { w: 520, h: 368, gap: 56 },
  4: { w: 392, h: 284, gap: 36 },
};
const CARD_Y = 372;
const LEAD = { rise: .3, slide: .55, flip: .3, bloom: .3 };
const TRAIN = 3 * (520 + 56), SLIDE_LEN = 1.25, SLIDE = E.bezier(.6, 0, .25, 1);                                 // top of the cards (1080 frame)
function slotX(size, j) {
  const c = CARD[size], total = size * c.w + (size - 1) * c.gap;
  return (1920 - total) / 2 + j * (c.w + c.gap);
}
// the wall: 7 x 5, the PCI card in the middle cell
const WC = { cols: 7, rows: 5, w: 200, h: 138, gap: 14 };
WC.x0 = (1920 - (WC.cols * WC.w + (WC.cols - 1) * WC.gap)) / 2;
WC.y0 = 232;
const CENTER = 17;
const wallCell = (n) => ({ col: n % WC.cols, row: Math.floor(n / WC.cols) });
const wallXY = (n) => { const { col, row } = wallCell(n); return [WC.x0 + col * (WC.w + WC.gap), WC.y0 + row * (WC.h + WC.gap)]; };
const wallSlot = (idx) => (idx < CENTER ? idx : idx + 1);

// ------------------------------------------------------------------ assets
const S = { logo: {}, card: {}, wall: {}, bg: {} };
const loadImg = async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; };

// A card baked once at its final pixel size: soft shadow, white face, a short orange rule, the logo fitted by area so
// a round emblem and a long wordmark carry the same weight.
const PAD = 90;
function bakeCard(img, w, h, { shadow = 1, rule = true } = {}) {
  const cw = w * k, ch = h * k, pad = PAD * k * shadow;
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(cw + pad * 2); cv.height = Math.ceil(ch + pad * 2);
  const c = cv.getContext('2d');
  c.save();
  c.shadowColor = 'rgba(0,4,10,.55)'; c.shadowBlur = 46 * k * shadow; c.shadowOffsetY = 20 * k * shadow;
  M.rrect(c, pad, pad, cw, ch, 18 * k * Math.min(1, w / 300));
  const g = c.createLinearGradient(0, pad, 0, pad + ch);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#eef1f4');
  c.fillStyle = g; c.fill();
  c.restore();
  if (img) {
    const bw = cw * .84, bh = ch * .76, iw = img.width, ih = img.height;
    const s = Math.min(bw / iw, bh / ih, Math.sqrt(bw * bh) * .86 / Math.sqrt(iw * ih));
    const dw = iw * s, dh = ih * s;
    c.imageSmoothingQuality = 'high';
    c.globalCompositeOperation = 'multiply';         // the logo's white ground takes the card's own shade: no box
    c.drawImage(img, pad + (cw - dw) / 2, pad + (ch - dh) / 2 - (rule ? ch * .02 : 0), dw, dh);
  }
  c.globalCompositeOperation = 'source-over';
  if (rule) { c.fillStyle = ORANGE; c.fillRect(pad + cw / 2 - 22 * k, pad + ch - 16 * k, 44 * k, 3.5 * k); }
  return { cv, pad, cw, ch };
}
// draw a baked card centred at (x, y) on the 1080 frame (scaled to pixels), with scale sx/sy
function drawCard(ctx, card, cx, cy, sx = 1, sy = 1, alpha = 1, shade = 0) {
  if (alpha <= 0 || sx <= 0.002 || sy <= 0.002) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx * k, cy * k); ctx.scale(sx, sy);
  ctx.drawImage(card.cv, -card.cv.width / 2, -card.cv.height / 2);
  if (shade > 0) {                                  // a card turned away from the light (the flip) darkens
    ctx.globalAlpha = alpha * shade;
    M.rrect(ctx, -card.cw / 2, -card.ch / 2, card.cw, card.ch, 18 * k);
    ctx.fillStyle = '#0b1622'; ctx.fill();
  }
  ctx.restore();
}

function cover(ctx, img, zoom, alpha, fx = .5, fy = .5) {
  if (!img || alpha <= 0) return;
  const s = Math.max(W / img.width, H / img.height) * zoom;
  const dw = img.width * s, dh = img.height * s;
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, (W - dw) * fx, (H - dh) * fy, dw, dh);
  ctx.globalAlpha = 1;
}

function shadowed(ctx, fn) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,6,14,.6)'; ctx.shadowBlur = 22 * k; ctx.shadowOffsetY = 2 * k;
  fn(); ctx.restore();
}

// An odometer: each digit column rolls up through one full turn (plus its own value) and lands on it.
function odometer(ctx, n, x, y, size, p, color) {
  const digits = String(n).split('').map(Number);
  const f = M.font(size, 700, 'Display');
  ctx.font = f;
  const dw = ctx.measureText('0').width;
  const lh = size * 1.05;
  ctx.save();
  ctx.beginPath(); ctx.rect(x - 4, y - size * .8, dw * digits.length + 8, size * .84); ctx.clip();
  digits.forEach((d, i) => {
    const q = E.outCubic(clamp(p * 1.15 - i * .08));
    const pos = q * (10 + d);
    const base = Math.floor(pos), frac = pos - base;
    for (let j = 0; j < (frac > 1e-4 ? 2 : 1); j++) M.text(ctx, String((base + j) % 10), x + i * dw + dw / 2, y + (j - frac) * lh, f, color, 'center');
  });
  ctx.restore();
  return dw * digits.length;
}

// Type that rises glyph by glyph out of a clip line (its baseline), staggered left to right.
function riseText(ctx, str, x, y, f, color, p0, u, { track = 0, stagger = .035, dur = .55, out = 0 } = {}) {
  const L = M.layout(ctx, str, f, track);
  ctx.save();
  ctx.beginPath(); ctx.rect(x - 20 * k, y - L.asc * 1.4, L.width + 40 * k, L.asc * 1.4 + L.desc + 6 * k); ctx.clip();
  L.glyphs.forEach((g, i) => {
    const q = E.outQuint(prog(u, p0 + i * stagger, p0 + i * stagger + dur));
    const dy = (1 - q) * L.asc * 1.3 - out * L.asc * 1.3;
    if (q > 0) M.glyph(ctx, g.ch, x + g.cx, y + dy, f, color);
  });
  ctx.restore();
  return L.width;
}

// ------------------------------------------------------------------ pieces

// The backdrop: the open (drum hall), then each sector's frame, cross-dissolving on the sector's first beat with a
// slow push; a navy veil and a vignette keep the cards the brightest thing on screen.
const BG_KEYS = [['open', -1], ...SECTORS.map((s) => [s.bg, s.b0]), ['open', WALL - .6]];
function backdrop(ctx, u) {
  ctx.fillStyle = `rgb(${NAVY})`; ctx.fillRect(0, 0, W, H);
  BG_KEYS.forEach(([name, b], i) => {
    const nb = i + 1 < BG_KEYS.length ? BG_KEYS[i + 1][1] : NB + 1;
    const a = E.inOutSine(prog(u, b - .6, b + .6)) * (1 - E.inOutSine(prog(u, nb - .6, nb + .6)));
    if (a <= 0) return;
    const z = 1.04 + .07 * prog(u, b - .6, nb + .6);
    cover(ctx, S.bg[name], z, a);
  });
  // the veil: heavier while type sits on the backdrop alone, lighter under the cards
  const veil = .58 + .1 * SECTORS.reduce((m, s) => Math.max(m, M.bump(u, s.b0 + .9, 1.4)), 0) + .14 * prog(u, WALL - .6, WALL + .4);
  ctx.fillStyle = `rgba(${NAVY},${veil})`; ctx.fillRect(0, 0, W, H);
  const v = ctx.createRadialGradient(W / 2, H * .52, H * .25, W / 2, H * .52, W * .72);
  v.addColorStop(0, 'rgba(2,6,12,0)'); v.addColorStop(1, 'rgba(2,6,12,.72)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

// The opening: PCI's name, TRUSTED BY rising out of an orange rule, then the three counts.
function opening(ctx, u) {
  if (u > 8.2) return;
  const out = E.inCubic(prog(u, 6.7, 7.9));
  ctx.save();
  ctx.globalAlpha = 1 - out;
  ctx.translate(-out * 120 * k, 0);
  const x = MX + 40 * k, yT = H * .5;
  const rule = E.outExpo(prog(u, .5, 1.3));
  ctx.fillStyle = ORANGE; ctx.fillRect(x, yT + 34 * k, 380 * k * rule, 5 * k);
  shadowed(ctx, () => {
    const a = E.outCubic(prog(u, .3, 1));
    ctx.globalAlpha = (1 - out) * a;
    M.text(ctx, 'PCI CABLES INDUSTRIES', x, yT - 168 * k, M.font(28 * k, 500, 'UI'), LABEL, 'left', 28 * k * .22);
    ctx.globalAlpha = 1 - out;
    riseText(ctx, 'TRUSTED BY', x - 6 * k, yT, M.font(176 * k, 700, 'Display'), WHITE, 1, u, { stagger: .05, dur: .7 });
    const s = E.outCubic(prog(u, 2.2, 2.9));
    ctx.globalAlpha = (1 - out) * s;
    M.text(ctx, 'THE UTILITIES, RAILWAYS AND POWER PRODUCERS WHO BUILD WITH PCI', x, yT + 92 * k + (1 - s) * 14 * k,
      M.font(28 * k, 500, 'UI'), SOFT, 'left', 28 * k * .1);
  });
  // the counts
  const stats = [[34, 'CLIENTS', 3], [4, 'SECTORS', 3.5], [8, 'COUNTRIES', 4]];
  let sx = x;
  stats.forEach(([n, label, b]) => {
    const a = E.outCubic(prog(u, b, b + .4));
    if (a <= 0) { sx += 300 * k; return; }
    ctx.save(); ctx.globalAlpha = (1 - out) * a;
    shadowed(ctx, () => {
      const y = yT + 250 * k + (1 - a) * 20 * k;
      odometer(ctx, n, sx, y, 96 * k, prog(u, b, b + 1.1), WHITE);
      M.text(ctx, label, sx + 2 * k, y + 44 * k, M.font(22 * k, 600, 'UI'), LABEL, 'left', 22 * k * .2);
    });
    ctx.restore();
    sx += 300 * k;
  });
  ctx.restore();
}

// The sector title: big on the backdrop for two beats, then it docks to the top left while the first cards arrive.
function sectorTitle(ctx, s, si, u) {
  const next = si + 1 < SECTORS.length ? SECTORS[si + 1].b0 : WALL;
  if (u < s.b0 - .4 || u > next + .3) return;
  const dock = E.inOutCubic(prog(u, s.b0 + 1.35, s.b0 + 2.15));
  const out = E.inCubic(prog(u, next - .55, next));
  const size = lerp(118, 52, dock) * k;
  const x = MX + lerp(40, 0, dock) * k;
  const y = lerp(H * .53, 142 * k, dock);
  ctx.save();
  ctx.globalAlpha = 1 - out;
  ctx.translate(0, -out * 30 * k);
  shadowed(ctx, () => {
    const la = E.outCubic(prog(u, s.b0 - .3, s.b0 + .1));
    ctx.globalAlpha = (1 - out) * la;
    M.text(ctx, `${s.n} / 04`, x, y - size * .95 - lerp(20, 4, dock) * k, M.font(lerp(30, 20, dock) * k, 600, 'UI'), LABEL, 'left', lerp(30, 20, dock) * k * .22);
    ctx.globalAlpha = 1 - out;
    riseText(ctx, s.name, x - 3 * k, y, M.font(size, 700, 'Display'), WHITE, s.b0 - .3, u, { stagger: .028, dur: .5 });
    const ta = E.outCubic(prog(u, s.b0 + .5, s.b0 + 1));
    ctx.globalAlpha = (1 - out) * ta;
    const tf = lerp(26, 20, dock) * k;
    M.text(ctx, s.tag, x, y + lerp(60, 34, dock) * k, M.font(tf, 500, 'UI'), SOFT, 'left', tf * .14);
    // the client count, at the right once docked
    const ca = E.outCubic(prog(u, s.b0 + 1.9, s.b0 + 2.4));
    ctx.globalAlpha = (1 - out) * ca;
    M.text(ctx, `${s.clients.length} CLIENTS`, W - MX, 142 * k, M.font(22 * k, 600, 'UI'), LABEL, 'right', 22 * k * .22);
  });
  // the orange accent bar left of the title draws down as it docks
  const bar = E.outCubic(prog(u, s.b0 - .3, s.b0 + .2)) * (1 - out);
  ctx.globalAlpha = 1;
  ctx.fillStyle = ORANGE;
  ctx.fillRect(x - lerp(26, 22, dock) * k, y - size * .78, 5 * k, (size * .78 + lerp(70, 40, dock) * k) * bar);
  ctx.restore();
}

// One client's card through its group's life: in (by its sector's style), held with a slow drift, then out.
function clientCard(ctx, c, u) {
  const s = SECTORS[c.si];
  const st = s.style === 'slide' ? 0 : s.style === 'flip' ? .14 : .17;
  const lead = LEAD[s.style];                       // a group lands ON its beat: the move starts a little before
  const t0 = c.gb - lead + c.j * st;
  const x0 = c.out - lead + (s.style === 'slide' ? 0 : c.j * .08);
  if (u < t0 - .05 || u > x0 + 1.1) return;
  const L = CARD[c.size];
  const cx = slotX(c.size, c.j) + L.w / 2;
  let cy = CARD_Y + L.h / 2, dx = 0, dy = 0, sx = 1, sy = 1, a = 1, shade = 0, la;
  const drift = Math.sin((u - c.gb) * .9 + c.j * 1.7) * 4;   // the cards breathe a little while they hold
  dy += drift;
  if (s.style === 'rise') {
    const p = M.springU(u, t0, { stiffness: 150, damping: 17 });
    const q = E.inCubic(prog(u, x0, x0 + .5));
    dy += (1 - p) * 170 - q * 90;
    sx = sy = .93 + .07 * p;
    a = E.outCubic(prog(u, t0, t0 + .45)) * (1 - q);
    la = E.outCubic(prog(u, t0 + .35, t0 + .8)) * (1 - q);
  } else if (s.style === 'slide') {
    // a train through the frame: in from the right as the group before leaves to the left, both on screen
    // the whole group moves as one train, a train-length apart from the next, so cars never overlap
    const p = SLIDE(prog(u, t0, t0 + SLIDE_LEN));
    const q = SLIDE(prog(u, x0, x0 + SLIDE_LEN));
    dx = (1 - p) * TRAIN - q * TRAIN;
    la = E.outCubic(prog(u, t0 + .9, t0 + 1.3)) * (1 - E.inCubic(prog(u, x0, x0 + .3)));
  } else if (s.style === 'flip') {
    const p = prog(u, t0, t0 + .85);
    const ang = (1 - E.outBack(p, 1.3)) * Math.PI / 2;
    const q = E.inCubic(prog(u, x0, x0 + .5));
    sx = Math.max(0, Math.cos(ang)) * Math.cos(q * Math.PI / 2);
    shade = (1 - sx) * .85;
    a = E.outCubic(prog(u, t0, t0 + .12));
    la = E.outCubic(prog(u, t0 + .45, t0 + .9)) * (1 - E.inCubic(prog(u, x0 - .1, x0 + .25)));
  } else {
    // bloom: open from small with a little spring, light rising behind
    const p = M.springU(u, t0, { stiffness: 210, damping: 15 });
    const q = E.inCubic(prog(u, x0, x0 + .6));
    sx = sy = (.72 + .28 * p) * (1 + .07 * q);
    dy -= q * 24;
    a = E.outCubic(prog(u, t0, t0 + .35)) * (1 - q);
    la = E.outCubic(prog(u, t0 + .35, t0 + .8)) * (1 - q);
  }
  drawCard(ctx, S.card[c.file + '@' + c.size], cx + dx, cy + dy, sx, sy, a, shade);
  // the name and its place, under the card
  if (la > 0) {
    ctx.save(); ctx.globalAlpha = la;
    shadowed(ctx, () => {
      const ly = CARD_Y + L.h + 62 + (1 - la) * 12 + drift;
      const nf = (c.size === 4 ? 30 : 34) * k;
      const lx = (cx + dx) * k;
      const fit = Math.min(nf, M.fitSize(ctx, c.name, 700, 'Display', (L.w + L.gap * .6) * k, 400));
      M.text(ctx, c.name, lx, ly * k, M.font(fit, 700, 'Display'), WHITE, 'center', 0);
      if (c.sub) M.text(ctx, c.sub, lx, (ly + 38) * k, M.font(20 * k, 600, 'UI'), LABEL, 'center', 20 * k * .2);
    });
    ctx.restore();
  }
}

// Under the renewables, light rises behind the cards like a sunrise.
function sunrise(ctx, u) {
  const s = SECTORS[3];
  const a = E.inOutSine(prog(u, s.b0 + 1, s.b0 + 3)) * (1 - E.inOutSine(prog(u, WALL - 1, WALL)));
  if (a <= 0) return;
  const cy = H * (.92 - .1 * prog(u, s.b0 + 1, WALL));
  const g = ctx.createRadialGradient(W / 2, cy, 0, W / 2, cy, W * .5);
  g.addColorStop(0, `rgba(253,139,1,${.34 * a})`); g.addColorStop(.45, `rgba(253,120,20,${.12 * a})`); g.addColorStop(1, 'rgba(253,120,20,0)');
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(0, 0, W, H); ctx.restore();
}

// Under the rail cards, a track: two rails and sleepers that run with the train.
function track(ctx, u) {
  const s = SECTORS[1];
  const a = E.outCubic(prog(u, s.b0 + 1.6, s.b0 + 2.2)) * (1 - E.inCubic(prog(u, SECTORS[2].b0 - .6, SECTORS[2].b0 - .1)));
  if (a <= 0) return;
  // the sleepers move with the cards: their offset follows the same expo slides
  let off = 0;
  s.groups.forEach((_, g) => {
    const gb = s.b0 + 2 + 4 * g;
    off += SLIDE(prog(u, gb - LEAD.slide, gb - LEAD.slide + SLIDE_LEN)) * TRAIN;
  });
  off += SLIDE(prog(u, SECTORS[2].b0 - 1.3 - LEAD.slide, SECTORS[2].b0 - 1.3 - LEAD.slide + SLIDE_LEN)) * TRAIN;
  const y = (CARD_Y + CARD[3].h + 132) * k;
  ctx.save(); ctx.globalAlpha = a * .55;
  ctx.fillStyle = 'rgba(200,214,228,.5)';
  ctx.fillRect(MX, y, W - 2 * MX, 2 * k); ctx.fillRect(MX, y + 14 * k, W - 2 * MX, 2 * k);
  const step = 46 * k;
  for (let x = MX - ((off * k) % step) + step; x < W - MX; x += step) ctx.fillRect(x, y - 4 * k, 3 * k, 24 * k);
  ctx.restore();
}

// The progress row: one tick per client, sectors apart; lit once its card has been on, orange while it is.
function progress(ctx, u) {
  const a = E.outCubic(prog(u, 8.6, 9.6)) * (1 - E.inCubic(prog(u, WALL - .8, WALL - .2)));
  if (a <= 0) return;
  const y = H - 74 * k, gapS = 30 * k, x0 = MX, wAll = W - 2 * MX;
  const tw = (wAll - gapS * (SECTORS.length - 1)) / TOTAL;
  ctx.save(); ctx.globalAlpha = a;
  let x = x0;
  SECTORS.forEach((s, si) => {
    const live = u >= s.b0 && u < (si + 1 < SECTORS.length ? SECTORS[si + 1].b0 : WALL);
    M.text(ctx, `${s.n}  ${s.name}`, x, y + 30 * k, M.font(17 * k, 600, 'UI'), live ? LABEL : 'rgba(220,228,236,.45)', 'left', 15 * k * .2);
    x += tw * s.clients.length + gapS;
  });
  ALL.forEach((c) => {
    const gx = x0 + c.idx * tw + c.si * gapS;
    const on = u >= c.gb + c.j * .15 + .3, now = on && u < c.out + .6;
    const w = tw - 6 * k;
    ctx.fillStyle = now ? ORANGE : on ? 'rgba(244,246,248,.75)' : 'rgba(244,246,248,.16)';
    ctx.fillRect(gx, y, w, (now ? 5 : 3) * k);
  });
  ctx.restore();
}

// The wall: all 34 cards and the PCI card in the middle; the camera pulls back from the PCI card as the others land,
// a wave runs across, then the camera pushes into the PCI card, which opens into the end card.
function wall(ctx, u) {
  if (u < WALL - .7 || u > ENDCARD + .35) return;
  const pull = E.inOutCubic(prog(u, WALL - .6, WALL + 1.6));
  const push = E.inOutCubic(prog(u, END0, ENDCARD));
  const [pcx, pcy] = wallXY(CENTER).map((v, i) => v + (i ? WC.h : WC.w) / 2);
  const z = 3.1 * (1 / 3.1) ** pull * (4.2 ** push);               // log-space: a steady dolly
  // the frame centre drifts from the PCI card to the frame's centre as we pull back, and back as we push in
  const fx = lerp(pcx, 960, pull * (1 - push)), fy = lerp(pcy, 560, pull * (1 - push));
  const others = 1 - E.inCubic(prog(u, END0, END0 + .9));
  ctx.save();
  ctx.translate(960 * k, 540 * k); ctx.scale(z, z); ctx.translate(-fx * k, -fy * k);
  ALL.forEach((c) => {
    const n = wallSlot(c.idx);
    const { col, row } = wallCell(n);
    const d = Math.hypot(col - 3, (row - 2) * 1.3);
    const t0 = WALL - .4 + d * .2;
    const p = M.springU(u, t0, { stiffness: 230, damping: 16 });
    const a = E.outCubic(prog(u, t0, t0 + .3)) * others;
    const wave = M.bump(u, 62.2 + col * .32 + row * .12, .7);
    const [x, y] = wallXY(n);
    drawCard(ctx, S.wall[c.file], x + WC.w / 2, y + WC.h / 2, (.6 + .4 * p) * (1 + .07 * wave), (.6 + .4 * p) * (1 + .07 * wave), a);
  });
  ctx.restore();
  // the PCI card: it becomes the end card. Drawn in frame space so its face can grow to the whole frame.
  const open = E.inOutCubic(prog(u, END0 + .5, ENDCARD + .3));
  const sxy = (v, ax, c) => (v - c) * z * k + ax * k;
  let x = sxy(wallXY(CENTER)[0], 960, fx), y = sxy(wallXY(CENTER)[1], 540, fy);
  let w = WC.w * z * k, h = WC.h * z * k;
  x = lerp(x, 0, open); y = lerp(y, 0, open); w = lerp(w, W, open); h = lerp(h, H, open);
  const face = M.mix('#ffffff', '#081421', E.inOutSine(prog(u, END0 + .4, ENDCARD)));
  const a = E.outCubic(prog(u, WALL - .7, WALL - .4));
  ctx.save(); ctx.globalAlpha = a;
  ctx.shadowColor = 'rgba(0,4,10,.55)'; ctx.shadowBlur = 40 * k; ctx.shadowOffsetY = 16 * k * (1 - open);
  M.rrect(ctx, x, y, w, h, 16 * k * Math.min(z, 3) * (1 - open));
  ctx.fillStyle = face; ctx.fill();
  ctx.restore();
  // the logo on its face: light version on white, the dark-ground mark as the face darkens
  const cw0 = WC.w * z * k, ch0 = WC.h * z * k;
  const cx0 = sxy(wallXY(CENTER)[0], 960, fx), cy0 = sxy(wallXY(CENTER)[1], 540, fy);
  const lw0 = Math.min(cw0 * .8, ch0 * .74 * 165 / 107);
  const card = { x: cx0 + (cw0 - lw0) / 2, y: cy0 + (ch0 - lw0 * 107 / 165) / 2, w: lw0, h: lw0 * 107 / 165 };
  const mk = MARK(), m = E.inOutCubic(prog(u, END0 + .3, ENDCARD + .3));
  const lx = lerp(card.x, mk.x, m), ly = lerp(card.y, mk.y, m), lw = lerp(card.w, mk.w, m);
  const dark = E.inOutSine(prog(u, END0 + .5, ENDCARD - .2));
  ctx.save();
  ctx.globalAlpha = a * (1 - dark); ctx.drawImage(S.pciLight, lx, ly, lw, lw * 107 / 165);
  ctx.globalAlpha = a * dark; ctx.drawImage(S.pciDark, lx, ly, lw, lw * 100 / 165);
  ctx.restore();
  // title over the wall
  const ta = E.outCubic(prog(u, WALL + 1, WALL + 1.6)) * (1 - E.inCubic(prog(u, END0 - .4, END0 + .2)));
  if (ta > 0) {
    ctx.save(); ctx.globalAlpha = ta;
    shadowed(ctx, () => {
      M.text(ctx, 'TRUSTED BY', W / 2, 128 * k, M.font(22 * k, 600, 'UI'), LABEL, 'center', 22 * k * .3);
      M.text(ctx, '34 CLIENTS ACROSS INDIA AND ABROAD', W / 2, 190 * k + (1 - ta) * 10 * k, M.font(52 * k, 700, 'Display'), WHITE, 'center', 0);
    });
    ctx.restore();
  }
}

function endCard(ctx, u) {
  if (u < ENDCARD + .3) return;
  ctx.fillStyle = '#081421'; ctx.fillRect(0, 0, W, H);
  const g = ctx.createRadialGradient(W / 2, H * .42, 0, W / 2, H * .42, W * .6);
  g.addColorStop(0, 'rgba(40,70,100,.35)'); g.addColorStop(1, 'rgba(0,0,0,.35)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  const mk = MARK();
  ctx.drawImage(S.pciDark, mk.x, mk.y, mk.w, mk.h);
  const line = (b, str, y, f, color, track) => {
    const a = E.outCubic(prog(u, b, b + .9));
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a;
    M.text(ctx, str, W / 2, y + (1 - a) * 16 * k, f, color, 'center', track);
    ctx.restore();
  };
  line(ENDCARD + .4, 'THANK YOU FOR YOUR TRUST', H * .71, M.font(64 * k, 700, 'Display'), WHITE, 0);
  line(ENDCARD + 1.1, 'PCI CABLES INDUSTRIES  ·  DANKUNI, WEST BENGAL', H * .765, M.font(26 * k, 500, 'UI'), SOFT, 26 * k * .14);
  line(ENDCARD + 1.7, 'PCICABLESINDUSTRIES.COM', H * .82, M.font(26 * k, 600, 'UI'), LABEL, 26 * k * .22);
  const r = E.outExpo(prog(u, ENDCARD + .2, ENDCARD + 1));
  ctx.fillStyle = ORANGE; ctx.fillRect(W / 2 - 40 * k * r, H * .615, 80 * k * r, 4 * k);
}

// ------------------------------------------------------------------ sound
// Every accent, voiced by sfx.mjs on the beat it lands.
const HITS = [
  [1, 'TRUSTED BY rises', 'whoosh', { len: 1.2, from: 200, to: 1400, gain: .14 }],
  [3, '34', 'type', { len: .6, gain: .08 }],
  [3.5, '4', 'tick', { gain: .12 }],
  [4, '8', 'tick', { gain: .12, pitch: 1400 }],
  ...SECTORS.flatMap((s) => [
    [s.b0, `${s.name} title`, 'thud', { pitch: 64, to: 42, gain: .26 }],
    [s.b0 + 1.6, `${s.name} docks`, 'whoosh', { len: .8, from: 300, to: 2000, gain: .1, pan: -.3 }],
  ]),
  ...ALL.map((c) => {
    const s = SECTORS[c.si];
    const st = s.style === 'slide' ? 0 : s.style === 'flip' ? .14 : .17;
    const b = c.gb - LEAD[s.style] + c.j * st;
    const pan = (c.j - (c.size - 1) / 2) * .35;
    if (s.style === 'slide') return [b + .62, `${c.name} pulls in`, c.j === 0 ? 'whoosh' : '', { len: 1.1, from: 180, to: 1100, gain: .17 }];
    if (s.style === 'flip') return [b + .25, `${c.name} flips`, 'click', { gain: .16, pan }];
    if (s.style === 'bloom') return [b, `${c.name} blooms`, 'blip', { pitch: ['A5', 'C6', 'D6'][c.j], gain: .07, pan }];
    return [b + .1, `${c.name} lands`, 'pop', { pitch: ['D5', 'F5', 'A5'][c.j], gain: .1, pan }];
  }),
  [WALL, 'the wall', 'impact', { gain: .4 }],
  [62.2, 'the wave', 'whoosh', { len: 2.4, from: 300, to: 2400, gain: .12 }],
  [END0 + .3, 'into the PCI card', 'swell', { len: 1.6, gain: .18 }],
  [ENDCARD + .4, 'thank you', 'bell', { pitch: 'A5', gain: .14 }],
].filter((h) => h[2]);

// ------------------------------------------------------------------ film

M.film({
  samples: (t) => 6,
  fonts: [M.font(100, 700, 'Display'), M.font(40, 500, 'UI'), M.font(40, 600, 'UI')],
  hits: HITS,
  async init() {
    const names = ['open', ...SECTORS.map((s) => s.bg)];
    await Promise.all(names.map(async (n) => { S.bg[n] = await loadImg(`assets/bg/${n}.jpg`); }));
    await Promise.all(ALL.map(async (c) => { S.logo[c.file] = await loadImg(`assets/logos/client-${c.file}.png`); }));
    ALL.forEach((c) => {
      S.card[c.file + '@' + c.size] = bakeCard(S.logo[c.file], CARD[c.size].w, CARD[c.size].h);
      S.wall[c.file] = bakeCard(S.logo[c.file], WC.w, WC.h, { shadow: .45, rule: false });
    });
    // the PCI marks, rasterised from the brand's SVGs at the size the end card needs
    const svg = async (src, w, h) => {
      const im = await loadImg(src);
      const cv = document.createElement('canvas'); cv.width = w; cv.height = h;
      cv.getContext('2d').drawImage(im, 0, 0, w, h);
      return cv;
    };
    S.pciLight = await svg('assets/brand/pci-logo.svg', Math.round(1650 * k), Math.round(1070 * k));
    S.pciDark = await svg('assets/brand/pci-logo-mark-dark.svg', Math.round(1650 * k), Math.round(1000 * k));
  },
  draw(ctx, u) {
    backdrop(ctx, u);
    sunrise(ctx, u);
    opening(ctx, u);
    SECTORS.forEach((s, si) => sectorTitle(ctx, s, si, u));
    track(ctx, u);
    for (const c of ALL) clientCard(ctx, c, u);
    progress(ctx, u);
    wall(ctx, u);
    endCard(ctx, u);
    // from black, to black: the loop
    const black = Math.max(1 - E.inOutSine(prog(u, 0, 1.6)), E.inOutSine(prog(u, BLACK, NB - .05)));
    if (black > 0) { ctx.fillStyle = `rgba(0,0,0,${black})`; ctx.fillRect(0, 0, W, H); }
  },
});
