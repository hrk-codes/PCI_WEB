// PCI Cables: "Where our conductors work" (docs/shotlist.md). 40 s, 16:9, 90 bpm.
// Real stock footage (Pexels, Mixkit; assets/CREDITS.md) of the places PCI's conductors and cables go: EHV lines,
// HTLS corridors, substations, renewable parks, electrified railways, the cable network under a city's streets and
// the aerial bunched cable along an Indian street. The current is light on the real wires: tools/wires.py finds the
// cables in every frame (thin dark lines against the sky) and `current` lights exactly those pixels with a moving
// field, so the energy can only ever run where a cable is. Callouts ride tracked anchors (tools/track.py). Every
// product and figure comes from the site's content/ files.
import * as M from './lib/motion.js';

const { W, H, E, clamp, prog, lerp } = M;
const k = H / 1080;
const MX = Math.round(W * .06);
const ORANGE = '#fd8b01', LABEL = '#ffa94a', WHITE = '#f4f6f8', SOFT = 'rgba(232,238,244,.8)';
const BEAT = 60 / 90;
const B = (b) => b * BEAT;

// ------------------------------------------------------------------ the cut (beats)
const SLOTS = [
  { name: 'open', b: 0, n: 6, zoom: .07 },       // towers marching away at dusk: current runs down the real wires
  { name: 'line', b: 6, n: 7, zoom: .05 },       // an EHV tower: phase conductors, insulators, earth wire
  { name: 'kv', b: 13, n: 4, zoom: .06 },        // three conductors against the sky: 800 kV
  { name: 'htls', b: 17, n: 4, zoom: .05 },      // a double-circuit tower over the forest
  { name: 'yard', b: 21, n: 3, zoom: .05 },      // a switchyard from the air
  { name: 'bay', b: 24, n: 3, zoom: -.05 },      // a breaker bay, rising
  { name: 'wind', b: 27, n: 2, zoom: .04 },      // wind and solar in the desert
  { name: 'solar', b: 29, n: 2, zoom: .05 },     // a solar park
  { name: 'rail', b: 31, n: 3.5, zoom: .04 },    // a train under the catenary
  { name: 'cat', b: 34.5, n: 3.5, zoom: .03 },   // the catenary and the track: buried earth conductor
  { name: 'grid', b: 38, n: 8, zoom: .04 },      // a city intersection from above: the cables under the streets
  { name: 'street', b: 46, n: 6, zoom: .04 },    // an Indian street: aerial bunched cable, service cables
  { name: 'dusk', b: 52, n: 8, zoom: .04 },      // a line at sunset: the end card
].map((s) => ({ ...s, t0: B(s.b), t1: B(s.b + s.n) }));
const DUR = B(60);
// Embedded in the exhibition film (RENDER_QUERY=embed=1, rendered 0 to b52): it runs between that film's 05 TRUSTED
// BY and 06 REACH, so its own chapters go unnumbered, there is no end card and no fade, and the exhibition film's
// chapter bar hands over at both ends.
const EMBED = new URLSearchParams(location.search).has('embed');
const EMBED_END = B(52);
const slotAt = (t) => SLOTS.find((s) => t >= s.t0 && t < s.t1) || SLOTS[SLOTS.length - 1];
const SLOT = Object.fromEntries(SLOTS.map((s) => [s.name, s]));

// The seven chapters, with what PCI makes for each (content/catalogue.json, content/page-copy.json).
const CHAPTERS = [
  { n: '01', name: 'TRANSMISSION', b0: 6, b1: 17, at: 'bl', show: [6, 13],
    product: 'ACSR  ·  AAAC  ·  AACSR  ·  AL-59  ·  ACAR', fact: 'OVERHEAD CONDUCTORS FOR LINES UP TO 800 kV' },
  { n: '02', name: 'HTLS CORRIDORS', b0: 17, b1: 21, at: 'bl',
    product: 'ACSS  ·  ACCC  ·  INVAR  ·  GAP  ·  TACSR', fact: 'MORE CURRENT ON EXISTING TRANSMISSION CORRIDORS' },
  { n: '03', name: 'SUBSTATIONS', b0: 21, b1: 27, at: 'bl',
    product: 'BARE STRANDED COPPER CONDUCTOR', fact: 'FOR SUBSTATIONS AND EARTHING' },
  { n: '04', name: 'RENEWABLES', b0: 27, b1: 31, at: 'bl',
    product: 'ECO PANTHER CONDUCTOR', fact: 'FIRST ORDER: A RENEWABLE ENERGY PROJECT IN MADHYA PRADESH' },
  { n: '05', name: 'RAILWAYS', b0: 31, b1: 38, at: 'bl', show: [31, 34.5],
    product: 'BURIED EARTH CONDUCTOR', fact: 'ALONG RAILWAY ELECTRIFICATION ROUTES  ·  SUPPLIER TO METRO RAILWAYS' },
  { n: '06', name: 'UNDERGROUND', b0: 38, b1: 46, at: 'tl', show: [38, 42.4],
    product: 'XLPE AND PVC POWER CABLES  ·  CONTROL CABLES', fact: 'POWER AND CONTROL CABLES UP TO 1.1 kV' },
  { n: '07', name: 'DISTRIBUTION', b0: 46, b1: 52, at: 'tl',
    product: 'AERIAL BUNCHED CABLE  ·  COVERED CONDUCTOR  ·  SERVICE CABLE', fact: 'COVERED CONDUCTORS UP TO 33 kV, ON TO EVERY SERVICE POINT' },
];

// ------------------------------------------------------------------ footage, tracks and wire masks
const S = { clip: null, clipSrc: null, mask: null, maskSrc: null, track: null, logo: null };
const frameOf = (s, t) => Math.max(0, Math.min(Math.floor((t - s.t0) * 60 + 1e-6), Math.round((s.t1 - s.t0) * 60) - 1));
// the slot's slow push (or pull), about the frame's centre; graphics pinned to the footage ride the same transform
const zoomOf = (s, t) => { const u = E.inOutSine(prog(t, s.t0, s.t1)); return 1 + (s.zoom > 0 ? s.zoom * u : -s.zoom * (1 - u)); };
const toScreen = (s, t, [x, y]) => { const z = zoomOf(s, t); return [W / 2 + (x * k - W / 2) * z, H / 2 + (y * k - H / 2) * z]; };
const trackAt = (name, t) => { const tr = S.track[name]; return tr[Math.min(frameOf(SLOT[name], t), tr.length - 1)]; };
// tracked anchor j of slot s at time t, on screen
const P = (name, j, t) => toScreen(SLOT[name], t, trackAt(name, t)[j]);
// how far anchor j has moved since the slot's first frame (layout px)
function D(name, j, t) { const a = S.track[name][0][j], b = trackAt(name, t)[j]; return [b[0] - a[0], b[1] - a[1]]; }
const path = (name, t, pts, j = 0) => { const [dx, dy] = D(name, j, t); return pts.map(([x, y]) => toScreen(SLOT[name], t, [x + dx, y + dy])); };
// the similarity (move, scale, turn) that best carries the slot's first-frame anchors to this frame's: for shots
// whose camera drifts, zooms or turns, so hand-placed graphics stay locked to the ground
function fit(name, t) {
  const A = S.track[name][0], Bf = trackAt(name, t), n = A.length;
  let ax = 0, ay = 0, bx = 0, by = 0;
  for (let i = 0; i < n; i++) { ax += A[i][0]; ay += A[i][1]; bx += Bf[i][0]; by += Bf[i][1]; }
  ax /= n; ay /= n; bx /= n; by /= n;
  let sa = 0, sb = 0, ss = 0;
  for (let i = 0; i < n; i++) {
    const px = A[i][0] - ax, py = A[i][1] - ay, qx = Bf[i][0] - bx, qy = Bf[i][1] - by;
    sa += px * qx + py * qy; sb += px * qy - py * qx; ss += px * px + py * py;
  }
  const a = ss > 1 ? sa / ss : 1, b = ss > 1 ? sb / ss : 0;
  return ([x, y]) => toScreen(SLOT[name], t, [bx + a * (x - ax) - b * (y - ay), by + b * (x - ax) + a * (y - ay)]);
}
const fitPts = (name, t, pts) => { const f = fit(name, t); return pts.map(f); };

// The current on the real cables. Each wire shot names how the energy travels: toward a vanishing point (radial,
// speed < 0 = inward, the way the line runs away from camera) or along a direction (linear).
const WIRES = {
  open:   { from: .3, kind: 'radial', p: [990, 820], R: 1500, bands: 6, speed: -.32, gain: 1.15 },
  line:   { from: 6.1, kind: 'linear', a: [0, 400], b: [1500, 400], bands: 3, speed: .42, gain: 1 },
  kv:     { from: 13, kind: 'linear', a: [0, 700], b: [1920, 980], bands: 4, speed: .55, gain: 1.25 },
  rail:   { from: 31.1, kind: 'radial', p: [1450, 640], R: 1700, bands: 5, speed: -.34, gain: 1.1 },
  cat:    { from: 34.6, kind: 'radial', p: [1350, 720], R: 1700, bands: 5, speed: -.34, gain: 1.1 },
  street: { from: 46.2, kind: 'radial', p: [810, 400], R: 1500, bands: 5, speed: .3, gain: 1.2 },
};
function field(g, s, t, u, c) {
  let gr;
  if (c.kind === 'radial') { const [x, y] = toScreen(s, t, c.p); gr = g.createRadialGradient(x, y, 0, x, y, c.R * k); }
  else { const [x0, y0] = toScreen(s, t, c.a), [x1, y1] = toScreen(s, t, c.b); gr = g.createLinearGradient(x0, y0, x1, y1); }
  const phase = u * c.speed, N = c.bands * 28;
  for (let j = 0; j <= N; j++) {
    const r = j / N; let x = (r * c.bands - phase) % 1; if (x < 0) x += 1;
    const f = c.speed > 0 ? x ** 6 : (1 - x) ** 6;           // a sharp head, a tail behind it
    gr.addColorStop(r, `rgb(${Math.round(lerp(70, 255, f))},${Math.round(lerp(30, 214, f * f))},${Math.round(lerp(0, 160, f * f * f))})`);
  }
  return gr;
}
let G = null;
function current(ctx, s, t, u) {
  const c = WIRES[s.name];
  if (!c || !S.mask) return;
  const a = E.outCubic(prog(u, c.from, c.from + .8)) * (1 - E.inCubic(prog(u, s.b + s.n - .25, s.b + s.n)));
  if (a <= 0) return;
  if (!G) { G = document.createElement('canvas'); G.width = W; G.height = H; G.g = G.getContext('2d'); }
  const g = G.g;
  g.globalCompositeOperation = 'source-over'; g.fillStyle = '#000'; g.fillRect(0, 0, W, H);
  g.save(); M.zoomAbout(g, zoomOf(s, t), W / 2, H / 2); g.drawImage(S.mask, 0, 0, W, H); g.restore();
  g.globalCompositeOperation = 'multiply'; g.fillStyle = field(g, s, t, u, c); g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'source-over';
  ctx.save(); ctx.globalCompositeOperation = 'lighter';
  ctx.globalAlpha = a * c.gain * .9; ctx.filter = `blur(${7 * k}px)`; ctx.drawImage(G, 0, 0);
  ctx.filter = `blur(${2 * k}px)`; ctx.globalAlpha = a * c.gain; ctx.drawImage(G, 0, 0);
  ctx.filter = 'none'; ctx.globalAlpha = a * c.gain * .8; ctx.drawImage(G, 0, 0);
  ctx.restore();
}

// ------------------------------------------------------------------ type helpers
function shadowed(ctx, fn) {
  ctx.save();
  ctx.shadowColor = 'rgba(0,6,14,.75)'; ctx.shadowBlur = 18 * k; ctx.shadowOffsetY = 2 * k;
  fn(); ctx.restore();
}

function riseText(ctx, str, x, y, f, color, p0, u, { track = 0, stagger = .03, dur = .5 } = {}) {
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
// a line that types on left to right (clipped), sliding up a touch

// a line that types on left to right (clipped), sliding up a touch
function wipeText(ctx, str, x, y, f, color, p0, u, track = 0, align = 'left', dur = .5) {
  const q = E.outCubic(prog(u, p0, p0 + dur));
  if (q <= 0) return;
  ctx.font = f;
  const w = ctx.measureText(str).width + track * str.length;
  const x0 = align === 'left' ? x : align === 'right' ? x - w : x - w / 2;
  ctx.save();
  ctx.beginPath(); ctx.rect(x0 - 4 * k, y - 80 * k, (w + 8 * k) * q, 120 * k); ctx.clip();
  M.text(ctx, str, x, y + (1 - q) * 8 * k, f, color, align, track);
  ctx.restore();
}

// Current along a real conductor: a faint trace of the whole path plus bright pulses running along it.
function pulse(ctx, pts, u, { a = 1, speed = .45, count = 3, len = .22, width = 3, phase = 0, base = .18 } = {}) {
  if (a <= 0 || pts.length < 2) return;
  const segs = []; let L = 0;
  for (let i = 1; i < pts.length; i++) { const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); segs.push(d); L += d; }
  const at = (s) => {
    s = clamp(s, 0, L);
    for (let i = 0; i < segs.length; i++) {
      if (s <= segs[i] || i === segs.length - 1) { const f = segs[i] ? s / segs[i] : 0; return [lerp(pts[i][0], pts[i + 1][0], f), lerp(pts[i][1], pts[i + 1][1], f)]; }
      s -= segs[i];
    }
    return pts[pts.length - 1];
  };
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = `rgba(253,139,1,${base * a})`; ctx.lineWidth = width * k;
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke();
  for (let i = 0; i < count; i++) {
    const head = (((u * speed + phase + i / count) % 1) + 1) % 1 * (L * (1 + len)) ;
    const n = 14;
    for (let j = 0; j < n; j++) {
      const s0 = head - L * len * (j + 1) / n, s1 = head - L * len * j / n;
      if (s1 < 0 || s0 > L) continue;
      const [x0, y0] = at(s0), [x1, y1] = at(s1);
      const q = 1 - j / n;
      ctx.strokeStyle = `rgba(255,${150 + 90 * q},${40 + 140 * q * q},${a * q})`;
      ctx.lineWidth = width * k * (1 + 1.6 * q);
      ctx.beginPath(); ctx.moveTo(x0, y0); ctx.lineTo(x1, y1); ctx.stroke();
    }
  }
  ctx.restore();
}

// A callout pinned to a tracked point: a ring that lands on the point, a leader that draws out and turns
// horizontal, and the label typing on beside it. dir: +1 label to the right, -1 to the left.
function callout(ctx, [px, py], u, b0, b1, title, sub, { dir = 1, dx = 120, dy = -90, run = 60 } = {}) {
  const inn = prog(u, b0, b0 + .6), out = E.inCubic(prog(u, b1 - .35, b1));
  if (inn <= 0 || out >= 1) return;
  const a = 1 - out;
  ctx.save(); ctx.globalAlpha = a;
  // the ring
  const r = (9 + 22 * (1 - E.outCubic(prog(u, b0, b0 + .4)))) * k;
  ctx.strokeStyle = ORANGE; ctx.lineWidth = 2.5 * k;
  ctx.beginPath(); ctx.arc(px, py, r, 0, Math.PI * 2); ctx.stroke();
  ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.arc(px, py, 4 * k, 0, Math.PI * 2); ctx.fill();
  const ping = prog((u - b0) % 1.5, .1, 1.1);
  if (ping > 0 && ping < 1) { ctx.globalAlpha = a * (1 - ping) * .7; ctx.beginPath(); ctx.arc(px, py, (10 + 28 * ping) * k, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha = a; }
  // the leader
  const ex = px + dir * dx * k, ey = py + dy * k, hx = ex + dir * run * k;
  const q1 = E.outCubic(prog(u, b0 + .15, b0 + .45)), q2 = E.outCubic(prog(u, b0 + .4, b0 + .65));
  ctx.strokeStyle = 'rgba(244,246,248,.9)'; ctx.lineWidth = 1.6 * k;
  ctx.beginPath(); ctx.moveTo(px + (ex - px) * .12, py + (ey - py) * .12);
  ctx.lineTo(lerp(px + (ex - px) * .12, ex, q1), lerp(py + (ey - py) * .12, ey, q1));
  if (q2 > 0) ctx.lineTo(lerp(ex, hx, q2), ey);
  ctx.stroke();
  // the label
  const tx = hx + dir * 14 * k, align = dir > 0 ? 'left' : 'right';
  shadowed(ctx, () => {
    wipeText(ctx, title, tx, ey + 9 * k, M.font(27 * k, 700, 'Display'), WHITE, b0 + .5, u, 27 * k * .04, align, .45);
    if (sub) wipeText(ctx, sub, tx, ey + 40 * k, M.font(17 * k, 600, 'UI'), LABEL, b0 + .7, u, 17 * k * .14, align, .45);
  });
  ctx.restore();
}

// The chapter block: number, name rising, the PCI products in orange, the fact under them.
function chapterBlock(ctx, u) {
  for (const c of CHAPTERS) {
    const [s0, s1] = c.show || [c.b0, c.b1];
    if (u < s0 - .1 || u > s1) continue;
    const out = E.inCubic(prog(u, s1 - .45, s1 - .05));
    const top = c.at === 'tl';
    const x = MX, y = top ? 190 * k : H - MX - 92 * k;
    ctx.save(); ctx.globalAlpha = 1 - out;
    ctx.translate(0, -out * 14 * k);
    ctx.fillStyle = ORANGE; ctx.fillRect(x, y - 64 * k, 5 * k, 150 * k * E.outExpo(prog(u, s0, s0 + .5)));
    shadowed(ctx, () => {
      if (!EMBED) M.text(ctx, c.n, x + 24 * k, y - 34 * k, M.font(24 * k, 700, 'Display'), ORANGE, 'left', 0);
      M.text(ctx, 'WHERE PCI WORKS', x + (EMBED ? 24 : 64) * k, y - 34 * k, M.font(18 * k, 600, 'UI'), 'rgba(244,246,248,.75)', 'left', 18 * k * .3);
      riseText(ctx, c.name, x + 20 * k, y + 26 * k, M.font(62 * k, 700, 'Display'), WHITE, s0 + .1, u, { stagger: .025, dur: .45 });
      wipeText(ctx, c.product, x + 24 * k, y + 64 * k, M.font(22 * k, 700, 'UI'), LABEL, s0 + .45, u, 22 * k * .1);
      wipeText(ctx, c.fact, x + 24 * k, y + 94 * k, M.font(18 * k, 500, 'UI'), SOFT, s0 + .65, u, 18 * k * .12);
    });
    ctx.restore();
  }
}

// The chapter bar across the top (as in the exhibition film): seven segments, the live one filling in orange.
function chapterBar(ctx, u) {
  const vis = E.inOutCubic(prog(u, 5.4, 6.2)) * (1 - E.inOutCubic(EMBED ? prog(u, 50.6, 51.2) : prog(u, 51.4, 52)));
  if (vis <= 0) return;
  const y = MX * .62, x0 = MX, w = W - 2 * MX, gap = 14 * k;
  const total = 52 - 6;
  ctx.save(); ctx.globalAlpha = vis;
  let x = x0;
  for (const c of CHAPTERS) {
    const sw = (w - gap * (CHAPTERS.length - 1)) * (c.b1 - c.b0) / total;
    const live = u >= c.b0 && u < c.b1, done = u >= c.b1;
    ctx.fillStyle = 'rgba(232,238,244,.25)'; ctx.fillRect(x, y, sw, 2 * k);
    const f = done ? 1 : live ? prog(u, c.b0, c.b1) : 0;
    if (f > 0) { ctx.fillStyle = live ? ORANGE : 'rgba(253,139,1,.55)'; ctx.fillRect(x, y, sw * f, 2 * k); }
    const a = live ? 1 : .42;
    shadowed(ctx, () => {
      if (!EMBED) M.text(ctx, c.n, x, y - 12 * k, M.font(19 * k, 700, 'Display'), live ? ORANGE : `rgba(255,169,74,${a})`, 'left', 0);
      const name = c.name === 'HTLS CORRIDORS' ? 'HTLS' : c.name, nx = EMBED ? 0 : 30 * k;
      const f2 = Math.min(17 * k, M.fitSize(ctx, name, 500, 'UI', sw - 4 * k - nx, 400, .14));
      M.text(ctx, name, x + nx, y - 12 * k, M.font(f2, 500, 'UI'), `rgba(244,246,248,${a})`, 'left', f2 * .14);
    });
    x += sw + gap;
  }
  ctx.restore();
}

// The exhibition film's own chapter bar, drawn exactly as that film draws it (film.js chapterBar there), at that
// film's time tm: it leaves at the start of the embed (tm 111, just before REACH) and returns at the end (tm 111).
const HOST = [['01', 'ARRIVAL', 0, 12], ['02', 'THE MAKING', 12, 42], ['03', 'THE RANGE', 42, 63], ['04', 'PROOF', 63, 75],
  ['05', 'TRUSTED BY', 75, 111], ['06', 'REACH', 111, 118.5]];
function hostBar(ctx, tm, vis) {
  if (vis <= 0) return;
  const y = MX * .62, x0 = MX, w = W - 2 * MX, gap = 18 * k, total = 118.5;
  ctx.save(); ctx.globalAlpha = vis;
  let x = x0;
  for (const [n, name, t0, t1] of HOST) {
    const sw = (w - gap * (HOST.length - 1)) * (t1 - t0) / total;
    const live = tm >= t0 && tm < t1, done = tm >= t1;
    ctx.fillStyle = 'rgba(232,238,244,.22)'; ctx.fillRect(x, y, sw, 2 * k);
    const f = done ? 1 : live ? prog(tm, t0, t1) : 0;
    if (f > 0) { ctx.fillStyle = live ? ORANGE : 'rgba(253,139,1,.55)'; ctx.fillRect(x, y, sw * f, 2 * k); }
    const a = live ? 1 : .38;
    ctx.save(); ctx.shadowColor = 'rgba(0,6,14,.55)'; ctx.shadowBlur = 22 * k; ctx.shadowOffsetY = 2 * k;
    M.text(ctx, n, x, y - 14 * k, M.font(23 * k, 700, 'Display'), live ? ORANGE : `rgba(255,169,74,${a})`, 'left', 0);
    M.text(ctx, name, x + 38 * k, y - 14 * k, M.font(22 * k, 500, 'UI'), `rgba(244,246,248,${a})`, 'left', 19 * k * .16);
    ctx.restore();
    x += sw + gap;
  }
  ctx.restore();
}

// A scan of orange light across the frame on each chapter's downbeat (a line, not a flash).
function scan(ctx, u) {
  for (const c of CHAPTERS) {
    const q = prog(u, c.b0, c.b0 + .55);
    if (q <= 0 || q >= 1) continue;
    const x = lerp(-.1, 1.1, E.inOutSine(q)) * W;
    const g = ctx.createLinearGradient(x - 160 * k, 0, x + 20 * k, 0);
    g.addColorStop(0, 'rgba(253,139,1,0)'); g.addColorStop(.85, `rgba(253,139,1,${.22 * (1 - q)})`); g.addColorStop(1, 'rgba(255,220,170,0)');
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = g; ctx.fillRect(x - 160 * k, 0, 180 * k, H); ctx.restore();
    ctx.fillStyle = `rgba(255,190,110,${.7 * (1 - q)})`; ctx.fillRect(x, 0, 2 * k, H);
  }
}

// A conductor in section, built strand by strand: steel core, then each aluminium layer (ACSR 30/7 layout).
function crossSection(ctx, cx, cy, R, u, b0, b1, title, sub) {
  const a = E.outCubic(prog(u, b0, b0 + .4)) * (1 - E.inCubic(prog(u, b1 - .35, b1)));
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(cx, cy, R * .2, cx, cy, R * 1.5);
  g.addColorStop(0, 'rgba(6,16,26,.78)'); g.addColorStop(1, 'rgba(6,16,26,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(253,139,1,.8)'; ctx.lineWidth = 1.5 * k;
  ctx.beginPath(); ctx.arc(cx, cy, R * 1.08, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * E.outCubic(prog(u, b0, b0 + .8))); ctx.stroke();
  const d = R / 4.6;                                  // strand diameter: 1 + 6 steel, 12 + 18 aluminium
  const layers = [
    { n: 1, r: 0, steel: true }, { n: 6, r: d, steel: true },
    { n: 12, r: 2 * d, steel: false }, { n: 18, r: 3 * d, steel: false },
  ];
  let idx = 0;
  layers.forEach((L, li) => {
    for (let i = 0; i < L.n; i++, idx++) {
      const q = E.outBack(prog(u, b0 + .3 + li * .32 + i * .012, b0 + .55 + li * .32 + i * .012));
      if (q <= 0) continue;
      const ang = (i / L.n) * Math.PI * 2 + li * .2;
      const x = cx + Math.cos(ang) * L.r, y = cy + Math.sin(ang) * L.r;
      const rr = d * .49 * q;
      const sg = ctx.createRadialGradient(x - rr * .35, y - rr * .35, rr * .1, x, y, rr);
      if (L.steel) { sg.addColorStop(0, '#d9dde2'); sg.addColorStop(1, '#5b636c'); }
      else { sg.addColorStop(0, '#ffffff'); sg.addColorStop(.6, '#c9d0d8'); sg.addColorStop(1, '#7b8691'); }
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x, y, rr, 0, Math.PI * 2); ctx.fill();
    }
  });
  shadowed(ctx, () => {
    wipeText(ctx, title, cx, cy + R * 1.35 + 30 * k, M.font(22 * k, 700, 'Display'), WHITE, b0 + .9, u, 0, 'center');
    wipeText(ctx, sub, cx, cy + R * 1.35 + 58 * k, M.font(15 * k, 600, 'UI'), LABEL, b0 + 1.1, u, 15 * k * .14, 'center');
  });
  ctx.restore();
}

// HTLS: the same span at high temperature, a conventional conductor sagging toward the clearance line and an HTLS
// conductor holding its height.
function sagDiagram(ctx, x0, y0, w, h, u, b0, b1) {
  const a = E.outCubic(prog(u, b0, b0 + .4)) * (1 - E.inCubic(prog(u, b1 - .35, b1)));
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  M.rrect(ctx, x0, y0, w, h, 14 * k); ctx.fillStyle = 'rgba(6,16,26,.62)'; ctx.fill();
  const tx0 = x0 + 50 * k, tx1 = x0 + w - 50 * k, top = y0 + 70 * k, gnd = y0 + h - 46 * k;
  ctx.strokeStyle = 'rgba(244,246,248,.8)'; ctx.lineWidth = 2 * k;
  for (const tx of [tx0, tx1]) {                      // two towers
    ctx.beginPath(); ctx.moveTo(tx - 12 * k, gnd); ctx.lineTo(tx, top - 14 * k); ctx.lineTo(tx + 12 * k, gnd); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(tx - 22 * k, top); ctx.lineTo(tx + 22 * k, top); ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(244,246,248,.35)'; ctx.setLineDash([6 * k, 6 * k]);
  const clr = gnd - 36 * k;
  ctx.beginPath(); ctx.moveTo(x0 + 24 * k, clr); ctx.lineTo(x0 + w - 24 * k, clr); ctx.stroke(); ctx.setLineDash([]);
  const heat = E.inOutSine(prog(u, b0 + .5, b0 + 2.2));
  const span = (sag, color, width) => {
    ctx.strokeStyle = color; ctx.lineWidth = width * k; ctx.beginPath();
    for (let i = 0; i <= 40; i++) { const f = i / 40; const x = lerp(tx0, tx1, f); const y = top + sag * 4 * f * (1 - f); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.stroke();
  };
  const room = clr - top;
  span(room * (.55 + .42 * heat), 'rgba(160,172,186,.9)', 2.5);   // conventional, sagging as it heats
  span(room * (.55 + .06 * heat), ORANGE, 3.5);                   // HTLS, low sag
  shadowed(ctx, () => {
    M.text(ctx, 'AT HIGH TEMPERATURE', x0 + 24 * k, y0 + 34 * k, M.font(15 * k, 600, 'UI'), 'rgba(244,246,248,.8)', 'left', 15 * k * .16);
    const mid = (x0 + x0 + w) / 2;
    M.text(ctx, 'HTLS: LOW SAG', mid, top + room * .61 - 12 * k, M.font(16 * k, 700, 'UI'), ORANGE, 'center', 16 * k * .1);
    ctx.globalAlpha = a * heat;
    M.text(ctx, 'CONVENTIONAL', mid, top + room * (.55 + .42 * heat) + 26 * k, M.font(15 * k, 600, 'UI'), 'rgba(200,210,222,.95)', 'center', 15 * k * .12);
    ctx.globalAlpha = a;
    M.text(ctx, 'GROUND CLEARANCE', x0 + w - 24 * k, clr - 8 * k, M.font(12 * k, 600, 'UI'), 'rgba(244,246,248,.55)', 'right', 12 * k * .14);
  });
  ctx.restore();
}

// The 800 kV card over the conductors themselves, the current running on them.
function kv(ctx, u) {
  if (u < 13 || u > 17) return;
  const a = E.outCubic(prog(u, 13.1, 13.5)) * (1 - E.inCubic(prog(u, 16.5, 16.95)));
  ctx.save();
  const g = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * .55);
  g.addColorStop(0, `rgba(4,12,22,${.5 * a})`); g.addColorStop(1, `rgba(4,12,22,${.12 * a})`);
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a;
  const n = Math.round(800 * E.outExpo(prog(u, 13.3, 14.8)));
  const f = M.font(250 * k, 700, 'Display');
  shadowed(ctx, () => {
    M.text(ctx, 'CONDUCTORS FOR LINES UP TO', W / 2, H / 2 - 150 * k, M.font(30 * k, 600, 'UI'), LABEL, 'center', 30 * k * .3);
    ctx.font = f; const nw = ctx.measureText('800').width;
    M.text(ctx, String(n), W / 2 + nw / 2 - 60 * k, H / 2 + 80 * k, f, WHITE, 'right', 0);
    M.text(ctx, 'kV', W / 2 + nw / 2 - 40 * k, H / 2 + 80 * k, M.font(110 * k, 700, 'Display'), ORANGE, 'left', 0);
    wipeText(ctx, 'PCI OVERHEAD CONDUCTORS  ·  MADE IN DANKUNI, WEST BENGAL', W / 2, H / 2 + 150 * k, M.font(22 * k, 600, 'UI'), SOFT, 14.6, u, 22 * k * .16, 'center');
  });
  ctx.restore();
}

// ------------------------------------------------------------------ polylines
function plen(pts) { let L = 0; for (let i = 1; i < pts.length; i++) L += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]); return L; }
function trim(pts, f) {                                // the polyline up to fraction f of its length
  if (f >= 1) return pts;
  let left = plen(pts) * Math.max(0, f); const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    const d = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    if (left >= d) { out.push(pts[i]); left -= d; continue; }
    const q = d ? left / d : 0; out.push([lerp(pts[i - 1][0], pts[i][0], q), lerp(pts[i - 1][1], pts[i][1], q)]); break;
  }
  return out;
}
function stroke(ctx, pts, color, w, dash) {
  if (pts.length < 2) return;
  ctx.strokeStyle = color; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.setLineDash(dash || []);
  ctx.beginPath(); pts.forEach(([x, y], i) => (i ? ctx.lineTo(x, y) : ctx.moveTo(x, y))); ctx.stroke(); ctx.setLineDash([]);
}
const offset = ([a, b], d) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / L * d, ny = (b[0] - a[0]) / L * d; return [[a[0] + nx, a[1] + ny], [b[0] + nx, b[1] + ny]]; };

// ------------------------------------------------------------------ 06 underground: the cables under the streets
// Laid out on the intersection's first frame (1920 layout): the main road runs y 447-567, the cross street x 900-1020,
// a side street x 727-867 below the main road, another x 1467-1587 above it. LT cables run in trenches under the
// pavements, with a service connection into each building, a road-crossing duct, a feeder pillar on the corner and
// a buried earth conductor alongside.
const TRUNKS = [
  { pts: [[0, 578], [1920, 578]], d: 0 },
  { pts: [[1036, 0], [1036, 1080]], d: .18 },
  { pts: [[1604, 0], [1604, 578]], d: .4 },
  { pts: [[880, 578], [902, 1080]], d: .3 },
];
const STUBS = [[300, 578, 300, 652], [560, 578, 560, 652], [1250, 578, 1250, 652], [1036, 250, 1084, 250],
  [1036, 830, 1084, 830], [1604, 210, 1656, 210], [880, 760, 840, 760]];
const DUCT = [[420, 578], [420, 438]];
const BEC = [[[0, 598], [1016, 598]], [[1056, 598], [1920, 598]], [[1056, 600], [1056, 1080]]];
function underground(ctx, u, t) {
  if (u < 38.5 || u >= 46) return;
  const q = E.inOutCubic(prog(u, 38.7, 39.9));
  if (q <= 0) return;
  const F = fit('grid', t), y = q * H;
  ctx.save();
  ctx.beginPath(); ctx.rect(0, 0, W, y); ctx.clip();
  // X-ray: the street goes dark and technical, the buildings stay as ghosts
  ctx.fillStyle = 'rgba(3,10,20,.74)'; ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(140,180,220,.07)'; ctx.lineWidth = 1 * k;
  for (let gx = 0; gx <= 1920; gx += 60) { const a = F([gx, 0]), b = F([gx, 1080]); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
  for (let gy = 0; gy <= 1080; gy += 60) { const a = F([0, gy]), b = F([1920, gy]); ctx.beginPath(); ctx.moveTo(...a); ctx.lineTo(...b); ctx.stroke(); }
  // trenches, each with three cables, drawing on along the route
  for (const tr of TRUNKS) {
    const p = E.inOutSine(prog(u, 39.1 + tr.d * 2, 40.5 + tr.d * 2));
    if (p <= 0) continue;
    const seg = trim(tr.pts.map(F), p);
    stroke(ctx, seg, 'rgba(214,176,120,.16)', 30 * k);
    stroke(ctx, offset(seg.length > 1 ? [seg[0], seg[seg.length - 1]] : seg, 15 * k), 'rgba(253,139,1,.35)', 1.2 * k, [8 * k, 6 * k]);
    stroke(ctx, offset([seg[0], seg[seg.length - 1]], -15 * k), 'rgba(253,139,1,.35)', 1.2 * k, [8 * k, 6 * k]);
    for (const d of [-7, 0, 7]) {
      const c = offset([seg[0], seg[seg.length - 1]], d * k);
      stroke(ctx, c, '#1c2127', 5.5 * k); stroke(ctx, offset(c, -1.2 * k), 'rgba(170,182,194,.55)', 1.3 * k);
    }
    pulse(ctx, seg, u, { a: p, speed: .55, count: 2, len: .16, width: 3, phase: tr.d, base: .12 });
  }
  // the buried earth conductor beside the trenches
  const bp = E.inOutSine(prog(u, 39.8, 41.2));
  for (const b of BEC) stroke(ctx, trim(b.map(F), bp), 'rgba(210,218,226,.75)', 1.8 * k, [10 * k, 7 * k]);
  // service connections and the road-crossing duct
  STUBS.forEach(([x0, y0, x1, y1], i) => {
    const p = E.outCubic(prog(u, 40.3 + i * .08, 40.7 + i * .08));
    if (p <= 0) return;
    const a = F([x0, y0]), b = F([x1, y1]);
    stroke(ctx, [a, [lerp(a[0], b[0], p), lerp(a[1], b[1], p)]], 'rgba(255,169,74,.95)', 3 * k);
    ctx.strokeStyle = ORANGE; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.arc(a[0], a[1], 6 * k * p, 0, Math.PI * 2); ctx.stroke();
    if (p >= 1) { ctx.fillStyle = WHITE; ctx.fillRect(b[0] - 4 * k, b[1] - 4 * k, 8 * k, 8 * k); }
  });
  const dp = E.outCubic(prog(u, 40.6, 41.1));
  if (dp > 0) stroke(ctx, trim(DUCT.map(F), dp), 'rgba(255,169,74,.9)', 3 * k, [9 * k, 7 * k]);
  // the feeder pillar on the corner
  const fp = E.outBack(prog(u, 40.8, 41.2));
  if (fp > 0) {
    const [px, py] = F([1076, 618]);
    ctx.save(); ctx.translate(px, py); ctx.scale(fp, fp);
    ctx.fillStyle = 'rgba(20,28,38,.95)'; ctx.fillRect(-20 * k, -13 * k, 40 * k, 26 * k);
    ctx.strokeStyle = ORANGE; ctx.lineWidth = 2 * k; ctx.strokeRect(-20 * k, -13 * k, 40 * k, 26 * k);
    ctx.restore();
  }
  ctx.restore();
  // the scan line
  if (q < 1) {
    const g = ctx.createLinearGradient(0, y - 60 * k, 0, y);
    g.addColorStop(0, 'rgba(253,139,1,0)'); g.addColorStop(1, 'rgba(253,139,1,.28)');
    ctx.fillStyle = g; ctx.fillRect(0, y - 60 * k, W, 60 * k);
    ctx.fillStyle = 'rgba(255,200,130,.95)'; ctx.fillRect(0, y - 1.5 * k, W, 3 * k);
  }
  shadowed(ctx, () => {
    wipeText(ctx, 'BENEATH THE STREETS', MX + 24 * k, 400 * k, M.font(22 * k, 700, 'UI'), WHITE, 39.6, u, 22 * k * .2);
  });
  callout(ctx, F([470, 578]), u, 40.3, 42.5, 'LT XLPE POWER CABLE', 'UNDER THE PAVEMENT  ·  UP TO 1.1 kV', { dir: 1, dx: 90, dy: 130, run: 50 });
  callout(ctx, F([1250, 652]), u, 40.9, 42.5, 'SERVICE CONNECTION', 'A CABLE INTO EVERY BUILDING', { dir: 1, dx: 100, dy: 110, run: 50 });
  callout(ctx, F([1720, 598]), u, 41.3, 42.5, 'BURIED EARTH CONDUCTOR', 'RUNS WITH THE NETWORK', { dir: -1, dx: 60, dy: -130, run: 40 });
  steppedCable(ctx, u, 42.4, 46);
}

// An LT XLPE armoured cable, stripped back in steps: PVC outer sheath, steel armour, inner sheath, XLPE insulation,
// the aluminium conductor. Each step peels back in turn.
function cyl(ctx, x0, x1, cy, r, c0, c1, c2) {
  if (x1 <= x0) return;
  const g = ctx.createLinearGradient(0, cy - r, 0, cy + r);
  g.addColorStop(0, c0); g.addColorStop(.32, c1); g.addColorStop(.55, c2); g.addColorStop(1, c0);
  ctx.fillStyle = g; ctx.fillRect(x0, cy - r, x1 - x0, 2 * r);
  ctx.beginPath(); ctx.ellipse(x1, cy, r * .3, r, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 1 * k; ctx.stroke();
}
function steppedCable(ctx, u, b0, b1) {
  const a = E.outCubic(prog(u, b0, b0 + .4)) * (1 - E.inCubic(prog(u, b1 - .3, b1)));
  if (a <= 0) return;
  const px = 930 * k, py = 650 * k, pw = 930 * k, ph = 370 * k;
  ctx.save(); ctx.globalAlpha = a; ctx.translate((1 - E.outCubic(prog(u, b0, b0 + .5))) * 60 * k, 0);
  M.rrect(ctx, px, py, pw, ph, 16 * k); ctx.fillStyle = 'rgba(5,13,23,.86)'; ctx.fill();
  ctx.strokeStyle = 'rgba(253,139,1,.5)'; ctx.lineWidth = 1.2 * k; ctx.stroke();
  shadowed(ctx, () => {
    M.text(ctx, 'LT XLPE ARMOURED POWER CABLE', px + 34 * k, py + 48 * k, M.font(26 * k, 700, 'Display'), WHITE, 'left', 0);
    M.text(ctx, 'UP TO 1.1 kV  ·  LAID DIRECT IN THE GROUND OR IN DUCTS', px + 34 * k, py + 76 * k, M.font(15 * k, 600, 'UI'), LABEL, 'left', 15 * k * .14);
  });
  const cy = py + 220 * k, R = 44 * k, x0 = px + 40 * k;
  const ends = [x0 + 330 * k, x0 + 470 * k, x0 + 580 * k, x0 + 700 * k, x0 + 850 * k];   // sheath, armour, inner, XLPE, conductor
  const peel = (i) => E.inOutCubic(prog(u, b0 + .3 + i * .3, b0 + .7 + i * .3));
  const e = ends.map((x, i) => (i ? lerp(ends[0], x, peel(i - 1)) : x));
  // innermost first, each outer layer drawn over it
  cyl(ctx, x0, e[4], cy, R * .46, '#5d6873', '#f2f5f8', '#aab4be');                       // aluminium conductor
  if (e[4] > e[3]) {                                                                     // its strands, laid helically
    ctx.save(); ctx.beginPath(); ctx.rect(e[3], cy - R * .46, e[4] - e[3], R * .92); ctx.clip();
    ctx.strokeStyle = 'rgba(70,80,92,.55)'; ctx.lineWidth = 1.2 * k;
    for (let x = e[3] - 40 * k; x < e[4] + 40 * k; x += 9 * k) { ctx.beginPath(); ctx.moveTo(x, cy - R * .46); ctx.lineTo(x + 16 * k, cy + R * .46); ctx.stroke(); }
    ctx.restore();
  }
  cyl(ctx, x0, e[3], cy, R * .64, '#b9c0c6', '#fbfcfd', '#e3e8ec');                       // XLPE insulation
  cyl(ctx, x0, e[2], cy, R * .76, '#1d2228', '#59616b', '#3a4149');                       // inner sheath
  cyl(ctx, x0, e[1], cy, R * .88, '#6c757e', '#e1e6ea', '#a3acb5');                       // steel armour
  if (e[1] > e[0]) {
    ctx.save(); ctx.beginPath(); ctx.rect(e[0], cy - R * .88, e[1] - e[0], R * 1.76); ctx.clip();
    ctx.strokeStyle = 'rgba(40,46,54,.6)'; ctx.lineWidth = 1.4 * k;
    for (let x = e[0] - 40 * k; x < e[1] + 40 * k; x += 7 * k) { ctx.beginPath(); ctx.moveTo(x, cy - R * .88); ctx.lineTo(x + 22 * k, cy + R * .88); ctx.stroke(); }
    ctx.restore();
  }
  cyl(ctx, x0, e[0], cy, R, '#0d1014', '#4a525c', '#262b31');                             // PVC outer sheath
  // labels, alternating above and below, each arriving with its step
  const L = [['PVC OUTER SHEATH', (x0 + ends[0]) / 2, -1, 0], ['STEEL ARMOUR', (ends[0] + ends[1]) / 2, 1, 1],
    ['INNER SHEATH', (ends[1] + ends[2]) / 2, -1, 2], ['XLPE INSULATION', (ends[2] + ends[3]) / 2, 1, 3],
    ['ALUMINIUM CONDUCTOR', (ends[3] + ends[4]) / 2, -1, 4]];
  for (const [txt, x, side, i] of L) {
    const q = E.outCubic(prog(u, b0 + .55 + Math.max(0, i - 1) * .3 + (i ? .3 : 0), b0 + .9 + Math.max(0, i - 1) * .3 + (i ? .3 : 0)));
    if (q <= 0) continue;
    const y0 = cy + side * R * 1.05, y1 = cy + side * (R + 46 * k);
    ctx.strokeStyle = `rgba(244,246,248,${.8 * q})`; ctx.lineWidth = 1.2 * k;
    ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x, lerp(y0, y1, q)); ctx.stroke();
    ctx.fillStyle = ORANGE; ctx.beginPath(); ctx.arc(x, cy + side * R * .5, 3.5 * k * q, 0, Math.PI * 2); ctx.fill();
    ctx.globalAlpha = a * q;
    M.text(ctx, txt, x, y1 + (side > 0 ? 20 * k : -10 * k), M.font(15 * k, 700, 'UI'), WHITE, 'center', 15 * k * .1);
    ctx.globalAlpha = a;
  }
  ctx.restore();
}

// ------------------------------------------------------------------ 07 distribution: the street
// Aerial bunched cable in section: three XLPE-insulated aluminium phase cores laid round an insulated messenger
// (the neutral that carries the bundle), with a smaller street-lighting core.
function abcSection(ctx, cx, cy, R, u, b0, b1) {
  const a = E.outCubic(prog(u, b0, b0 + .4)) * (1 - E.inCubic(prog(u, b1 - .3, b1)));
  if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a;
  const g = ctx.createRadialGradient(cx, cy, R * .2, cx, cy, R * 1.6);
  g.addColorStop(0, 'rgba(6,16,26,.85)'); g.addColorStop(1, 'rgba(6,16,26,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx, cy, R * 1.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(253,139,1,.8)'; ctx.lineWidth = 1.5 * k;
  ctx.beginPath(); ctx.arc(cx, cy, R * 1.18, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * E.outCubic(prog(u, b0, b0 + .8))); ctx.stroke();
  const core = (x, y, r, q, ins) => {
    if (q <= 0) return;
    ctx.fillStyle = ins; ctx.beginPath(); ctx.arc(x, y, r * q, 0, Math.PI * 2); ctx.fill();
    const d = r * .58 / 3;
    [[0, 0]].concat(Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3) * d * 2, Math.sin(i * Math.PI / 3) * d * 2])).forEach(([ox, oy]) => {
      const sg = ctx.createRadialGradient(x + ox - d * .3, y + oy - d * .3, d * .1, x + ox, y + oy, d);
      sg.addColorStop(0, '#ffffff'); sg.addColorStop(1, '#8d98a3');
      ctx.fillStyle = sg; ctx.beginPath(); ctx.arc(x + ox, y + oy, d * .95 * q, 0, Math.PI * 2); ctx.fill();
    });
  };
  core(cx, cy, R * .36, E.outBack(prog(u, b0 + .25, b0 + .6)), '#15191e');                   // the messenger
  [-90, 30, 150].forEach((deg, i) => core(cx + Math.cos(deg * Math.PI / 180) * R * .7, cy + Math.sin(deg * Math.PI / 180) * R * .7, R * .32,
    E.outBack(prog(u, b0 + .45 + i * .12, b0 + .8 + i * .12)), '#0f1216'));                     // three phase cores
  core(cx + Math.cos(Math.PI / 2) * R * .62, cy + Math.sin(Math.PI / 2) * R * .62, R * .2, E.outBack(prog(u, b0 + .85, b0 + 1.1)), '#0f1216');
  shadowed(ctx, () => {
    wipeText(ctx, 'AERIAL BUNCHED CABLE', cx, cy + R * 1.45 + 28 * k, M.font(22 * k, 700, 'Display'), WHITE, b0 + .9, u, 0, 'center');
    wipeText(ctx, '3 PHASE CORES  ·  MESSENGER  ·  STREET-LIGHT CORE', cx, cy + R * 1.45 + 56 * k, M.font(14 * k, 600, 'UI'), LABEL, b0 + 1.1, u, 14 * k * .14, 'center');
  });
  ctx.restore();
}
// The network from substation to the home, lighting node by node as the current reaches it.
// A leader from the real cable to its cross-section: a ring on the cable, a line that draws to the section's rim.
function tether(ctx, [px, py], [cx, cy], r, u, b0, b1) {
  const a = 1 - E.inCubic(prog(u, b1 - .3, b1)), q = E.outCubic(prog(u, b0, b0 + .5));
  if (q <= 0 || a <= 0) return;
  const ang = Math.atan2(py - cy, px - cx), ex = cx + Math.cos(ang) * r, ey = cy + Math.sin(ang) * r;
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = ORANGE; ctx.lineWidth = 2.5 * k;
  ctx.beginPath(); ctx.arc(px, py, (9 + 20 * (1 - E.outCubic(prog(u, b0, b0 + .4)))) * k, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(244,246,248,.9)'; ctx.lineWidth = 1.6 * k; ctx.setLineDash([6 * k, 5 * k]);
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(lerp(px, ex, q), lerp(py, ey, q)); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
}
const CHAIN = ['SUBSTATION', '33 kV COVERED CONDUCTOR', 'TRANSFORMER', 'LT AERIAL BUNCHED CABLE', 'SERVICE CABLE', 'HOME'];
function chain(ctx, u, b0, b1) {
  const a = E.outCubic(prog(u, b0, b0 + .3)) * (1 - E.inCubic(prog(u, b1 - .3, b1)));
  if (a <= 0) return;
  const x0 = MX + 20 * k, x1 = W - MX - 20 * k, y = 968 * k, n = CHAIN.length;
  const q = E.inOutSine(prog(u, b0 + .1, b0 + 1.6));
  ctx.save(); ctx.globalAlpha = a;
  ctx.strokeStyle = 'rgba(244,246,248,.3)'; ctx.lineWidth = 2 * k;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  ctx.strokeStyle = ORANGE; ctx.lineWidth = 2.5 * k;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(lerp(x0, x1, q), y); ctx.stroke();
  pulse(ctx, [[x0, y], [x1, y]], u, { a: q, speed: .5, count: 1, len: .25, width: 2.5, base: 0 });
  CHAIN.forEach((name, i) => {
    const x = lerp(x0, x1, i / (n - 1)), on = q * (n - 1) >= i - .02;
    const p = E.outBack(prog(u, b0 + .1 + 1.5 * i / (n - 1), b0 + .4 + 1.5 * i / (n - 1)));
    ctx.fillStyle = on ? ORANGE : 'rgba(244,246,248,.35)';
    ctx.beginPath(); ctx.arc(x, y, (on ? 7 : 4) * k * Math.max(p, .6), 0, Math.PI * 2); ctx.fill();
    if (on) { ctx.strokeStyle = 'rgba(253,139,1,.5)'; ctx.lineWidth = 1.5 * k; ctx.beginPath(); ctx.arc(x, y, 13 * k * p, 0, Math.PI * 2); ctx.stroke(); }
    shadowed(ctx, () => {
      ctx.globalAlpha = a * clamp(p);
      const up = i % 2 === 0, align = i === 0 ? 'left' : i === n - 1 ? 'right' : 'center';
      M.text(ctx, name, x + (i === 0 ? -6 * k : i === n - 1 ? 6 * k : 0), y + (up ? -22 * k : 34 * k), M.font(14 * k, 700, 'UI'), on ? WHITE : SOFT, align, 14 * k * .1);
      ctx.globalAlpha = a;
    });
  });
  ctx.restore();
}

// ------------------------------------------------------------------ 05 railways: the earth conductor by the track
// Laid on the catenary shot's first frame: the track runs from (0, 960) to (1240, 820); the masts stand at x 240 and
// 1296. The buried earth conductor runs in the ground beside the track and bonds each mast to earth.
const BEC_RAIL = [[0, 1040], [500, 990], [1000, 944], [1296, 918]];
const BONDS = [[[240, 860], [240, 1016]], [[1296, 900], [1296, 918]]];
function railEarth(ctx, u, t) {
  const p = E.inOutSine(prog(u, 34.8, 36.2));
  if (p <= 0) return;
  const pts = fitPts('cat', t, BEC_RAIL);
  ctx.save();
  stroke(ctx, trim(pts, p), 'rgba(4,10,18,.45)', 9 * k);
  stroke(ctx, trim(pts, p), 'rgba(255,190,110,.95)', 3 * k, [14 * k, 9 * k]);
  pulse(ctx, trim(pts, p), u, { a: p, speed: .6, count: 2, len: .2, width: 3, base: .1 });
  BONDS.forEach((b, i) => {
    const q = E.outCubic(prog(u, 35.6 + i * .3, 36 + i * .3));
    if (q <= 0) return;
    const [a0, a1] = fitPts('cat', t, b);
    stroke(ctx, [a0, [lerp(a0[0], a1[0], q), lerp(a0[1], a1[1], q)]], 'rgba(255,190,110,.95)', 2.5 * k);
    ctx.strokeStyle = ORANGE; ctx.lineWidth = 2 * k; ctx.beginPath(); ctx.arc(a1[0], a1[1], 7 * k * q, 0, Math.PI * 2); ctx.stroke();
  });
  ctx.restore();
  callout(ctx, fit('cat', t)([620, 978]), u, 35.2, 38, 'BURIED EARTH CONDUCTOR', 'BONDS EVERY MAST TO EARTH', { dir: 1, dx: 80, dy: -150, run: 50 });
}

// The end card over the line at sunset.
function endCard(ctx, u) {
  if (u < 52) return;
  const a = E.outCubic(prog(u, 52.2, 53));
  const fade = 1 - E.inOutSine(prog(u, 59, 60));
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, `rgba(4,10,18,${.62 * a})`); g.addColorStop(.55, `rgba(4,10,18,${.35 * a})`); g.addColorStop(1, 'rgba(4,10,18,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = fade;
  const lw = 420 * k, lh = lw * 1070 / 1650;
  const lq = E.outCubic(prog(u, 52.3, 53.2));
  if (S.logo && lq > 0) { ctx.globalAlpha = fade * lq; ctx.drawImage(S.logo, MX, H * .5 - lh - 60 * k + (1 - lq) * 20 * k, lw, lh); }
  ctx.globalAlpha = fade;
  shadowed(ctx, () => {
    riseText(ctx, 'POWER, WHEREVER IT GOES', MX - 4 * k, H * .5 + 40 * k, M.font(66 * k, 700, 'Display'), WHITE, 53.2, u, { stagger: .02 });
    wipeText(ctx, 'Conductors for lines up to 800 kV, and the cables that carry it to every street.', MX, H * .5 + 96 * k, M.font(27 * k, 500, 'UI'), SOFT, 54, u);
    wipeText(ctx, 'PCI CABLES INDUSTRIES  ·  DANKUNI, WEST BENGAL', MX, H * .5 + 160 * k, M.font(22 * k, 700, 'UI'), LABEL, 54.6, u, 22 * k * .14);
    wipeText(ctx, 'PCICABLESINDUSTRIES.COM', MX, H * .5 + 196 * k, M.font(22 * k, 500, 'UI'), 'rgba(244,246,248,.85)', 55, u, 22 * k * .2);
    wipeText(ctx, 'Footage: Pexels and Mixkit contributors (free licences)', MX, H - MX * .55, M.font(14 * k, 500, 'UI'), 'rgba(220,228,236,.5)', 55, u);
  });
  ctx.restore();
}

// The opening title over the marching towers.
function title(ctx, u) {
  if (u > 6) return;
  const out = E.inCubic(prog(u, 5.3, 5.9));
  ctx.save(); ctx.globalAlpha = 1 - out;
  ctx.translate(0, -out * 20 * k);
  const x = MX, y = H * .62;
  ctx.fillStyle = ORANGE; ctx.fillRect(x, y + 70 * k, 360 * k * E.outExpo(prog(u, 1.4, 2.2)), 5 * k);
  shadowed(ctx, () => {
    wipeText(ctx, 'PCI CABLES INDUSTRIES', x + 4 * k, y - 140 * k, M.font(24 * k, 600, 'UI'), LABEL, .6, u, 24 * k * .3);
    riseText(ctx, 'WHERE OUR', x, y - 50 * k, M.font(104 * k, 700, 'Display'), WHITE, 1, u, { stagger: .04, dur: .6 });
    riseText(ctx, 'CONDUCTORS WORK', x, y + 50 * k, M.font(104 * k, 700, 'Display'), WHITE, 1.5, u, { stagger: .035, dur: .6 });
    wipeText(ctx, 'FROM 800 kV LINES TO THE CABLE UNDER THE STREET', x + 4 * k, y + 124 * k, M.font(26 * k, 500, 'UI'), SOFT, 2.6, u, 26 * k * .12);
  });
  ctx.restore();
}

// Each shot's graphics, pinned to its footage.
function shotGraphics(ctx, u, t) {
  const s = slotAt(t);
  if (s.name === 'line') {
    callout(ctx, P('line', 0, t), u, 7, 13, 'PHASE CONDUCTOR', 'ACSR  ·  AAAC  ·  AL-59', { dir: -1, dx: 90, dy: 120, run: 70 });
    callout(ctx, P('line', 3, t), u, 8.2, 13, 'EARTH WIRE', 'GALVANISED STEEL: SHIELDS THE LINE', { dir: 1, dx: 110, dy: 70, run: 50 });
    crossSection(ctx, 1640 * k, 470 * k, 118 * k, u, 9.4, 13, 'ACSR IN SECTION', 'STEEL CORE  ·  ALUMINIUM LAYERS');
  }
  if (s.name === 'htls') {
    callout(ctx, P('htls', 1, t), u, 17.6, 21, 'HTLS CONDUCTOR', 'RUNS HOTTER, SAGS LESS', { dir: 1, dx: 60, dy: 110, run: 40 });
    sagDiagram(ctx, 1290 * k, 430 * k, 520 * k, 300 * k, u, 18, 21);
  }
  if (s.name === 'yard') callout(ctx, P('yard', 0, t), u, 21.6, 24, 'SWITCHYARD', 'BUSBARS, JUMPERS, EARTHING', { dir: 1, dx: 110, dy: -110, run: 60 });
  if (s.name === 'bay') callout(ctx, P('bay', 0, t), u, 24.2, 27, 'BARE STRANDED COPPER', 'CONDUCTOR FOR SUBSTATIONS', { dir: 1, dx: 150, dy: -40, run: 60 });
  if (s.name === 'wind') callout(ctx, P('wind', 1, t), u, 27.2, 29, 'WIND AND SOLAR', 'POWER OUT TO THE GRID', { dir: -1, dx: 90, dy: -160, run: 50 });
  if (s.name === 'solar') callout(ctx, P('solar', 0, t), u, 29.1, 31, 'SOLAR PARK EVACUATION', 'ECO PANTHER CONDUCTOR', { dir: 1, dx: 100, dy: -170, run: 50 });
  if (s.name === 'rail') {
    callout(ctx, P('rail', 1, t), u, 31.3, 34.5, 'ELECTRIFIED ROUTES', 'MAINLINE AND METRO', { dir: 1, dx: 110, dy: 60, run: 60 });
    callout(ctx, P('rail', 2, t), u, 32.2, 34.5, 'OVERHEAD CATENARY', 'TRACTION POWER FOR THE TRAIN', { dir: 1, dx: 90, dy: 90, run: 50 });
  }
  if (s.name === 'cat') railEarth(ctx, u, t);
  if (s.name === 'grid') underground(ctx, u, t);
  if (s.name === 'street') {
    const F = fit('street', t);
    callout(ctx, F([600, 560]), u, 47.4, 52, 'DISTRIBUTION POLE', 'SERVICE CABLES TO HOMES AND SHOPS', { dir: 1, dx: 70, dy: 120, run: 40 });
    tether(ctx, F([1120, 420]), [1640 * k, 520 * k], 100 * k * 1.18, u, 46.7, 52);
    abcSection(ctx, 1640 * k, 520 * k, 100 * k, u, 47, 52);
    chain(ctx, u, 47.6, 52);
  }
}

// Legibility: a soft navy gradient under the lower third and the top bar (not a box).
function veil(ctx, u) {
  const g = ctx.createLinearGradient(0, H * .55, 0, H);
  g.addColorStop(0, 'rgba(4,12,20,0)'); g.addColorStop(1, 'rgba(4,12,20,.6)');
  ctx.fillStyle = g; ctx.fillRect(0, H * .55, W, H * .45);
  const g2 = ctx.createLinearGradient(0, 0, 0, H * .16);
  g2.addColorStop(0, 'rgba(4,12,20,.45)'); g2.addColorStop(1, 'rgba(4,12,20,0)');
  ctx.fillStyle = g2; ctx.fillRect(0, 0, W, H * .16);
  const st = u >= 46 && u < 52 ? 1 - E.inCubic(prog(u, 51.6, 52)) : 0;   // the street is bright and warm: calm it,
  if (st > 0) {                                                              // and deepen the veil behind the type
    ctx.fillStyle = `rgba(6,12,20,${.24 * st})`; ctx.fillRect(0, 0, W, H);
    const g3 = ctx.createLinearGradient(0, H * .6, 0, H);
    g3.addColorStop(0, 'rgba(4,12,20,0)'); g3.addColorStop(1, `rgba(4,12,20,${.5 * st})`);
    ctx.fillStyle = g3; ctx.fillRect(0, H * .6, W, H * .4);
    const g4 = ctx.createRadialGradient(MX, 120 * k, 0, MX, 120 * k, 900 * k);
    g4.addColorStop(0, `rgba(4,12,20,${.72 * st})`); g4.addColorStop(1, 'rgba(4,12,20,0)');
    ctx.fillStyle = g4; ctx.fillRect(0, 0, W, H * .55);
    const g5 = ctx.createRadialGradient(1640 * k, 600 * k, 0, 1640 * k, 600 * k, 360 * k);
    g5.addColorStop(0, `rgba(4,12,20,${.6 * st})`); g5.addColorStop(1, 'rgba(4,12,20,0)');
    ctx.fillStyle = g5; ctx.fillRect(1200 * k, 200 * k, 900 * k, 800 * k);
  }
}

// ------------------------------------------------------------------ sound
const HITS = [
  [0, 'open', 'swell', { len: 3, gain: .12 }],
  [1, 'WHERE OUR', 'whoosh', { len: .9, from: 200, to: 1600, gain: .1 }],
  ...SLOTS.slice(1).map((s) => [s.b, `cut: ${s.name}`, 'whoosh', { len: .5, from: 2200, to: 400, gain: .07, pan: .2 }]),
  ...CHAPTERS.map((c) => [c.b0, `chapter ${c.n}`, 'thud', { pitch: 62, to: 40, gain: .22 }]),
  [6.3, 'current on the line', 'swell', { len: 1.2, gain: .06 }],
  [7, 'phase conductor', 'blip', { pitch: 'A5', gain: .07 }],
  [8.2, 'earth wire', 'blip', { pitch: 'D6', gain: .07 }],
  ...[0, 1, 2, 3].map((i) => [9.7 + i * .32, `strand layer ${i + 1}`, 'tick', { gain: .07, pitch: 1400 + i * 220 }]),
  [13.3, '800 kV rolls', 'type', { len: 1.4, gain: .1 }],
  [14.8, '800 kV lands', 'impact', { gain: .3 }],
  [17.6, 'HTLS', 'blip', { pitch: 'F5', gain: .07 }],
  [21.6, 'switchyard', 'blip', { pitch: 'A5', gain: .06 }], [24.2, 'copper', 'blip', { pitch: 'C6', gain: .06 }],
  [27.2, 'wind', 'blip', { pitch: 'D6', gain: .06 }], [29.1, 'solar', 'blip', { pitch: 'F6', gain: .06 }],
  [31.3, 'routes', 'blip', { pitch: 'A5', gain: .06 }], [32.2, 'catenary', 'blip', { pitch: 'C6', gain: .06 }],
  [35.2, 'buried earth conductor', 'blip', { pitch: 'D6', gain: .07 }],
  [38.7, 'x-ray scan', 'whoosh', { len: 1.4, from: 300, to: 2400, gain: .12 }],
  [39.1, 'cables under the streets', 'swell', { len: 1.6, gain: .08 }],
  [40.3, 'xlpe', 'blip', { pitch: 'A5', gain: .06 }], [40.9, 'service', 'blip', { pitch: 'C6', gain: .06 }],
  [41.3, 'earth', 'blip', { pitch: 'D6', gain: .06 }],
  [42.4, 'cable panel', 'whoosh', { len: .6, from: 600, to: 2000, gain: .08 }],
  ...[0, 1, 2, 3].map((i) => [42.7 + i * .3, `layer ${i + 1}`, 'tick', { gain: .08, pitch: 900 + i * 180 }]),
  [46.6, 'ABC', 'blip', { pitch: 'F6', gain: .06 }], [47, 'ABC section', 'blip', { pitch: 'A6', gain: .05 }],
  ...CHAIN.map((_, i) => [47.7 + i * .3, `chain ${i + 1}`, 'tick', { gain: .06, pitch: 1200 + i * 120 }]),
  [52, 'the mark', 'impact', { gain: .4 }],
  [53.2, 'end line', 'whoosh', { len: 1, from: 300, to: 1800, gain: .08 }],
];

// ------------------------------------------------------------------ film
const fetchBitmap = async (src) => createImageBitmap(await (await fetch(src)).blob());
M.film({
  samples: 1,
  fonts: [M.font(100, 700, 'Display'), M.font(40, 500, 'UI'), M.font(40, 600, 'UI'), M.font(40, 700, 'UI')],
  hits: HITS,
  async prepare(t) {
    const s = slotAt(t);
    const num = String(frameOf(s, t) + 1).padStart(4, '0');
    const src = `assets/clips/${s.name}/${num}.jpg`, msrc = WIRES[s.name] ? `assets/clips/${s.name}/w${num}.jpg` : null;
    if (S.clipSrc !== src) {
      const [bm, mk] = await Promise.all([fetchBitmap(src), msrc ? fetchBitmap(msrc) : null]);
      if (S.clip) S.clip.close();
      if (S.mask) S.mask.close();
      S.clip = bm; S.clipSrc = src; S.mask = mk;
    }
  },
  async init() {
    S.track = await (await fetch('assets/track.json')).json();
    const im = new Image(); im.src = 'assets/brand/pci-logo.svg'; await im.decode();
    const cv = document.createElement('canvas'); cv.width = Math.round(1650 * k * .6); cv.height = Math.round(1070 * k * .6);
    cv.getContext('2d').drawImage(im, 0, 0, cv.width, cv.height);
    S.logo = cv;
  },
  draw(ctx, u, t) {
    const s = slotAt(t);
    ctx.fillStyle = '#05080c'; ctx.fillRect(0, 0, W, H);
    if (S.clip) {
      ctx.save(); M.zoomAbout(ctx, zoomOf(s, t), W / 2, H / 2);
      ctx.drawImage(S.clip, 0, 0, W, H);
      ctx.restore();
    }
    current(ctx, s, t, u);
    veil(ctx, u);
    shotGraphics(ctx, u, t);
    kv(ctx, u);
    title(ctx, u);
    chapterBlock(ctx, u);
    chapterBar(ctx, u);
    scan(ctx, u);
    if (EMBED) {                                       // the host's bar: 05 complete as it leaves, 06 at its start as it returns
      hostBar(ctx, 110.99, 1 - E.inOutCubic(prog(u, .6, 1.6)));
      hostBar(ctx, 111, E.inOutCubic(prog(u, 51.1, 51.8)));
      return;
    }
    endCard(ctx, u);
    const fade = Math.max(1 - E.outCubic(prog(t, 0, .5)), E.inCubic(prog(t, DUR - .5, DUR)));
    if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${fade})`; ctx.fillRect(0, 0, W, H); }
  },
});
