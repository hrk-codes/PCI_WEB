// PCI Cables: five options for the second scene of the exhibition film, right after the satellite arrival at Dankuni
// (docs/shotlist.md). ?scene=1..5. Each is 12 s: 1.5 s of the existing arrival (exhibition film 6.0-7.5 s), then the
// new scene, 14 beats at the film's 80 bpm. Real footage and Blender (Cycles) sequences are cut by tools/clips.sh.
import * as M from './lib/motion.js';

const { W, H, E, clamp, prog, lerp } = M;
const k = H / 1080;
const MX = Math.round(W * .06);
const ORANGE = '#fd8b01', LABEL = '#ffa94a', WHITE = '#f4f6f8';
const LEAD = 1.5, DUR = 12, BEAT = .75;
const SCENE = Number(new URLSearchParams(location.search).get('scene') || 1);
const S = { imgs: {}, sky: null, track: null };

// ------------------------------------------------------------------ the five cuts (seconds after the arrival)
// clip: folder in assets/clips; n: frames in it; rate: playback speed; zoom: slow push over the shot
const CUTS = {
  1: [
    { clip: 'storm_a', n: 102, t: 0, zoom: [1.0, 1.05] },
    { clip: 'storm_b', n: 147, t: .75, zoom: [1.0, 1.06] },
    { clip: 'strike', n: 178, t: 3.0 },
    { clip: 'storm', n: 298, t: 5.625, hold: .010 },
  ],
  2: [{ clip: 'city', n: 636, t: 0, draw: 'landmark' }],
  3: [{ clip: 'mark', n: 478, t: 0, hold: .010 }],
  4: [{ clip: 'inside', n: 418, t: 0, hold: .008 }],
  5: [
    { clip: 'fire_a', n: 108, t: 0, zoom: [1.0, 1.06], fx: .45, fy: .5 },
    { clip: 'fire_b', n: 108, t: 1.5, zoom: [1.06, 1.0], fx: .6, fy: .5 },
    { clip: 'fire_c', n: 108, t: 3.0, zoom: [1.0, 1.07], fx: .7, fy: .7 },
    { clip: 'hot', n: 298, t: 4.5, hold: .010 },
  ],
}[SCENE];
const END = DUR - LEAD;
CUTS.forEach((c, i) => { c.t1 = CUTS[i + 1] ? CUTS[i + 1].t : END; });
const cutAt = (s) => CUTS.find((c) => s >= c.t && s < c.t1) || CUTS[CUTS.length - 1];
// flashes sit on real events: a bolt, the current reaching the cut end, sparks into hot metal
const FLASH = { 1: [], 2: [], 3: [], 4: [], 5: [[4.5, .8, '255,196,120']] }[SCENE];
const LINES = {
  1: { t0: .9, t1: 3.0, label: 'PCI CABLES INDUSTRIES', word: 'POWER NEEDS A PATH' },
  4: { t0: .5, t1: 3.05, label: 'PCI CABLES INDUSTRIES', word: 'INSIDE EVERY LINE' },
  5: { t0: .5, t1: 4.2, label: 'PCI CABLES INDUSTRIES', word: 'IT BEGINS WITH METAL' },
}[SCENE];
const TITLE_AT = { 1: 7.5, 2: 4.9, 3: 5.25, 4: 5.4, 5: 7.6 }[SCENE];

// option 1's cut: light bursts out of the cable's sawn end, crosses the dark and falls into the P, which lights
function jump(ctx, s) {
  if (s < 5.36 || s > 6.1) return;
  const c = 5.625, out = s < c, p = out ? prog(s, 5.36, c) ** 2.6 : 1 - E.outCubic(prog(s, c, 5.98)), k = out ? 0 : E.outCubic(prog(s, c, 5.9));
  const x = W * (.72 - .385 * k), y = H * (.5 - .03 * k), R = W * (.05 + 1.0 * p), a = (out ? Math.min(1, p * 1.6) : 1) * (1 - prog(s, 5.9, 6.1));
  const spot = (r, sy, amp) => {
    ctx.save(); ctx.translate(x, y); ctx.scale(1, sy); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
    g.addColorStop(0, `rgba(255,248,236,${amp})`); g.addColorStop(.14, `rgba(255,226,178,${amp * .92})`); g.addColorStop(.36, `rgba(255,150,46,${amp * .5})`); g.addColorStop(.68, `rgba(190,62,4,${amp * .14})`); g.addColorStop(1, 'rgba(120,30,0,0)');
    ctx.fillStyle = g; ctx.fillRect(-W * 2, -H * 2 / sy, W * 4, H * 4 / sy); ctx.restore();
  };
  ctx.save(); ctx.globalCompositeOperation = 'screen'; spot(R, 1, a); spot(W * (.25 + .9 * p), .035, a * .9); ctx.restore();
}

// ------------------------------------------------------------------ frames
const pad = (n) => String(n).padStart(4, '0');
async function grab(key, src) {
  if (S.imgs[key]?.src === src) return;
  const bm = await createImageBitmap(await (await fetch(src)).blob());
  S.imgs[key]?.bm.close(); S.imgs[key] = { src, bm };
}
const frameOf = (c, s) => clamp(Math.floor((s - c.t) * 60 + 1e-4), 0, c.n - 1);

async function prepare(t) {
  if (t < LEAD) { await grab('main', `assets/clips/lead/${pad(clamp(Math.floor(t * 60 + 1e-4), 0, 89))}.jpg`); return; }
  const s = t - LEAD, c = cutAt(s);
  await grab('main', `assets/clips/${c.clip}/${pad(frameOf(c, s))}.jpg`);
  if (SCENE === 2) await grab('mark', `assets/clips/landmark/${pad(markFrame(s))}.png`);
  if (SCENE === 4 && s >= 5) await grab('mark', `assets/clips/hot/${pad(Math.round(135 + 163 * (1 - (1 - prog(s, 5, END)) ** 1.9)))}.jpg`);
  if (SCENE === 5 && s >= 4.4) await grab('sparks', `assets/clips/sparks/${pad(clamp(Math.floor((s - 4.4) * 60), 0, 298))}.jpg`);
}
// the light sweep across the finished mark (landmark frames 3-45)
const SWEEP_AT = 4.6;
const markFrame = (s) => clamp(Math.floor((s - SWEEP_AT) * 30), 0, 47);

// ------------------------------------------------------------------ type
function shadowed(ctx, fn) { ctx.save(); ctx.shadowColor = 'rgba(0,4,10,.6)'; ctx.shadowBlur = 26 * k; ctx.shadowOffsetY = 2 * k; fn(); ctx.restore(); }
// darkens the way less exposure would: multiplied, eased, towards the scene's own shadow colour
const NIGHT = SCENE === 5 ? [34, 11, 3] : [4, 8, 18];
function shade(ctx, g, amount, [x, y, w, h] = [0, 0, W, H]) {
  for (let i = 0; i <= 12; i++) { const q = i / 12, e = q * q * q * (q * (q * 6 - 15) + 10) * amount; g.addColorStop(q, `rgb(${NIGHT.map((v) => Math.round(lerp(255, v, e ** (v < 8 ? .9 : 1)))).join(',')})`); }
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; ctx.fillStyle = g; ctx.fillRect(x, y, w, h); ctx.restore();
}
// the exhibition film's caption: a small orange label over one big line, lower left
function caption(ctx, s, c) {
  if (!c || s < c.t0 || s > c.t1) return;
  const a = E.outCubic(prog(s, c.t0, c.t0 + .55)) * (1 - E.inCubic(prog(s, c.t1 - .4, c.t1)));
  const x = MX, y = H - MX * 1.0, dy = (1 - E.outCubic(prog(s, c.t0, c.t0 + .7))) * 26 * k;
  shade(ctx, ctx.createLinearGradient(0, H * .46, 0, H * .98), a * .8);
  ctx.save(); ctx.translate(W * .17, H * .92); ctx.scale(1, .42); shade(ctx, ctx.createRadialGradient(0, 0, W * .62, 0, 0, 0), a * .7, [-W, -H * 3, W * 3, H * 5]); ctx.restore();
  ctx.save(); ctx.globalAlpha = a;
  shadowed(ctx, () => {
    M.text(ctx, c.label, x + 3 * k, y - 104 * k + dy * .6, M.font(30 * k, 500, 'UI'), LABEL, 'left', 30 * k * .16);
    M.text(ctx, c.word, x, y + dy, M.font(100 * k, 800, 'Display'), WHITE, 'left', 0);
  });
  ctx.restore();
}
// the closing line: place and year, with a thin orange rule drawing between them
function title(ctx, s, { x, y, align = 'center', size = 40 }) {
  const a = E.outCubic(prog(s, TITLE_AT, TITLE_AT + .7)); if (a <= 0) return;
  const f = M.font(size * k, 600, 'UI'), tr = size * k * .2, L = SCENE === 2 ? 'WEST BENGAL, INDIA' : 'DANKUNI, WEST BENGAL', R = 'SINCE 2013', gap = 86 * k;
  const w = (str) => M.layout(ctx, str, f, tr).width; const wl = w(L), wr = w(R), all = wl + gap + wr, x0 = align === 'center' ? x - all / 2 : x;
  const b = E.outCubic(prog(s, TITLE_AT + .3, TITLE_AT + 1.0)), r = E.inOutCubic(prog(s, TITLE_AT + .1, TITLE_AT + .7));
  shadowed(ctx, () => {
    ctx.save(); ctx.globalAlpha = a; M.text(ctx, L, x0 - (1 - a) * 18 * k, y, f, WHITE, 'left', tr); ctx.restore();
    ctx.save(); ctx.globalAlpha = b; M.text(ctx, R, x0 + wl + gap + (1 - b) * 18 * k, y, f, LABEL, 'left', tr); ctx.restore();
  });
  ctx.fillStyle = ORANGE; const h = size * .95 * k * r; ctx.fillRect(x0 + wl + gap / 2 - 1.5 * k - tr / 2, y - size * .36 * k - h / 2, 3 * k, h);
}
// the exhibition film's chapter bar, 01 ARRIVAL live, carried on from the lead-in
const HOST = [['01', 'ARRIVAL', 0, 12], ['02', 'THE MAKING', 12, 42], ['03', 'THE RANGE', 42, 63], ['04', 'PROOF', 63, 75], ['05', 'TRUSTED BY', 75, 111], ['06', 'REACH', 111, 118.5]];
function hostBar(ctx, fill) {
  const y = MX * .62, w = W - 2 * MX, gap = 18 * k, total = 118.5; let x = MX;
  for (const [n, name, t0, t1] of HOST) {
    const sw = (w - gap * (HOST.length - 1)) * (t1 - t0) / total, live = t0 === 0, a = live ? 1 : .38;
    ctx.fillStyle = 'rgba(232,238,244,.22)'; ctx.fillRect(x, y, sw, 2 * k);
    if (live) { ctx.fillStyle = ORANGE; ctx.fillRect(x, y, sw * fill, 2 * k); }
    shadowed(ctx, () => {
      M.text(ctx, n, x, y - 14 * k, M.font(23 * k, 700, 'Display'), live ? ORANGE : `rgba(255,169,74,${a})`, 'left', 0);
      M.text(ctx, name, x + 38 * k, y - 14 * k, M.font(22 * k, 500, 'UI'), `rgba(244,246,248,${a})`, 'left', 19 * k * .16);
    });
    x += sw + gap;
  }
}

// ------------------------------------------------------------------ pictures
function plate(ctx, c, s) {
  const n = c.n / 60, q = clamp((s - c.t) / (c.t1 - c.t)); let z = c.zoom ? lerp(c.zoom[0], c.zoom[1], q) : 1;
  if (c.hold && s - c.t > n) z += (s - c.t - n) * c.hold;                 // past the last 3D frame: a barely moving push
  ctx.save(); M.zoomAbout(ctx, z, W * (c.fx ?? .5), H * (c.fy ?? .5)); ctx.drawImage(S.imgs.main.bm, 0, 0, W, H); ctx.restore();
  if (!c.zoom) return;                                                    // footage only: edges fall away, the chapter bar keeps its ground
  shade(ctx, ctx.createRadialGradient(W * .5, H * .5, H * .5, W * .5, H * .5, H * 1.12), .7);
  shade(ctx, ctx.createLinearGradient(0, H * .24, 0, H * .02), .92);
}
function markImg(ctx, cx, base, w, alpha = 1, edge = null) {
  // landmark frames are 1400x940; the mark's foot sits at 82% of the height
  const im = S.imgs.mark?.bm; if (!im) return; const h = w * im.height / im.width;
  ctx.save(); ctx.globalAlpha *= alpha;
  if (edge) { ctx.shadowColor = edge; ctx.shadowBlur = 20 * k; ctx.drawImage(im, cx - w / 2, base - h * .823, w, h); ctx.shadowBlur = 7 * k; }
  ctx.drawImage(im, cx - w / 2, base - h * .823, w, h); ctx.restore();
}
// option 2: the real Kolkata aerial, its horizon held level and low; the sunrise and the mark locked to that horizon
function landmark(ctx, s) {
  const i = clamp(s * 24, 0, 255), a = S.track.M[Math.floor(i)], b = S.track.M[Math.min(Math.floor(i) + 1, 255)], f = i % 1;
  const P = (m) => [m[0][0] * 1630 + m[0][1] * 75 + m[0][2], m[1][0] * 1630 + m[1][1] * 75 + m[1][2]];
  const pa = P(a), pb = P(b), px = lerp(pa[0], pb[0], f), py = lerp(pa[1], pb[1], f), rot = lerp(Math.atan2(a[1][0], a[0][0]), Math.atan2(b[1][0], b[0][0]), f);
  const z = lerp(1.06, 1.12, E.inOutSine(prog(s, 0, END))), YH = 650 * k, ax = (960 + (px - 960) * z) * k;   // the anchor (a far tower) on screen
  ctx.fillStyle = '#d9a85e'; ctx.fillRect(0, 0, W, H);
  // sky: the sun stands behind the mark
  const cx = ax - 185 * k, sw = 3022 * k * z * .98, sh = 756 * k * z * .98;
  ctx.drawImage(S.sky, cx - sw * .5, YH - sh * (710 / 756) + 8 * k, sw, sh);
  // the sun's own glow, breathing up as the mark clears the roofs
  const up = E.inOutCubic(prog(s, .9, 4.1)), glow = ctx.createRadialGradient(cx, YH - 30 * k, 0, cx, YH - 30 * k, 760 * k);
  glow.addColorStop(0, `rgba(255,214,140,${.42 + .2 * up})`); glow.addColorStop(.35, `rgba(255,176,86,${.20 + .1 * up})`); glow.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.fillStyle = glow; ctx.fillRect(0, 0, W, H); ctx.restore();
  // the mark climbs out of the haze behind the city
  const mw = 1010 * k * z / 1.06, rise = (1 - up) * 640 * k;
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, W, YH + 26 * k); ctx.clip();
  if (up > 0) markImg(ctx, cx, YH + 10 * k + rise, mw, .94, 'rgba(74,34,4,.34)');
  // air between us and it: warm at the foot, clear at the top
  const air = ctx.createLinearGradient(0, YH - 420 * k, 0, YH + 20 * k); air.addColorStop(0, 'rgba(236,178,104,0)'); air.addColorStop(.72, 'rgba(236,176,100,.07)'); air.addColorStop(1, 'rgba(232,168,92,.46)');
  ctx.fillStyle = air; ctx.fillRect(0, 0, W, YH + 26 * k); ctx.restore();
  // the city, feathered into the haze at its horizon
  const o = S.buf, c = o.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
  c.save(); c.translate(ax, YH); c.rotate(-rot); c.scale(z * k, z * k); c.drawImage(S.imgs.main.bm, -px, -py); c.restore();
  c.globalCompositeOperation = 'destination-in'; const m = c.createLinearGradient(0, YH - 16 * k, 0, YH + 34 * k); m.addColorStop(0, 'rgba(0,0,0,0)'); m.addColorStop(1, '#000'); c.fillStyle = m; c.fillRect(0, 0, W, H);
  ctx.drawImage(o, 0, 0);
  // light spilling over the roofs under the sun
  ctx.save(); ctx.globalCompositeOperation = 'screen'; const spill = ctx.createRadialGradient(cx, YH, 0, cx, YH, 620 * k); spill.addColorStop(0, `rgba(255,170,80,${.30 + .12 * up})`); spill.addColorStop(1, 'rgba(255,150,60,0)');
  ctx.fillStyle = spill; ctx.fillRect(0, 0, W, H); ctx.restore();
  const v = ctx.createLinearGradient(0, H * .74, 0, H); v.addColorStop(0, 'rgba(4,8,16,0)'); v.addColorStop(1, 'rgba(4,8,16,.72)'); ctx.fillStyle = v; ctx.fillRect(0, H * .74, W, H * .26);
  const tv = ctx.createLinearGradient(0, 0, 0, H * .20); tv.addColorStop(0, 'rgba(8,20,38,.78)'); tv.addColorStop(.4, 'rgba(8,20,38,.52)'); tv.addColorStop(1, 'rgba(10,24,44,0)'); ctx.fillStyle = tv; ctx.fillRect(0, 0, W, H * .20);
}

function draw(ctx, u, t) {
  ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
  if (t < LEAD) { ctx.drawImage(S.imgs.main.bm, 0, 0, W, H); return; }     // its own chapter bar is baked in
  const s = t - LEAD, c = cutAt(s);
  if (SCENE === 2) landmark(ctx, s); else plate(ctx, c, s);
  if (SCENE === 5 && s >= 4.4) {                                          // real sparks fall across the hot metal and die with it
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = .9 * (1 - E.inOutSine(prog(s, 6.2, 8.6))); if (S.imgs.sparks) ctx.drawImage(S.imgs.sparks.bm, 0, 0, W, H); ctx.restore();
  }
  if (SCENE === 4 && s >= 5) {                                           // the mark beside the conductor it was inside, last of its heat fading
    const a = E.outCubic(prog(s, 5.0, 6.0)), z = .585 * k, o = (S.buf ??= new OffscreenCanvas(W, H)), c = o.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.globalCompositeOperation = 'source-over'; c.clearRect(0, 0, W, H);
    const X = 190, Y = 0, CW = 1570, CH = 920, g0 = lerp(.965, .905, prog(s, 5, 6.2)), soft = (g, q0, q1, w0, w1) => { for (let i = 0; i <= 8; i++) { const e = E.inOutSine(i / 8); g.addColorStop(q0 + (q1 - q0) * i / 8, `rgba(0,0,0,${lerp(w0, w1, e)})`); } };
    c.filter = 'contrast(1.07) brightness(1.22)'; c.drawImage(S.imgs.mark.bm, X, Y, CW, CH, 0, 0, CW * z, CH * z); c.filter = 'none';   // its studio's faint air clips to black, so no plate shows on a bright screen
    c.globalCompositeOperation = 'destination-in';
    let m = c.createLinearGradient(0, 0, 0, CH * z); soft(m, 0, .13, 0, 1); soft(m, g0, g0 + .035, 1, 0); c.fillStyle = m; c.fillRect(0, 0, W, H);
    m = c.createLinearGradient(0, 0, CW * z, 0); soft(m, 0, .115, 0, 1); soft(m, .90, 1, 1, 0); c.fillStyle = m; c.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalCompositeOperation = 'screen'; ctx.globalAlpha = a; ctx.drawImage(o, 0, 0, CW * z, CH * z, W * .735 - (972 - X) * z + (1 - a) * 40 * k, H * .665 - (830 - Y) * z, CW * z, CH * z); ctx.restore();
  }
  if (SCENE === 1) jump(ctx, s);
  for (const [at, amp, col] of FLASH) { const q = prog(s, at, at + .42); if (s >= at && q < 1) { ctx.fillStyle = `rgba(${col},${amp * (1 - E.outCubic(q))})`; ctx.fillRect(0, 0, W, H); } }
  caption(ctx, s, LINES);
  if (SCENE === 4) title(ctx, s, { x: W * .735, y: H * .80, size: 27 });
  else if (SCENE === 2) title(ctx, s, { x: W / 2, y: H - 74 * k, size: 40 });
  else { shade(ctx, ctx.createLinearGradient(0, H * .84, 0, H * .97), .88 * E.outCubic(prog(s, TITLE_AT - .2, TITLE_AT + .6))); title(ctx, s, { x: W / 2, y: H - 58 * k, size: 34 }); }
  hostBar(ctx, lerp(.625, 1, s / END));
  // out: the last half second dips, only because this is a stand-alone sample
  const f = E.inCubic(prog(t, DUR - .35, DUR)); if (f > 0) { ctx.fillStyle = `rgba(0,0,0,${f})`; ctx.fillRect(0, 0, W, H); }
}

M.film({
  samples: 1, fonts: ['600 40px Display', '600 40px UI'], hits: [],
  init: async () => {
    if (SCENE === 2) {
      S.sky = await createImageBitmap(await (await fetch('assets/sky.jpg')).blob()); S.track = await (await fetch('assets/track_city.json')).json();
      S.buf = new OffscreenCanvas(W, H);
    }
  }, prepare, draw,
});
