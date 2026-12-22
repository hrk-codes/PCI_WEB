// PCI Cables Industries: the client film. 50 s (60 beats at 72 bpm), 16:9, 4K master. docs/shotlist.md (v2).
// It plays after the exhibition film at the booth: it opens on that film's last frame (the Earth over India), dives
// into a 3-D cable studio (src/clients.ts: PCI's conductors turning slowly on a black mirror floor, orange light lines
// with a current running along them), and shows every client from the website's client section (content/clients.json)
// on four screens of 8, 8, 9 and 9 cards, in sector order, each card with its sector on it. Then all 34 come
// together as a wall around the PCI card, which opens into the end card; the last beats pull back out to the same
// Earth frame, so main film -> client film -> main film plays as one loop.
import * as M from './lib/motion.js';
import { createClientStudio } from './lib/studio.js';

const { W, H, E, clamp, prog, lerp } = M;
const k = H / 1080;                                 // everything is laid out on a 1080 frame and scaled
const MX = Math.round(W * .06);                     // 6% safe margin: LED walls crop their edges
const ORANGE = '#fd8b01', LABEL = '#ffa94a', WHITE = '#f4f6f8', SOFT = 'rgba(232,238,244,.78)';
const NAVY = [8, 20, 33];
const BEAT = 60 / 72;
const BG_ONLY = new URLSearchParams(location.search).has('bg');   // preview the 3-D studio alone

// ------------------------------------------------------------------ the clients
// name: the line under the card; sub: where they are or what they do (only what is certain).
const SECTORS = [
  { name: 'POWER UTILITIES', tag: 'POWER UTILITY', line: 'DISTRIBUTION AND TRANSMISSION ACROSS INDIA', clients: [
    ['wbsedcl', 'WBSEDCL', 'WEST BENGAL'], ['apdcl', 'APDCL', 'ASSAM'], ['aegcl', 'AEGCL', 'ASSAM'],
    ['avvnl', 'AVVNL', 'RAJASTHAN'], ['bsptcl', 'BSPTCL', 'BIHAR'], ['jvvnl', 'JVVNL', 'RAJASTHAN'],
    ['cspdcl', 'CSPDCL', 'CHHATTISGARH'], ['dvvnl', 'DVVNL', 'UTTAR PRADESH'], ['msetcl', 'MSETCL', 'MAHARASHTRA'],
    ['mvvnl', 'MVVNL', 'UTTAR PRADESH'], ['uhbvn', 'UHBVN', 'HARYANA'], ['tpnodl', 'TPNODL', 'ODISHA'],
  ] },
  { name: 'RAIL & PUBLIC SECTOR', tag: 'RAIL & PUBLIC SECTOR', line: 'RAILWAYS, RAPID TRANSIT AND PUBLIC UNDERTAKINGS', clients: [
    ['core', 'CORE', 'INDIAN RAILWAYS'], ['ircon', 'IRCON', 'RAIL INFRASTRUCTURE'], ['ncrtc', 'NCRTC', 'REGIONAL RAPID TRANSIT'],
    ['rvnl', 'RAIL VIKAS NIGAM', 'RAIL INFRASTRUCTURE'], ['dfcc', 'DFCC', 'DEDICATED FREIGHT CORRIDOR'], ['konkan-railway', 'KONKAN RAILWAY', 'RAIL CORPORATION'],
    ['northern-railway', 'NORTHERN RAILWAY', 'INDIAN RAILWAYS'], ['east-central-railway', 'EAST CENTRAL RAILWAY', 'INDIAN RAILWAYS'], ['coalindia', 'COAL INDIA', 'MINING'],
  ] },
  { name: 'INTERNATIONAL', tag: 'INTERNATIONAL', line: 'SEVEN COUNTRIES ACROSS ASIA AND AFRICA', clients: [
    ['nea-nepal', 'NEA', 'NEPAL'], ['uetcl-uganda', 'UETCL', 'UGANDA'], ['tcn-nigeria', 'TCN', 'NIGERIA'], ['bpc-bhutan', 'BPC', 'BHUTAN'],
    ['edcl-rwanda', 'EDCL', 'RWANDA'], ['edm-mozambique', 'EDM', 'MOZAMBIQUE'], ['linxon-philippines', 'LINXON', 'PHILIPPINES'],
  ] },
  { name: 'RENEWABLES', tag: 'CLEAN ENERGY', line: 'CLEAN-ENERGY DEVELOPERS', clients: [
    ['acme', 'ACME SOLAR', ''], ['renew', 'RENEW', ''], ['sprng', 'SPRNG ENERGY', ''],
    ['solarcraft', 'SOLARCRAFT', ''], ['oriano', 'ORIANO SOLAR', ''], ['sitac', 'SITAC', ''],
  ] },
];
const TOTAL = SECTORS.reduce((n, s) => n + s.clients.length, 0);   // 34
// beats: one screen per sector from b8 (the utilities, the most clients, hold longest), the wall at b44, the end card
// at b50, back to the Earth by b60. A screen shows its own sector's clients and no other.
const SCREENS = [{ b0: 8, si: 0 }, { b0: 19, si: 1 }, { b0: 28, si: 2 }, { b0: 36, si: 3 }];
SCREENS.forEach((sc) => { sc.n = SECTORS[sc.si].clients.length; });
const WALL = 44, END0 = 49.2, ENDCARD = 50.6, RETURN = 57.4, NB = 60;
const MARK_W = () => 640 * k, MARK = () => ({ x: (W - MARK_W()) / 2, y: H * .4 - MARK_W() * 100 / 165 / 2, w: MARK_W(), h: MARK_W() * 100 / 165 });

// ------------------------------------------------------------------ layout
// Each sector's grid, sized to its count so every card is as large as the screen allows: 12 utilities 6 x 2,
// 9 rail 5 over 4, 7 international 4 over 3, 6 renewables 3 x 2. Cards are laid on the 1080 frame.
const GRID = {
  12: { cols: [6, 6], w: 262, h: 190, gx: 22, gy: 116, y0: 360, name: 24 },
  9: { cols: [5, 4], w: 306, h: 214, gx: 32, gy: 108, y0: 290, name: 25 },
  7: { cols: [4, 3], w: 372, h: 252, gx: 40, gy: 104, y0: 272, name: 28 },
  6: { cols: [3, 3], w: 420, h: 280, gx: 48, gy: 100, y0: 266, name: 30 },
};
const ALL = [];
{
  let i = 0;
  SCREENS.forEach((sc, scr) => {
    const G = GRID[sc.n];
    const flat = SECTORS[sc.si].clients.map(([file, name, sub]) => ({ file, name, sub, si: sc.si }));
    for (let j = 0; j < sc.n; j++, i++) {
      const row = j < G.cols[0] ? 0 : 1, col = row ? j - G.cols[0] : j, cols = G.cols[row];
      const x = (1920 - (cols * G.w + (cols - 1) * G.gx)) / 2 + col * (G.w + G.gx);
      const y = G.y0 + row * (G.h + G.gy);
      ALL.push({ ...flat[j], scr, j, row, col, x, y, w: G.w, h: G.h, idx: i, size: sc.n });
    }
  });
}
// a card's entrance and exit (beats): a diagonal cascade from the top left, landing on the screen's downbeat
const LEAD = .35;
const inAt = (c) => SCREENS[c.scr].b0 - LEAD + (c.col * .11 + c.row * .2);
const outAt = (c) => (c.scr + 1 < SCREENS.length ? SCREENS[c.scr + 1].b0 : WALL) - .92 + (c.col * .04 + c.row * .06);

// the wall: 7 x 5, the PCI card in the middle cell
const WC = { cols: 7, rows: 5, w: 200, h: 138, gap: 14 };
WC.x0 = (1920 - (WC.cols * WC.w + (WC.cols - 1) * WC.gap)) / 2;
WC.y0 = 232;
const CENTER = 17;
const wallCell = (n) => ({ col: n % WC.cols, row: Math.floor(n / WC.cols) });
const wallXY = (n) => { const { col, row } = wallCell(n); return [WC.x0 + col * (WC.w + WC.gap), WC.y0 + row * (WC.h + WC.gap)]; };
const wallSlot = (idx) => (idx < CENTER ? idx : idx + 1);

// ------------------------------------------------------------------ assets
const S = { logo: {}, card: {}, wall: {} };
const loadImg = async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; };

// A card baked once at its final pixel size: soft shadow, white face, the logo fitted by area so a round emblem and a
// long wordmark carry the same weight, and (on the screens) a navy foot band carrying the client's sector.
const PAD = 90;
function bakeCard(img, w, h, { shadow = 1, tag = '' } = {}) {
  const cw = w * k, ch = h * k, pad = PAD * k * shadow;
  const r = 16 * k * Math.min(1, w / 300);
  const cv = document.createElement('canvas');
  cv.width = Math.ceil(cw + pad * 2); cv.height = Math.ceil(ch + pad * 2);
  const c = cv.getContext('2d');
  c.save();
  c.shadowColor = 'rgba(0,4,10,.6)'; c.shadowBlur = 46 * k * shadow; c.shadowOffsetY = 20 * k * shadow;
  M.rrect(c, pad, pad, cw, ch, r);
  const g = c.createLinearGradient(0, pad, 0, pad + ch);
  g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#eef1f4');
  c.fillStyle = g; c.fill();
  c.restore();
  const band = tag ? Math.round(ch * .16) : 0;
  if (img) {
    const bw = cw * .82, bh = (ch - band) * .74, iw = img.width, ih = img.height;
    const s = Math.min(bw / iw, bh / ih, Math.sqrt(bw * bh) * .84 / Math.sqrt(iw * ih));
    const dw = iw * s, dh = ih * s;
    c.imageSmoothingQuality = 'high';
    c.globalCompositeOperation = 'multiply';         // the logo's white ground takes the card's own shade: no box
    c.drawImage(img, pad + (cw - dw) / 2, pad + (ch - band - dh) / 2, dw, dh);
    c.globalCompositeOperation = 'source-over';
  }
  if (tag) {
    c.save();
    M.rrect(c, pad, pad, cw, ch, r); c.clip();
    c.fillStyle = '#0c1a29'; c.fillRect(pad, pad + ch - band, cw, band);
    c.fillStyle = ORANGE; c.fillRect(pad, pad + ch - band, cw, 2.5 * k);
    const fs = Math.min(band * .36, M.fitSize(c, tag, 600, 'UI', cw - 48 * k, 400) * .85);   // long places shrink to fit
    const f = M.font(Math.round(fs), 600, 'UI');
    c.fillStyle = ORANGE; c.beginPath(); c.arc(pad + 20 * k, pad + ch - band / 2, 3.6 * k, 0, Math.PI * 2); c.fill();
    M.text(c, tag, pad + 32 * k, pad + ch - band / 2 + fs * .36, f, '#e4eaf0', 'left', fs * .16);
    c.restore();
  }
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

// The 3-D studio (rendered once per frame in prepare), a light navy veil that deepens behind the wall, a vignette.
function backdrop(ctx, u) {
  ctx.drawImage(S.gl, 0, 0, W, H);
  const veil = .1 + .32 * E.inOutSine(prog(u, WALL - .8, WALL + .4)) + .12 * E.inOutSine(prog(u, 3.6, 5)) * (1 - E.inOutSine(prog(u, 7, 8)));
  ctx.fillStyle = `rgba(${NAVY},${veil})`; ctx.fillRect(0, 0, W, H);
  const v = ctx.createRadialGradient(W / 2, H * .5, H * .3, W / 2, H * .5, W * .7);
  v.addColorStop(0, 'rgba(2,6,12,0)'); v.addColorStop(1, 'rgba(2,6,12,.6)');
  ctx.fillStyle = v; ctx.fillRect(0, 0, W, H);
}

// The hand-overs with the exhibition film: its last frame (the Earth over India) is this film's first; the camera
// dives into it as it dissolves into the studio. At the end the same Earth comes back and settles on that frame.
function earth(ctx, u) {
  const dive = prog(u, .25, 1.9), back = prog(u, RETURN, NB - .35);
  let a = 0, z = 1;
  if (u < 2) { a = 1 - E.inOutSine(prog(u, .7, 1.9)); z = Math.pow(3.2, E.inCubic(dive)); }
  else if (u >= RETURN) { a = E.inOutSine(prog(u, RETURN, RETURN + 1.1)); z = Math.pow(3.2, 1 - E.outCubic(back)); }
  if (a <= 0) return;
  // the dive aims at eastern India, just right of the frame centre (Dankuni)
  const fx = 1.02 * W / 2, fy = .9 * H / 2;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  ctx.translate(fx, fy); ctx.scale(z, z); ctx.translate(-fx, -fy);
  ctx.drawImage(S.earth, 0, 0, W, H);
  ctx.restore();
  // a warm flash where the Earth gives way to the studio
  const fl = M.bump(u, 1.45, .9) * .22;
  if (fl > 0 && u < 3) { ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = `rgba(255,220,180,${fl})`; ctx.fillRect(0, 0, W, H); ctx.restore(); }
}

// The opening: PCI's name, TRUSTED BY rising out of an orange rule, then the three counts.
function opening(ctx, u) {
  if (u < 1.2 || u > 8.2) return;
  const out = E.inCubic(prog(u, 6.75, 7.75));
  ctx.save();
  ctx.globalAlpha = 1 - out;
  ctx.translate(-out * 120 * k, 0);
  const x = MX + 40 * k, yT = H * .5;
  const rule = E.outExpo(prog(u, 1.6, 2.4));
  ctx.fillStyle = ORANGE; ctx.fillRect(x, yT + 34 * k, 380 * k * rule, 5 * k);
  shadowed(ctx, () => {
    const a = E.outCubic(prog(u, 1.4, 2.1));
    ctx.globalAlpha = (1 - out) * a;
    M.text(ctx, 'PCI CABLES INDUSTRIES', x, yT - 168 * k, M.font(28 * k, 500, 'UI'), LABEL, 'left', 28 * k * .22);
    ctx.globalAlpha = 1 - out;
    riseText(ctx, 'TRUSTED BY', x - 6 * k, yT, M.font(176 * k, 700, 'Display'), WHITE, 1.75, u, { stagger: .05, dur: .7 });
    const s = E.outCubic(prog(u, 3, 3.7));
    ctx.globalAlpha = (1 - out) * s;
    M.text(ctx, 'THE UTILITIES, RAILWAYS AND POWER PRODUCERS WHO BUILD WITH PCI', x, yT + 92 * k + (1 - s) * 14 * k,
      M.font(28 * k, 500, 'UI'), SOFT, 'left', 28 * k * .1);
  });
  const stats = [[34, 'CLIENTS', 4], [4, 'SECTORS', 4.5], [8, 'COUNTRIES', 5]];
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

// The header over the screens: TRUSTED BY at the left with the sectors this screen shows (they change with the
// screen, rising in on its downbeat); at the right the screen number and four bars that fill as the film goes on.
function header(ctx, u) {
  const a = E.outCubic(prog(u, SCREENS[0].b0 - .6, SCREENS[0].b0)) * (1 - E.inCubic(prog(u, WALL - 1, WALL - .4)));
  if (a <= 0) return;
  const y = 150 * k;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = ORANGE; ctx.fillRect(MX, y - 74 * k, 5 * k, 96 * k);
  shadowed(ctx, () => {
    M.text(ctx, 'TRUSTED BY', MX + 26 * k, y - 46 * k, M.font(22 * k, 600, 'UI'), LABEL, 'left', 22 * k * .3);
    SCREENS.forEach((sc, scr) => {
      const end = scr + 1 < SCREENS.length ? SCREENS[scr + 1].b0 : WALL + 1;
      if (u < sc.b0 - .6 || u > end) return;
      const outQ = scr + 1 < SCREENS.length ? E.inCubic(prog(u, end - .9, end - .45)) : 0;
      const sec = SECTORS[sc.si];
      ctx.save(); ctx.globalAlpha = a * (1 - outQ);
      riseText(ctx, sec.name, MX + 22 * k, y + 12 * k - outQ * 20 * k, M.font(54 * k, 700, 'Display'), WHITE, sc.b0 - .45, u, { stagger: .02, dur: .5 });
      const la = E.outCubic(prog(u, sc.b0, sc.b0 + .6));
      ctx.globalAlpha = a * (1 - outQ) * la;
      M.text(ctx, sec.line, MX + 26 * k, y + 58 * k + (1 - la) * 10 * k - outQ * 20 * k, M.font(21 * k, 500, 'UI'), SOFT, 'left', 21 * k * .14);
      ctx.restore();
    });
  });
  // the screen counter and the bars
  const cur = SCREENS.reduce((m, sc, i) => (u >= sc.b0 - .45 ? i : m), 0);
  const bw = 64 * k, bg = 10 * k, bx = W - MX - 4 * bw - 3 * bg;
  M.text(ctx, `0${cur + 1} / 04`, W - MX, y - 46 * k, M.font(22 * k, 600, 'UI'), LABEL, 'right', 22 * k * .2);
  SCREENS.forEach((sc, i) => {
    const end = i + 1 < SCREENS.length ? SCREENS[i + 1].b0 : WALL;
    const f = clamp((u - sc.b0) / (end - sc.b0));
    ctx.fillStyle = 'rgba(244,246,248,.18)'; ctx.fillRect(bx + i * (bw + bg), y, bw, 4 * k);
    ctx.fillStyle = f >= 1 ? 'rgba(244,246,248,.75)' : ORANGE; ctx.fillRect(bx + i * (bw + bg), y, bw * f, 4 * k);
  });
  const shown = ALL.filter((c) => c.scr === cur && u >= inAt(c) + .4).length;
  M.text(ctx, `${String(shown).padStart(2, '0')} / ${String(SCREENS[cur].n).padStart(2, '0')} CLIENTS`, W - MX, y + 40 * k, M.font(20 * k, 600, 'UI'), SOFT, 'right', 20 * k * .2);
  ctx.restore();
}

// One client's card on its screen: it rises out of the floor's light, tilting up to face us (a foreshortened card
// standing up), settles with a little spring, holds with a slow breath, and lifts away before the next screen.
function clientCard(ctx, c, u) {
  const t0 = inAt(c), x0 = outAt(c);
  if (u < t0 - .05 || u > x0 + .55) return;
  const p = M.springU(u, t0, { stiffness: 170, damping: 19 });
  const q = E.inCubic(prog(u, x0, x0 + .5));
  const tilt = 1 - E.outCubic(prog(u, t0, t0 + .7));             // 1: lying back, 0: facing us
  const breath = Math.sin((u - t0) * 1.1 + c.j * 1.3) * 2.5;
  const cx = c.x + c.w / 2, cy = c.y + c.h / 2 + (1 - p) * 90 + breath - q * 40;
  const sy = (1 - .45 * tilt) * (1 - .04 * q), sx = (.94 + .06 * p) * (1 - .04 * q);
  const a = E.outCubic(prog(u, t0, t0 + .35)) * (1 - q);
  // a soft orange glow on the floor under the card as it lands
  const glow = M.bump(u, t0 + .45, .9) * (1 - q);
  if (glow > 0.01) {
    const gx = cx * k, gy = (c.y + c.h + 10) * k, gr = c.w * .7 * k;
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    g.addColorStop(0, `rgba(253,139,1,${.28 * glow})`); g.addColorStop(1, 'rgba(253,139,1,0)');
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g;
    ctx.fillRect(gx - gr, gy - gr * .4, gr * 2, gr * .8); ctx.restore();
  }
  drawCard(ctx, S.card[c.file + '@' + c.size], cx, cy, sx, sy, a, .5 * tilt);
  // the name and its place, under the card
  const la = E.outCubic(prog(u, t0 + .35, t0 + .8)) * (1 - E.inCubic(prog(u, x0 - .1, x0 + .3)));
  if (la > 0) {
    ctx.save(); ctx.globalAlpha = la;
    shadowed(ctx, () => {
      const ly = c.y + c.h + 44 + (1 - la) * 10 + breath;
      const nf = GRID[c.size].name * k;
      const fit = Math.min(nf, M.fitSize(ctx, c.name, 700, 'Display', (c.w + 20) * k, 400));
      M.text(ctx, c.name, cx * k, ly * k, M.font(fit, 700, 'Display'), WHITE, 'center', 0);
    });
    ctx.restore();
  }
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
    const wave = M.bump(u, WALL + 2.2 + col * .32 + row * .12, .7);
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
  if (u < ENDCARD + .3 || u > RETURN + 1.2) return;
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
  [.25, 'the dive into the Earth', 'whoosh', { len: 1.6, from: 160, to: 1800, gain: .16 }],
  [1.45, 'into the studio', 'swell', { len: 1.2, gain: .1 }],
  [1.75, 'TRUSTED BY rises', 'whoosh', { len: 1.1, from: 220, to: 1500, gain: .12 }],
  [4, '34', 'type', { len: .6, gain: .07 }],
  [4.5, '4', 'tick', { gain: .11 }],
  [5, '8', 'tick', { gain: .11, pitch: 1400 }],
  ...SCREENS.flatMap((sc, scr) => [
    [sc.b0 - .6, `screen ${scr + 1} comes in`, 'whoosh', { len: .9, from: 260, to: 2200, gain: .11, pan: -.2 }],
    [sc.b0, `screen ${scr + 1}`, 'thud', { pitch: 62, to: 40, gain: .24 }],
  ]),
  ...ALL.map((c) => [inAt(c) + .32, `${c.name} lands`, 'tick', { gain: .045, pitch: 1500 + c.col * 140 - c.row * 200, pan: (c.x + c.w / 2 - 960) / 960 * .6 }]),
  ...SCREENS.slice(1).map((sc, i) => [sc.b0 - .92, `screen ${i + 1} lifts away`, 'whoosh', { len: .7, from: 1600, to: 300, gain: .06, pan: .25 }]),
  [WALL, 'the wall', 'impact', { gain: .4 }],
  [WALL + 2.2, 'the wave', 'whoosh', { len: 2.4, from: 300, to: 2400, gain: .12 }],
  [END0 + .3, 'into the PCI card', 'swell', { len: 1.6, gain: .18 }],
  [ENDCARD + .4, 'thank you', 'bell', { pitch: 'A5', gain: .14 }],
  [RETURN, 'back out to the Earth', 'whoosh', { len: 2.2, from: 1800, to: 200, gain: .12 }],
].filter((h) => h[2]);

// ------------------------------------------------------------------ film

M.film({
  // sub-frame blur on the 2-D layer only: the 3-D studio is rendered once per frame (it moves slowly)
  samples: (t) => (t < 2.2 || (t > WALL * BEAT - 1 && t < (ENDCARD + 1) * BEAT) || t > RETURN * BEAT - .2 ? 4 : 3),
  fonts: [M.font(100, 700, 'Display'), M.font(40, 500, 'UI'), M.font(40, 600, 'UI')],
  hits: HITS,
  async prepare(t) {
    // the studio is drawn once for the frame's time; it is hidden under the Earth and the end card
    const u = t / BEAT;
    if ((u < .65 && u >= 0) || (u > ENDCARD + .35 && u < RETURN + 1.15)) return;
    S.studio.setTime(t);
  },
  async init() {
    S.glCanvas = document.createElement('canvas');
    S.studio = createClientStudio(S.glCanvas, W, H);
    S.gl = S.glCanvas;
    S.earth = await loadImg('assets/bg/main-last.jpg');
    await Promise.all(ALL.map(async (c) => { S.logo[c.file] = await loadImg(`assets/logos/client-${c.file}.png`); }));
    ALL.forEach((c) => {
      S.card[c.file + '@' + c.size] = bakeCard(S.logo[c.file], c.w, c.h, { tag: c.sub || SECTORS[c.si].tag });
      S.wall[c.file] = bakeCard(S.logo[c.file], WC.w, WC.h, { shadow: .45 });
    });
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
    if (BG_ONLY) { ctx.drawImage(S.gl, 0, 0, W, H); return; }
    backdrop(ctx, u);
    opening(ctx, u);
    header(ctx, u);
    for (const c of ALL) clientCard(ctx, c, u);
    wall(ctx, u);
    endCard(ctx, u);
    earth(ctx, u);
  },
});
