// The exhibition film's chapter 05, TRUSTED BY (b100-148, 75-111 s): every client from the website's client section
// (content/clients.json), one sector per screen, over the 3-D cable studio (src/clients.ts, rendered by
// lib/exhibition.js). A title, four screens (utilities 12, rail & public sector 9, international 7, renewables 6),
// then all 34 as a wall around the PCI card, which releases into the Reach chapter's night Earth.
// Each logo sits on its own white card exactly as the client draws it (upscaled in pci-clients/assets/logos).
import * as M from './lib/motion.js';

const { W, H, E, clamp, prog, lerp } = M;
const k = H / 1080;
const MX = Math.round(W * .06);
const ORANGE = '#fd8b01', LABEL = '#ffa94a', WHITE = '#f4f6f8', SOFT = 'rgba(232,238,244,.78)';
const BEAT = .75;
export const T0 = 100, T1 = 148;                    // the chapter, in beats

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
  { name: 'INTERNATIONAL', tag: 'INTERNATIONAL', line: 'UTILITIES AND GRID BUILDERS ACROSS ASIA AND AFRICA', clients: [
    ['nea-nepal', 'NEA', 'NEPAL'], ['uetcl-uganda', 'UETCL', 'UGANDA'], ['tcn-nigeria', 'TCN', 'NIGERIA'], ['bpc-bhutan', 'BPC', 'BHUTAN'],
    ['edcl-rwanda', 'EDCL', 'RWANDA'], ['edm-mozambique', 'EDM', 'MOZAMBIQUE'], ['linxon-philippines', 'LINXON', 'PHILIPPINES'],
  ] },
  { name: 'RENEWABLES', tag: 'CLEAN ENERGY', line: 'CLEAN-ENERGY DEVELOPERS', clients: [
    ['acme', 'ACME SOLAR', ''], ['renew', 'RENEW', ''], ['sprng', 'SPRNG ENERGY', ''],
    ['solarcraft', 'SOLARCRAFT', ''], ['oriano', 'ORIANO SOLAR', ''], ['sitac', 'SITAC', ''],
  ] },
];
const TOTAL = SECTORS.reduce((n, s) => n + s.clients.length, 0);   // 34
// beats: the title b100, one screen per sector on bar lines, the wall b140, released into Reach by b148
const SCREENS = [{ b0: 104, si: 0 }, { b0: 116, si: 1 }, { b0: 124, si: 2 }, { b0: 132, si: 3 }];
SCREENS.forEach((sc) => { sc.n = SECTORS[sc.si].clients.length; });
const WALL = 140, RELEASE = 146.2;

// ------------------------------------------------------------------ layout (1080 frame)
// The header sits below the film's chapter bar; each sector's grid is sized to its count.
const HEAD_Y = 206;
const GRID = {
  12: { cols: [6, 6], w: 262, h: 190, gx: 22, gy: 112, y0: 372, name: 24 },
  9: { cols: [5, 4], w: 306, h: 214, gx: 32, gy: 104, y0: 330, name: 25 },
  7: { cols: [4, 3], w: 360, h: 244, gx: 40, gy: 100, y0: 318, name: 28 },
  6: { cols: [3, 3], w: 404, h: 268, gx: 48, gy: 98, y0: 308, name: 30 },
};
const ALL = [];
{
  let i = 0;
  SCREENS.forEach((sc, scr) => {
    const G = GRID[sc.n];
    const list = SECTORS[sc.si].clients.map(([file, name, sub]) => ({ file, name, sub, si: sc.si }));
    for (let j = 0; j < sc.n; j++, i++) {
      const row = j < G.cols[0] ? 0 : 1, col = row ? j - G.cols[0] : j, cols = G.cols[row];
      const x = (1920 - (cols * G.w + (cols - 1) * G.gx)) / 2 + col * (G.w + G.gx);
      const y = G.y0 + row * (G.h + G.gy);
      ALL.push({ ...list[j], scr, j, row, col, x, y, w: G.w, h: G.h, idx: i, size: sc.n });
    }
  });
}
// a card's entrance and exit (beats): a diagonal cascade from the top left, landing on its screen's downbeat
const LEAD = .35;
const inAt = (c) => SCREENS[c.scr].b0 - LEAD + (c.col * .1 + c.row * .2);
const outAt = (c) => (c.scr + 1 < SCREENS.length ? SCREENS[c.scr + 1].b0 : WALL) - .92 + (c.col * .04 + c.row * .06);

// the wall: 7 x 5, the PCI card in the middle cell
const WC = { cols: 7, rows: 5, w: 196, h: 134, gap: 14 };
WC.x0 = (1920 - (WC.cols * WC.w + (WC.cols - 1) * WC.gap)) / 2;
WC.y0 = 262;
const CENTER = 17;
const wallCell = (n) => ({ col: n % WC.cols, row: Math.floor(n / WC.cols) });
const wallXY = (n) => { const { col, row } = wallCell(n); return [WC.x0 + col * (WC.w + WC.gap), WC.y0 + row * (WC.h + WC.gap)]; };
const wallSlot = (idx) => (idx < CENTER ? idx : idx + 1);

// ------------------------------------------------------------------ assets
const S = { logo: {}, card: {}, wall: {} };
const loadImg = async (src) => { const im = new Image(); im.src = src; await im.decode(); return im; };

// A card baked once at its final pixel size: soft shadow, white face, the logo fitted by area (a round emblem and a
// long wordmark carry the same weight), and on the screens a navy foot band with the client's place.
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
    const fs = Math.min(band * .36, M.fitSize(c, tag, 600, 'UI', cw - 48 * k, 400) * .85);
    const f = M.font(Math.round(fs), 600, 'UI');
    c.fillStyle = ORANGE; c.beginPath(); c.arc(pad + 20 * k, pad + ch - band / 2, 3.6 * k, 0, Math.PI * 2); c.fill();
    M.text(c, tag, pad + 32 * k, pad + ch - band / 2 + fs * .36, f, '#e4eaf0', 'left', fs * .16);
    c.restore();
  }
  return { cv, pad, cw, ch };
}
function drawCard(ctx, card, cx, cy, sx = 1, sy = 1, alpha = 1, shade = 0) {
  if (alpha <= 0 || sx <= 0.002 || sy <= 0.002) return;
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.translate(cx * k, cy * k); ctx.scale(sx, sy);
  ctx.drawImage(card.cv, -card.cv.width / 2, -card.cv.height / 2);
  if (shade > 0) {                                  // a card still lying back is turned from the light
    ctx.globalAlpha = alpha * shade;
    M.rrect(ctx, -card.cw / 2, -card.ch / 2, card.cw, card.ch, 16 * k);
    ctx.fillStyle = '#0b1622'; ctx.fill();
  }
  ctx.restore();
}
function shadowed(ctx, fn) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,6,14,.6)'; ctx.shadowBlur = 22 * k; ctx.shadowOffsetY = 2 * k;
  fn(); ctx.restore();
}
// Type that rises glyph by glyph out of a clip line (its baseline), staggered left to right.
function riseText(ctx, str, x, y, f, color, p0, u, { track = 0, stagger = .035, dur = .55 } = {}) {
  const L = M.layout(ctx, str, f, track);
  ctx.save();
  ctx.beginPath(); ctx.rect(x - 20 * k, y - L.asc * 1.4, L.width + 40 * k, L.asc * 1.4 + L.desc + 6 * k); ctx.clip();
  L.glyphs.forEach((g, i) => {
    const q = E.outQuint(prog(u, p0 + i * stagger, p0 + i * stagger + dur));
    if (q > 0) M.glyph(ctx, g.ch, x + g.cx, y + (1 - q) * L.asc * 1.3, f, color);
  });
  ctx.restore();
  return L.width;
}

// ------------------------------------------------------------------ pieces

// The chapter's title (b100-104): 05 · TRUSTED BY rising out of an orange rule over the studio.
function title(ctx, u) {
  if (u < T0 || u > SCREENS[0].b0) return;
  const out = E.inCubic(prog(u, 102.8, 103.4));
  ctx.save();
  ctx.globalAlpha = 1 - out;
  ctx.translate(0, -out * 30 * k);
  const x = MX + 40 * k, yT = H * .56;
  ctx.fillStyle = ORANGE; ctx.fillRect(x, yT + 36 * k, 420 * k * E.outExpo(prog(u, 100.35, 101.1)), 5 * k);
  shadowed(ctx, () => {
    ctx.globalAlpha = (1 - out) * E.outCubic(prog(u, 100.2, 100.8));
    M.text(ctx, '05  ·  TRUSTED BY', x, yT - 176 * k, M.font(28 * k, 500, 'UI'), LABEL, 'left', 28 * k * .2);
    ctx.globalAlpha = 1 - out;
    riseText(ctx, 'OUR CLIENTS', x - 6 * k, yT, M.font(168 * k, 700, 'Display'), WHITE, 100.4, u, { stagger: .045, dur: .7 });
    const s = E.outCubic(prog(u, 101.4, 102));
    ctx.globalAlpha = (1 - out) * s;
    M.text(ctx, `${TOTAL} UTILITIES, RAILWAYS AND POWER PRODUCERS BUILD WITH PCI`, x, yT + 96 * k + (1 - s) * 14 * k,
      M.font(28 * k, 500, 'UI'), SOFT, 'left', 28 * k * .1);
    // the four sectors, one per half-beat, as a quiet index
    SECTORS.forEach((sec, i) => {
      const a = E.outCubic(prog(u, 101.3 + i * .3, 101.8 + i * .3));
      ctx.globalAlpha = (1 - out) * a;
      const sx = x + i * 420 * k, sy = yT + 196 * k + (1 - a) * 12 * k;
      M.text(ctx, `0${i + 1}`, sx, sy, M.font(26 * k, 700, 'Display'), ORANGE, 'left', 0);
      M.text(ctx, sec.name, sx + 44 * k, sy, M.font(21 * k, 600, 'UI'), WHITE, 'left', 21 * k * .14);
      M.text(ctx, `${sec.clients.length} CLIENTS`, sx + 44 * k, sy + 32 * k, M.font(18 * k, 500, 'UI'), SOFT, 'left', 18 * k * .14);
    });
  });
  ctx.restore();
}

// The header over the screens: the sector and its line at the left, rising in on the screen's downbeat; at the right
// the screen number, four bars that fill as the chapter goes on, and the screen's count.
function header(ctx, u) {
  const a = E.outCubic(prog(u, SCREENS[0].b0 - .6, SCREENS[0].b0)) * (1 - E.inCubic(prog(u, WALL - 1, WALL - .4)));
  if (a <= 0) return;
  const y = HEAD_Y * k;
  ctx.save(); ctx.globalAlpha = a;
  ctx.fillStyle = ORANGE; ctx.fillRect(MX, y - 74 * k, 5 * k, 120 * k);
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
      M.text(ctx, sec.line, MX + 26 * k, y + 56 * k + (1 - la) * 10 * k - outQ * 20 * k, M.font(21 * k, 500, 'UI'), SOFT, 'left', 21 * k * .14);
      ctx.restore();
    });
  });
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

// One client's card: it stands up out of the floor's light (foreshortened, lying back), settles with a little
// spring, breathes while it holds, and lifts away a beat before the next screen.
function clientCard(ctx, c, u) {
  const t0 = inAt(c), x0 = outAt(c);
  if (u < t0 - .05 || u > x0 + .55) return;
  const p = M.springU(u, t0, { stiffness: 170, damping: 19 });
  const q = E.inCubic(prog(u, x0, x0 + .5));
  const tilt = 1 - E.outCubic(prog(u, t0, t0 + .7));
  const breath = Math.sin((u - t0) * 1.1 + c.j * 1.3) * 2.5;
  const cx = c.x + c.w / 2, cy = c.y + c.h / 2 + (1 - p) * 90 + breath - q * 40;
  const sy = (1 - .45 * tilt) * (1 - .04 * q), sx = (.94 + .06 * p) * (1 - .04 * q);
  const a = E.outCubic(prog(u, t0, t0 + .35)) * (1 - q);
  const glow = M.bump(u, t0 + .45, .9) * (1 - q);
  if (glow > 0.01) {
    const gx = cx * k, gy = (c.y + c.h + 10) * k, gr = c.w * .7 * k;
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, gr);
    g.addColorStop(0, `rgba(253,139,1,${.28 * glow})`); g.addColorStop(1, 'rgba(253,139,1,0)');
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g;
    ctx.fillRect(gx - gr, gy - gr * .4, gr * 2, gr * .8); ctx.restore();
  }
  drawCard(ctx, S.card[c.file], cx, cy, sx, sy, a, .5 * tilt);
  const la = E.outCubic(prog(u, t0 + .35, t0 + .8)) * (1 - E.inCubic(prog(u, x0 - .1, x0 + .3)));
  if (la > 0) {
    ctx.save(); ctx.globalAlpha = la;
    shadowed(ctx, () => {
      const ly = c.y + c.h + 44 + (1 - la) * 10 + breath;
      const fit = Math.min(GRID[c.size].name * k, M.fitSize(ctx, c.name, 700, 'Display', (c.w + 20) * k, 400));
      M.text(ctx, c.name, cx * k, ly * k, M.font(fit, 700, 'Display'), WHITE, 'center', 0);
    });
    ctx.restore();
  }
}

// The wall (b140-148): all 34 cards around the PCI card; the camera pulls back from the PCI card as they land, a wave
// runs across, then the wall releases from the centre outward, each card lifting toward the lens and away, and the
// chapter dips into the night Earth of Reach.
function wall(ctx, u) {
  if (u < WALL - .7 || u > T1 + .1) return;
  const pull = E.inOutCubic(prog(u, WALL - .6, WALL + 1.6));
  const [pcx, pcy] = wallXY(CENTER).map((v, i) => v + (i ? WC.h : WC.w) / 2);
  const z = 3.1 * (1 / 3.1) ** pull * (1.06 ** prog(u, WALL + 1.6, T1));   // log-space dolly, then a slow drift in
  const fx = lerp(pcx, 960, pull), fy = lerp(pcy, 560, pull);
  const release = (d) => E.inCubic(prog(u, RELEASE + d * .16, RELEASE + d * .16 + .7));
  ctx.save();
  ctx.translate(960 * k, 540 * k); ctx.scale(z, z); ctx.translate(-fx * k, -fy * k);
  const cells = [...ALL.map((c) => ({ c, n: wallSlot(c.idx) })), { c: null, n: CENTER }];
  cells.forEach(({ c, n }) => {
    const { col, row } = wallCell(n);
    const d = Math.hypot(col - 3, (row - 2) * 1.3);
    const t0 = WALL - .4 + d * .2;
    const p = c ? M.springU(u, t0, { stiffness: 230, damping: 16 }) : 1;
    const r = release(c ? d : 4.6);                 // the PCI card lets go last
    const a = (c ? E.outCubic(prog(u, t0, t0 + .3)) : E.outCubic(prog(u, WALL - .7, WALL - .4))) * (1 - r);
    const wave = M.bump(u, WALL + 2.5 + col * .32 + row * .12, .7);
    const [x, y] = wallXY(n);
    const s = (.6 + .4 * p) * (1 + .07 * wave) * (1 + .35 * r);
    // released cards drift outward from the centre as they lift
    const ox = (col - 3) * 40 * r, oy = (row - 2) * 30 * r;
    drawCard(ctx, c ? S.wall[c.file] : S.wall.pci, x + WC.w / 2 + ox, y + WC.h / 2 + oy, s, s, a);
  });
  ctx.restore();
  const ta = E.outCubic(prog(u, WALL + 1, WALL + 1.6)) * (1 - E.inCubic(prog(u, RELEASE - .4, RELEASE + .3)));
  if (ta > 0) {
    ctx.save(); ctx.globalAlpha = ta;
    shadowed(ctx, () => {
      M.text(ctx, 'TRUSTED BY', W / 2, 160 * k, M.font(22 * k, 600, 'UI'), LABEL, 'center', 22 * k * .3);
      M.text(ctx, `${TOTAL} CLIENTS ACROSS INDIA AND ABROAD`, W / 2, 222 * k + (1 - ta) * 10 * k, M.font(52 * k, 700, 'Display'), WHITE, 'center', 0);
    });
    ctx.restore();
  }
}

// The chapter's dips: the film's act changes ease briefly through the navy (the 3-D grade does this for the shots on
// either side; the studio renders through its own finish, so its half of each dip is drawn here).
function dips(ctx, t) {
  const t0 = T0 * BEAT, t1 = T1 * BEAT;
  if (t < t0 || t >= t1) return;
  const f = .85 * Math.max(1 - E.inOutSine(clamp((t - t0) / .3)), 1 - E.inOutSine(clamp((t1 - t) / .3)));
  if (f > 0) { ctx.fillStyle = `rgba(5,16,27,${f})`; ctx.fillRect(0, 0, W, H); }
}

// ------------------------------------------------------------------ the chapter

export async function initClients() {
  await Promise.all(ALL.map(async (c) => { S.logo[c.file] = await loadImg(`../pci-clients/assets/logos/client-${c.file}.png`); }));
  ALL.forEach((c) => {
    S.card[c.file] = bakeCard(S.logo[c.file], c.w, c.h, { tag: c.sub || SECTORS[c.si].tag });
    S.wall[c.file] = bakeCard(S.logo[c.file], WC.w, WC.h, { shadow: .45 });
  });
  const pci = await loadImg('../pci-clients/assets/brand/pci-logo.svg');
  const pv = document.createElement('canvas'); pv.width = Math.round(1650 * k); pv.height = Math.round(1070 * k);
  pv.getContext('2d').drawImage(pci, 0, 0, pv.width, pv.height);
  S.wall.pci = bakeCard(pv, WC.w, WC.h, { shadow: .45 });
}

export function drawClients(ctx, t) {
  const u = t / BEAT;
  if (u < T0 - .1 || u > T1 + .1) return;
  // a light navy veil over the studio, deeper behind the wall
  if (u >= T0 && u < T1) {
    ctx.fillStyle = `rgba(8,20,33,${.12 + .3 * E.inOutSine(prog(u, WALL - .8, WALL + .4)) + .14 * E.inOutSine(prog(u, T0, T0 + .6)) * (1 - E.inOutSine(prog(u, 103, 104)))})`;
    ctx.fillRect(0, 0, W, H);
  }
  title(ctx, u);
  header(ctx, u);
  for (const c of ALL) clientCard(ctx, c, u);
  wall(ctx, u);
  dips(ctx, t);
}

// Every accent of the chapter (beats), voiced by sfx.mjs.
export const CLIENT_HITS = [
  [T0, 'trusted by', 'thud', { pitch: 62, to: 40, gain: .3 }],
  [100.4, 'OUR CLIENTS rises', 'whoosh', { len: 1.1, from: 220, to: 1500, gain: .12 }],
  ...SECTORS.map((_, i) => [101.3 + i * .3, `sector ${i + 1}`, 'tick', { gain: .08, pitch: 1300 + i * 150 }]),
  ...SCREENS.flatMap((sc, scr) => [
    [sc.b0 - .6, `screen ${scr + 1} comes in`, 'whoosh', { len: .9, from: 260, to: 2200, gain: .11, pan: -.2 }],
    [sc.b0, `screen ${scr + 1}`, 'thud', { pitch: 62, to: 40, gain: .22 }],
  ]),
  ...ALL.map((c) => [inAt(c) + .32, `${c.name} lands`, 'tick', { gain: .04, pitch: 1500 + c.col * 120 - c.row * 200, pan: (c.x + c.w / 2 - 960) / 960 * .6 }]),
  ...SCREENS.slice(1).map((sc, i) => [sc.b0 - .92, `screen ${i + 1} lifts away`, 'whoosh', { len: .7, from: 1600, to: 300, gain: .06, pan: .25 }]),
  [WALL, 'the wall', 'impact', { gain: .4 }],
  [WALL + 2.5, 'the wave', 'whoosh', { len: 2.4, from: 300, to: 2400, gain: .12 }],
];
