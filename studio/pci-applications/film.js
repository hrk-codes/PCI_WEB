// PCI Cables: "Where our conductors work" (docs/shotlist.md). 38.7 s, 16:9, 90 bpm.
// Real stock footage (Pexels, Mixkit; assets/CREDITS.md) of the places PCI's conductors and cables go: EHV lines,
// HTLS corridors, substations, renewable parks, electrified railways, underground and city distribution, with the
// motion graphics pinned to the footage by tracked anchors (tools/track.py -> assets/track.json): callouts on the real
// insulators and towers, current running along the real conductors and streets, a conductor cross-section, an HTLS
// sag diagram and an underground cut-away. Every product and figure comes from the site's content/ files.
import * as M from './lib/motion.js';

const { W, H, E, clamp, prog, lerp } = M;
const k = H / 1080;
const MX = Math.round(W * .06);
const ORANGE = '#fd8b01', LABEL = '#ffa94a', WHITE = '#f4f6f8', SOFT = 'rgba(232,238,244,.8)';
const BEAT = 60 / 90;
const B = (b) => b * BEAT;

// ------------------------------------------------------------------ the cut (beats)
const SLOTS = [
  { name: 'open', b: 0, n: 6, zoom: .07 },      // towers marching away at dusk
  { name: 'line', b: 6, n: 8, zoom: .05 },      // an EHV tower: phase conductors, insulators, earth wire
  { name: 'spin', b: 14, n: 4, zoom: .08 },     // looking up through the tower, turning
  { name: 'htls', b: 18, n: 4, zoom: .05 },     // a double-circuit tower over the forest
  { name: 'yard', b: 22, n: 3, zoom: .05 },     // a switchyard from the air
  { name: 'bay', b: 25, n: 3, zoom: -.05 },     // a breaker bay, rising
  { name: 'wind', b: 28, n: 2, zoom: .04 },     // wind and solar in the desert
  { name: 'solar', b: 30, n: 2, zoom: .05 },    // a solar park
  { name: 'rail', b: 32, n: 3, zoom: .04 },     // a train under the catenary
  { name: 'route', b: 35, n: 3, zoom: .03 },    // rising over an electrified route
  { name: 'dig', b: 38, n: 8, zoom: .03 },      // a deep excavation by a transmission line: the ground opens
  { name: 'city', b: 46, n: 4, zoom: .06 },     // a city at night from above
  { name: 'dusk', b: 50, n: 8, zoom: .04 },     // a line at sunset: the end card
].map((s) => ({ ...s, t0: B(s.b), t1: B(s.b + s.n) }));
const DUR = B(58);
const slotAt = (t) => SLOTS.find((s) => t >= s.t0 && t < s.t1) || SLOTS[SLOTS.length - 1];

// The seven chapters, with what PCI makes for each (content/catalogue.json, content/page-copy.json).
const CHAPTERS = [
  { n: '01', name: 'TRANSMISSION', b0: 6, b1: 18, at: 'bl', show: [6, 14],
    product: 'ACSR  ·  AAAC  ·  AACSR  ·  AL-59  ·  ACAR', fact: 'OVERHEAD CONDUCTORS FOR LINES UP TO 800 kV' },
  { n: '02', name: 'HTLS CORRIDORS', b0: 18, b1: 22, at: 'bl',
    product: 'ACSS  ·  ACCC  ·  INVAR  ·  GAP  ·  TACSR', fact: 'MORE CURRENT ON EXISTING TRANSMISSION CORRIDORS' },
  { n: '03', name: 'SUBSTATIONS', b0: 22, b1: 28, at: 'bl',
    product: 'BARE STRANDED COPPER CONDUCTOR', fact: 'FOR SUBSTATIONS AND EARTHING' },
  { n: '04', name: 'RENEWABLES', b0: 28, b1: 32, at: 'bl',
    product: 'ECO PANTHER CONDUCTOR', fact: 'FIRST ORDER: A RENEWABLE ENERGY PROJECT IN MADHYA PRADESH' },
  { n: '05', name: 'RAILWAYS', b0: 32, b1: 38, at: 'bl',
    product: 'BURIED EARTH CONDUCTOR', fact: 'ALONG RAILWAY ELECTRIFICATION ROUTES  ·  SUPPLIER TO METRO RAILWAYS' },
  { n: '06', name: 'UNDERGROUND', b0: 38, b1: 46, at: 'tl',
    product: 'XLPE AND PVC POWER CABLES  ·  CONTROL CABLES', fact: 'POWER AND CONTROL CABLES UP TO 1.1 kV' },
  { n: '07', name: 'DISTRIBUTION', b0: 46, b1: 50, at: 'bl',
    product: 'AERIAL BUNCHED CABLE  ·  COVERED CONDUCTOR  ·  SERVICE CABLE', fact: 'COVERED CONDUCTORS UP TO 33 kV, ON TO EVERY SERVICE POINT' },
];

// ------------------------------------------------------------------ footage and tracks
const S = { clip: null, clipSrc: null, track: null, logo: null };
const frameOf = (s, t) => Math.max(0, Math.min(Math.floor((t - s.t0) * 60 + 1e-6), Math.round((s.t1 - s.t0) * 60) - 1));
// the slot's slow push (or pull), about the frame's centre; graphics pinned to the footage ride the same transform
const zoomOf = (s, t) => { const u = E.inOutSine(prog(t, s.t0, s.t1)); return 1 + (s.zoom > 0 ? s.zoom * u : -s.zoom * (1 - u)); };
const toScreen = (s, t, [x, y]) => { const z = zoomOf(s, t); return [W / 2 + (x * k - W / 2) * z, H / 2 + (y * k - H / 2) * z]; };
// tracked anchor j of slot s at time t, on screen
function P(name, j, t) {
  const s = SLOTS.find((x) => x.name === name);
  const tr = S.track[name]; const f = tr[Math.min(frameOf(s, t), tr.length - 1)][j];
  return toScreen(s, t, f);
}
// how far anchor j has moved since the slot's first frame (layout px): carries hand-placed paths with the footage
function D(name, j, t) {
  const s = SLOTS.find((x) => x.name === name);
  const tr = S.track[name]; const a = tr[0][j], b = tr[Math.min(frameOf(s, t), tr.length - 1)][j];
  return [b[0] - a[0], b[1] - a[1]];
}
const path = (name, t, pts, j = 0) => { const s = SLOTS.find((x) => x.name === name); const [dx, dy] = D(name, j, t); return pts.map(([x, y]) => toScreen(s, t, [x + dx, y + dy])); };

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

// ------------------------------------------------------------------ graphics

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
      M.text(ctx, c.n, x + 24 * k, y - 34 * k, M.font(24 * k, 700, 'Display'), ORANGE, 'left', 0);
      M.text(ctx, 'WHERE PCI WORKS', x + 64 * k, y - 34 * k, M.font(18 * k, 600, 'UI'), 'rgba(244,246,248,.75)', 'left', 18 * k * .3);
      riseText(ctx, c.name, x + 20 * k, y + 26 * k, M.font(62 * k, 700, 'Display'), WHITE, s0 + .1, u, { stagger: .025, dur: .45 });
      wipeText(ctx, c.product, x + 24 * k, y + 64 * k, M.font(22 * k, 700, 'UI'), LABEL, s0 + .45, u, 22 * k * .1);
      wipeText(ctx, c.fact, x + 24 * k, y + 94 * k, M.font(18 * k, 500, 'UI'), SOFT, s0 + .65, u, 18 * k * .12);
    });
    ctx.restore();
  }
}

// The chapter bar across the top (as in the exhibition film): seven segments, the live one filling in orange.
function chapterBar(ctx, u) {
  const vis = E.inOutCubic(prog(u, 5.4, 6.2)) * (1 - E.inOutCubic(prog(u, 49.4, 50)));
  if (vis <= 0) return;
  const y = MX * .62, x0 = MX, w = W - 2 * MX, gap = 14 * k;
  const total = 50 - 6;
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
      M.text(ctx, c.n, x, y - 12 * k, M.font(19 * k, 700, 'Display'), live ? ORANGE : `rgba(255,169,74,${a})`, 'left', 0);
      const name = c.name === 'HTLS CORRIDORS' ? 'HTLS' : c.name;
      const f2 = Math.min(17 * k, M.fitSize(ctx, name, 500, 'UI', sw - 34 * k, 400, .14));
      M.text(ctx, name, x + 30 * k, y - 12 * k, M.font(f2, 500, 'UI'), `rgba(244,246,248,${a})`, 'left', f2 * .14);
    });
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

// The 800 kV counter over the turning tower.
function kv(ctx, u) {
  if (u < 14 || u > 18) return;
  const a = E.outCubic(prog(u, 14.1, 14.5)) * (1 - E.inCubic(prog(u, 17.5, 17.95)));
  ctx.save();
  ctx.fillStyle = `rgba(6,14,24,${.42 * a})`; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = a;
  const n = Math.round(800 * E.outExpo(prog(u, 14.3, 15.8)));
  const f = M.font(250 * k, 700, 'Display');
  shadowed(ctx, () => {
    M.text(ctx, 'LINES UP TO', W / 2, H / 2 - 150 * k, M.font(30 * k, 600, 'UI'), LABEL, 'center', 30 * k * .3);
    ctx.font = f; const nw = ctx.measureText('800').width;
    M.text(ctx, String(n), W / 2 + nw / 2 - 60 * k, H / 2 + 80 * k, f, WHITE, 'right', 0);
    M.text(ctx, 'kV', W / 2 + nw / 2 - 40 * k, H / 2 + 80 * k, M.font(110 * k, 700, 'Display'), ORANGE, 'left', 0);
    wipeText(ctx, 'PCI OVERHEAD CONDUCTORS  ·  MADE IN DANKUNI, WEST BENGAL', W / 2, H / 2 + 150 * k, M.font(22 * k, 600, 'UI'), SOFT, 15.6, u, 22 * k * .16, 'center');
  });
  ctx.restore();
}

// The underground cut-away: the ground below the excavation's rim opens into a section (soil strata, a cable
// trench with its warning cover, sand bedding, three XLPE power cables and a buried earth conductor), and the
// current from the transmission tower behind runs down into it.
const SOIL = M.mulberry32(7);
const SPECKS = Array.from({ length: 420 }, () => [SOIL(), SOIL(), SOIL(), SOIL()]);
function cable(ctx, cx, cy, r, q) {
  // a single-core LT XLPE cable in section: stranded aluminium, XLPE insulation, inner sheath, armour, outer sheath
  const rings = [[1, '#121820'], [.86, '#2b3138'], [.78, '#8d969f'], [.7, '#3a4048'], [.6, '#f1f3f4']];
  rings.forEach(([f, c], i) => {
    const qq = E.outCubic(clamp(q * 5 - i * .6));
    if (qq <= 0) return;
    ctx.fillStyle = c; ctx.beginPath(); ctx.arc(cx, cy, r * f * qq, 0, Math.PI * 2); ctx.fill();
  });
  const qa = E.outCubic(clamp(q * 5 - 3));
  if (qa > 0) {
    const d = r * .36 / 2.2;
    [[0, 0]].concat(Array.from({ length: 6 }, (_, i) => [Math.cos(i * Math.PI / 3) * d * 2, Math.sin(i * Math.PI / 3) * d * 2]))
      .forEach(([x, y]) => {
        const g = ctx.createRadialGradient(cx + x - d * .3, cy + y - d * .3, d * .1, cx + x, cy + y, d);
        g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#8d98a3');
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(cx + x, cy + y, d * .95 * qa, 0, Math.PI * 2); ctx.fill();
      });
  }
}
function underground(ctx, u, t) {
  if (u < 38 || u >= 46) return;
  // the current from the tower down into the ground (tracked to the tower)
  const tower = path('dig', t, [[1780, 92], [1774, 300], [1520, 470], [1180, 640], [1000, 760]], 0);
  const into = E.inOutSine(prog(u, 38.4, 40.2));
  if (into > 0) pulse(ctx, tower.slice(0, Math.max(2, Math.ceil(into * tower.length))), u, { a: into, speed: .8, count: 2, len: .3, width: 3.5, base: .3 });
  callout(ctx, P('dig', 0, t), u, 38.6, 41, 'OVERHEAD LINE', 'COMES DOWN TO CABLE', { dir: -1, dx: 90, dy: 70, run: 40 });
  const open = E.inOutCubic(prog(u, 39.8, 40.8));
  if (open <= 0) return;
  const yTop = lerp(H, 640 * k, open);
  ctx.save();
  ctx.beginPath(); ctx.rect(0, yTop, W, H - yTop); ctx.clip();
  // soil strata
  const sg = ctx.createLinearGradient(0, 640 * k, 0, H);
  sg.addColorStop(0, '#5a4430'); sg.addColorStop(.18, '#6e5236'); sg.addColorStop(.19, '#4a3a2b');
  sg.addColorStop(.55, '#3d3127'); sg.addColorStop(.56, '#2f2822'); sg.addColorStop(1, '#1d1a18');
  ctx.fillStyle = sg; ctx.fillRect(0, 640 * k, W, H);
  SPECKS.forEach(([x, y, s, c]) => {
    ctx.fillStyle = c > .5 ? 'rgba(255,230,200,.08)' : 'rgba(0,0,0,.18)';
    ctx.beginPath(); ctx.arc(x * W, (640 + y * 440) * k, (1 + s * 3) * k, 0, Math.PI * 2); ctx.fill();
  });
  // the trench: sand bedding, warning cover, cables
  const tx0 = 690 * k, tx1 = 1230 * k, tTop = 640 * k, tBot = 1010 * k;
  ctx.fillStyle = '#c8b48c'; ctx.fillRect(tx0, 780 * k, tx1 - tx0, tBot - 780 * k);
  ctx.fillStyle = '#8b7556'; ctx.fillRect(tx0, tTop, tx1 - tx0, 780 * k - tTop);
  ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 2 * k; ctx.strokeRect(tx0, tTop, tx1 - tx0, tBot - tTop);
  ctx.fillStyle = '#d65b00'; ctx.fillRect(tx0 + 30 * k, 772 * k, tx1 - tx0 - 60 * k, 12 * k);   // warning cover
  const cq = (i) => prog(u, 41 + i * .25, 42.4 + i * .25);
  const glow = M.bump(u, 43.6, 2.2);
  [[820, 900], [960, 900], [1100, 900]].forEach(([x, y], i) => {
    if (glow > 0 && cq(i) >= 1) {
      const g = ctx.createRadialGradient(x * k, y * k, 0, x * k, y * k, 90 * k);
      g.addColorStop(0, `rgba(253,139,1,${.45 * glow})`); g.addColorStop(1, 'rgba(253,139,1,0)');
      ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x * k, y * k, 90 * k, 0, Math.PI * 2); ctx.fill();
    }
    cable(ctx, x * k, y * k, 44 * k, cq(i));
  });
  // the buried earth conductor: galvanised steel strands at the trench floor
  const bq = E.outBack(prog(u, 42, 42.6));
  if (bq > 0) for (let i = 0; i < 7; i++) {
    const ang = i ? (i - 1) * Math.PI / 3 : 0, rr = i ? 9 * k : 0;
    ctx.fillStyle = i ? '#aab2ba' : '#d3d8dd';
    ctx.beginPath(); ctx.arc(1170 * k + Math.cos(ang) * rr, 975 * k + Math.sin(ang) * rr, 4.6 * k * bq, 0, Math.PI * 2); ctx.fill();
  }
  // the cut line itself, lit
  ctx.fillStyle = 'rgba(253,139,1,.9)'; ctx.fillRect(0, yTop, W, 2.5 * k);
  ctx.restore();
  // labels (outside the clip so leaders can reach up)
  callout(ctx, [960 * k, 856 * k], u, 41.5, 46, 'XLPE POWER CABLE', 'XLPE INSULATED  ·  ARMOURED  ·  UP TO 1.1 kV', { dir: -1, dx: 180, dy: 10, run: 120 });
  callout(ctx, [1170 * k, 975 * k], u, 42.4, 46, 'BURIED EARTH CONDUCTOR', 'GALVANISED STEEL', { dir: 1, dx: 110, dy: -40, run: 60 });
  callout(ctx, [1180 * k, 778 * k], u, 43, 46, 'WARNING COVER', '', { dir: 1, dx: 90, dy: -60, run: 40 });
}

// The end card over the line at sunset.
function endCard(ctx, u) {
  if (u < 50) return;
  const a = E.outCubic(prog(u, 50.2, 51));
  const fade = 1 - E.inOutSine(prog(u, 57, 58));
  ctx.save();
  const g = ctx.createLinearGradient(0, 0, W, 0);
  g.addColorStop(0, `rgba(4,10,18,${.62 * a})`); g.addColorStop(.55, `rgba(4,10,18,${.35 * a})`); g.addColorStop(1, 'rgba(4,10,18,0)');
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  ctx.globalAlpha = fade;
  const lw = 420 * k, lh = lw * 1070 / 1650;
  const lq = E.outCubic(prog(u, 50.3, 51.2));
  if (S.logo && lq > 0) { ctx.globalAlpha = fade * lq; ctx.drawImage(S.logo, MX, H * .5 - lh - 60 * k + (1 - lq) * 20 * k, lw, lh); }
  ctx.globalAlpha = fade;
  shadowed(ctx, () => {
    riseText(ctx, 'POWER, WHEREVER IT GOES', MX - 4 * k, H * .5 + 40 * k, M.font(66 * k, 700, 'Display'), WHITE, 51.2, u, { stagger: .02 });
    wipeText(ctx, 'Conductors for lines up to 800 kV, and the cables that carry it to every street.', MX, H * .5 + 96 * k, M.font(27 * k, 500, 'UI'), SOFT, 52, u);
    wipeText(ctx, 'PCI CABLES INDUSTRIES  ·  DANKUNI, WEST BENGAL', MX, H * .5 + 160 * k, M.font(22 * k, 700, 'UI'), LABEL, 52.6, u, 22 * k * .14);
    wipeText(ctx, 'PCICABLESINDUSTRIES.COM', MX, H * .5 + 196 * k, M.font(22 * k, 500, 'UI'), 'rgba(244,246,248,.85)', 53, u, 22 * k * .2);
    wipeText(ctx, 'Footage: Pexels and Mixkit contributors (free licences)', MX, H - MX * .55, M.font(14 * k, 500, 'UI'), 'rgba(220,228,236,.5)', 53, u);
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
  if (s.name === 'open') {
    // current running down the wires toward the towers
    pulse(ctx, path('open', t, [[1500, 0], [1180, 320], [990, 540]], 0), u, { a: E.outCubic(prog(u, .5, 2)) * .8, speed: .6, count: 2, width: 2.4, base: .1 });
    pulse(ctx, path('open', t, [[420, 0], [780, 330], [968, 556]], 0), u, { a: E.outCubic(prog(u, 1, 2.4)) * .8, speed: .6, count: 2, width: 2.4, base: .1, phase: .5 });
  }
  if (s.name === 'line') {
    const lineA = E.outCubic(prog(u, 6.2, 7.2));
    pulse(ctx, path('line', t, [[0, 188], [330, 228], [636, 272]], 0), u, { a: lineA, speed: .7, count: 3, width: 3 });
    pulse(ctx, path('line', t, [[0, 462], [430, 500], [852, 540]], 4), u, { a: lineA, speed: .7, count: 3, width: 3, phase: .33 });
    pulse(ctx, path('line', t, [[0, 590], [330, 612], [636, 632]], 1), u, { a: lineA, speed: .7, count: 3, width: 3, phase: .66 });
    pulse(ctx, path('line', t, [[210, 0], [600, 76], [962, 136]], 3), u, { a: lineA * .6, speed: .5, count: 2, width: 2, phase: .2, base: .1 });
    callout(ctx, P('line', 0, t), u, 7, 14, 'PHASE CONDUCTOR', 'ACSR  ·  AAAC  ·  AL-59', { dir: -1, dx: 90, dy: 120, run: 70 });
    callout(ctx, P('line', 3, t), u, 8.2, 14, 'EARTH WIRE', 'GALVANISED STEEL: SHIELDS THE LINE', { dir: 1, dx: 110, dy: 70, run: 50 });
    crossSection(ctx, 1640 * k, 470 * k, 118 * k, u, 9.4, 14, 'ACSR IN SECTION', 'STEEL CORE  ·  ALUMINIUM LAYERS');
  }
  if (s.name === 'htls') {
    callout(ctx, P('htls', 1, t), u, 18.6, 22, 'HTLS CONDUCTOR', 'RUNS HOTTER, SAGS LESS', { dir: 1, dx: 60, dy: 110, run: 40 });
    sagDiagram(ctx, 1290 * k, 330 * k, 520 * k, 300 * k, u, 19, 22);
  }
  if (s.name === 'yard') callout(ctx, P('yard', 0, t), u, 22.6, 25, 'SWITCHYARD', 'BUSBARS, JUMPERS, EARTHING', { dir: 1, dx: 110, dy: -110, run: 60 });
  if (s.name === 'bay') callout(ctx, P('bay', 0, t), u, 25.2, 28, 'BARE STRANDED COPPER', 'CONDUCTOR FOR SUBSTATIONS', { dir: 1, dx: 150, dy: -40, run: 60 });
  if (s.name === 'wind') callout(ctx, P('wind', 1, t), u, 28.2, 30, 'WIND AND SOLAR', 'POWER OUT TO THE GRID', { dir: -1, dx: 90, dy: -160, run: 50 });
  if (s.name === 'solar') callout(ctx, P('solar', 0, t), u, 30.1, 32, 'SOLAR PARK EVACUATION', 'ECO PANTHER CONDUCTOR', { dir: 1, dx: 100, dy: -170, run: 50 });
  if (s.name === 'rail') {
    callout(ctx, P('rail', 1, t), u, 32.3, 35, 'ELECTRIFIED ROUTES', 'MAINLINE AND METRO', { dir: 1, dx: 110, dy: 60, run: 60 });
    callout(ctx, P('rail', 0, t), u, 33.2, 35, 'TRACTION POWER', 'ABOVE THE TRACK', { dir: -1, dx: 120, dy: -60, run: 50 });
  }
  if (s.name === 'route') {
    const [dx, dy] = D('route', 1, t);
    const pts = path('route', t, [[634, 514], [700, 700], [780, 900], [860, 1100]], 1);
    pulse(ctx, pts, u, { a: E.outCubic(prog(u, 35.2, 36)), speed: -.6, count: 3, width: 3.5, base: .35 });
    callout(ctx, P('route', 1, t), u, 35.4, 38, 'BURIED EARTH CONDUCTOR', 'LAID ALONG THE TRACK', { dir: 1, dx: 120, dy: -120, run: 60 });
  }
  if (s.name === 'dig') underground(ctx, u, t);
  if (s.name === 'city') {
    const a = E.outCubic(prog(u, 46.1, 47));
    const streets = [
      [[300, 124], [1800, 120]], [[0, 330], [1900, 322]], [[0, 532], [1600, 524]], [[0, 726], [1100, 724]],
      [[296, 0], [290, 1080]], [[700, 0], [690, 1080]], [[910, 0], [905, 1080]], [[1300, 0], [1300, 700]],
    ];
    streets.forEach((st, i) => pulse(ctx, path('city', t, st, 0), u, { a, speed: .35 + .05 * (i % 3), count: 3, len: .2, width: 4, phase: i * .17, base: .3 }));
    callout(ctx, P('city', 1, t), u, 46.5, 50, 'AERIAL BUNCHED CABLE', 'LOW-VOLTAGE STREET NETWORKS', { dir: 1, dx: 120, dy: -90, run: 50 });
    callout(ctx, P('city', 2, t), u, 47.3, 50, 'SERVICE CABLE', 'TO EVERY CUSTOMER POINT', { dir: -1, dx: 110, dy: -80, run: 50 });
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
  const dig = M.bump(u, 42, 4.2);                     // the underground block sits over bright sky: a deeper veil
  if (dig > 0) {
    const g3 = ctx.createLinearGradient(0, 0, W * .6, H * .4);
    g3.addColorStop(0, `rgba(4,12,20,${.6 * dig})`); g3.addColorStop(1, 'rgba(4,12,20,0)');
    ctx.fillStyle = g3; ctx.fillRect(0, 0, W, H * .5);
  }
}

// ------------------------------------------------------------------ sound
const HITS = [
  [0, 'open', 'swell', { len: 3, gain: .12 }],
  [1, 'WHERE OUR', 'whoosh', { len: .9, from: 200, to: 1600, gain: .1 }],
  ...SLOTS.slice(1).map((s) => [s.b, `cut: ${s.name}`, 'whoosh', { len: .5, from: 2200, to: 400, gain: .07, pan: .2 }]),
  ...CHAPTERS.map((c) => [c.b0, `chapter ${c.n}`, 'thud', { pitch: 62, to: 40, gain: .22 }]),
  [7, 'phase conductor', 'blip', { pitch: 'A5', gain: .07 }],
  [8.2, 'earth wire', 'blip', { pitch: 'D6', gain: .07 }],
  ...[0, 1, 2, 3].map((i) => [9.7 + i * .32, `strand layer ${i + 1}`, 'tick', { gain: .07, pitch: 1400 + i * 220 }]),
  [14.3, '800 kV rolls', 'type', { len: 1.4, gain: .1 }],
  [15.8, '800 kV lands', 'impact', { gain: .3 }],
  [18.6, 'HTLS', 'blip', { pitch: 'F5', gain: .07 }],
  [22.6, 'switchyard', 'blip', { pitch: 'A5', gain: .06 }], [25.2, 'copper', 'blip', { pitch: 'C6', gain: .06 }],
  [28.2, 'wind', 'blip', { pitch: 'D6', gain: .06 }], [30.1, 'solar', 'blip', { pitch: 'F6', gain: .06 }],
  [32.3, 'routes', 'blip', { pitch: 'A5', gain: .06 }], [33.2, 'traction', 'blip', { pitch: 'C6', gain: .06 }],
  [35.4, 'BEC', 'blip', { pitch: 'D6', gain: .07 }],
  [38.6, 'line comes down', 'whoosh', { len: 1.6, from: 1400, to: 120, gain: .12 }],
  [39.8, 'the ground opens', 'thud', { pitch: 50, to: 30, gain: .3 }],
  ...[0, 1, 2].map((i) => [41 + i * .25, `cable ${i + 1}`, 'tick', { gain: .08, pitch: 900 + i * 160 }]),
  [43.6, 'cables energise', 'swell', { len: 1.6, gain: .08 }],
  [46.5, 'ABC', 'blip', { pitch: 'F6', gain: .06 }], [47.3, 'service', 'blip', { pitch: 'A6', gain: .06 }],
  [50, 'the mark', 'impact', { gain: .4 }],
  [51.2, 'end line', 'whoosh', { len: 1, from: 300, to: 1800, gain: .08 }],
];

// ------------------------------------------------------------------ film
M.film({
  samples: 1,
  fonts: [M.font(100, 700, 'Display'), M.font(40, 500, 'UI'), M.font(40, 600, 'UI'), M.font(40, 700, 'UI')],
  hits: HITS,
  async prepare(t) {
    const s = slotAt(t);
    const src = `assets/clips/${s.name}/${String(frameOf(s, t) + 1).padStart(4, '0')}.jpg`;
    if (S.clipSrc === src) return;
    const bm = await createImageBitmap(await (await fetch(src)).blob());
    if (S.clip) S.clip.close();
    S.clip = bm; S.clipSrc = src;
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
      const z = zoomOf(s, t);
      ctx.save(); M.zoomAbout(ctx, z, W / 2, H / 2);
      ctx.drawImage(S.clip, 0, 0, W, H);
      ctx.restore();
    }
    veil(ctx, u);
    shotGraphics(ctx, u, t);
    kv(ctx, u);
    title(ctx, u);
    chapterBlock(ctx, u);
    chapterBar(ctx, u);
    scan(ctx, u);
    endCard(ctx, u);
    // in from black, out to black
    const fade = Math.max(1 - E.outCubic(prog(t, 0, .5)), E.inCubic(prog(t, DUR - .5, DUR)));
    if (fade > 0) { ctx.fillStyle = `rgba(0,0,0,${fade})`; ctx.fillRect(0, 0, W, H); }
  },
});
