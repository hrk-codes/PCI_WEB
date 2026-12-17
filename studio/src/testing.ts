import * as T from 'three'
import { conductorMaterials } from '@/lib/conductor-models'
import type { Shot } from '@/lib/hero-film/studio-set'
import { drift, ease, easeInOut, easeOut, lerp, mulberry, span } from './util'
import { createWorksSet, weathered } from './works'

/**
 * Making 05 and 06: PCI's test bay (a breaking-load test on an ACSR sample in a universal testing machine, the load
 * climbing on the console until the strands part) and dispatch (a finished cable winding onto a stencilled drum).
 * Illustrative sets, not drawings of PCI's actual equipment. Pure functions of local time.
 */

export const BREAK_AT = 4.5            // local seconds: the sample parts on the downbeat (b50)
export const PEAK_KN = 131.4
/** Load on the sample at local time t, in kN: seating, elastic, then yield, then the break. */
export function loadAt(t: number) {
  if (t >= BREAK_AT) return PEAK_KN * Math.max(0, 1 - (t - BREAK_AT) / .12)
  const x = span(t, .35, BREAK_AT)
  const c = x < .72 ? x / .72 * .9 : .9 + .1 * Math.sin((x - .72) / .28 * Math.PI / 2)
  return PEAK_KN * c
}

function canvasTex(w: number, h: number, draw: (g: CanvasRenderingContext2D) => void) {
  const c = document.createElement('canvas'); c.width = w; c.height = h
  draw(c.getContext('2d')!)
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8
  return { tex, canvas: c }
}

/** One helical wire of a stranded conductor, along +y from y0 to y1. */
function helix(radius: number, lay: number, phase: number, rw: number, y0: number, y1: number) {
  class Curve extends T.Curve<T.Vector3> {
    getPoint(u: number, target = new T.Vector3()) {
      const y = lerp(y0, y1, u), a = phase + (y - y0) / lay * Math.PI * 2
      return target.set(Math.cos(a) * radius, y, Math.sin(a) * radius)
    }
  }
  return new T.TubeGeometry(new Curve(), Math.max(8, Math.round((y1 - y0) / lay * 48)), rw, 10, false)
}

// ------------------------------------------------------------------------------------------------ test bay
export function createTestingShot(renderer: T.WebGLRenderer): Shot {
  renderer.localClippingEnabled = true
  const FLOOR = -3.4
  const set = createWorksSet(renderer, { floorY: FLOOR, haze: .016, columns: true, envIntensity: .6 })
  const { scene } = set
  const disposers: (() => void)[] = []
  const blue = weathered(0x2c5f8c, { metalness: .3, roughness: .45, repeat: 1.2, wear: 3 })
  const grey = weathered(0xc9ced2, { metalness: .2, roughness: .45, repeat: 1.2, wear: 2 })
  const chrome = new T.MeshStandardMaterial({ color: 0xdfe4e8, metalness: 1, roughness: .12 })
  const dark = weathered(0x2a2f34, { metalness: .8, roughness: .45, repeat: 2, wear: 4 })
  const box = (w: number, h: number, d: number, m: T.Material, x: number, y: number, z: number, parent: T.Object3D = scene) => {
    const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); parent.add(o); return o
  }

  // The universal testing machine: base, two chrome screw columns, a fixed top head and a moving crosshead.
  const BASE_TOP = FLOOR + 1.3
  box(3.6, 1.3, 1.6, blue, 0, FLOOR + .65, 0)
  box(3.8, .12, 1.8, dark, 0, BASE_TOP + .06, 0)
  const colGeo = new T.CylinderGeometry(.13, .13, 7.4, 32)
  for (const x of [-1.25, 1.25]) {
    const c = new T.Mesh(colGeo, chrome); c.position.set(x, BASE_TOP + 3.7, 0); scene.add(c)
    for (let k = 0; k < 40; k++) { const r = new T.Mesh(new T.TorusGeometry(.13, .012, 6, 24).rotateX(Math.PI / 2), chrome); r.position.set(x, BASE_TOP + .2 + k * .18, 0); scene.add(r) }
  }
  box(3.4, .8, 1.3, blue, 0, BASE_TOP + 7.2, 0)
  const cross = new T.Group(); scene.add(cross)
  box(3.2, .55, 1.15, grey, 0, 0, 0, cross)
  for (const x of [-1.25, 1.25]) { const n = new T.Mesh(new T.CylinderGeometry(.26, .26, .62, 24), dark); n.position.set(x, 0, 0); cross.add(n) }
  // Wedge grips: a housing with two serrated jaws closing on the sample.
  const grip = (parent: T.Object3D, y: number, flip: number) => {
    const g = new T.Group(); g.position.y = y; parent.add(g)
    box(.8, .9, .7, dark, 0, 0, 0, g)
    box(.9, .14, .8, grey, 0, flip * .5, 0, g)
    for (const s of [-1, 1]) box(.18, .7, .5, chrome, s * .16, -flip * .05, 0, g)
    return g
  }
  const GRIP_LO = BASE_TOP + .55
  grip(scene, GRIP_LO, -1)
  const upperGrip = grip(cross, -.75, 1)
  // A guard and the PCI plate on the base.
  const plate = canvasTex(1024, 256, g => {
    g.fillStyle = '#d9dee2'; g.fillRect(0, 0, 1024, 256)
    g.fillStyle = '#fd8b01'; g.fillRect(0, 0, 18, 256)
    g.fillStyle = '#16202a'; g.font = '700 92px Display'; g.textBaseline = 'middle'; g.fillText('PCI CABLES', 60, 100)
    g.font = '500 44px UI'; g.fillStyle = '#3b4a58'; g.fillText('QUALITY LAB  ·  TENSILE 600 kN', 62, 190)
  })
  const plateMesh = new T.Mesh(new T.PlaneGeometry(1.9, .475), new T.MeshStandardMaterial({ map: plate.tex, roughness: .45, metalness: .2 }))
  plateMesh.position.set(0, FLOOR + .7, .81); scene.add(plateMesh)
  disposers.push(() => plate.tex.dispose())

  // The sample: ACSR, 7 galvanised steel wires and two aluminium layers (12 + 18), held between the grips.
  // Each wire is drawn twice, below and above its own fracture height (clipped), so the halves can part.
  const metals = conductorMaterials()
  const RW = .03, Y0 = GRIP_LO - .2, Y1 = BASE_TOP + 4.6
  const YB = lerp(GRIP_LO + .45, Y1 - 1.6, .42)            // where it parts
  const rnd = mulberry(404)
  const lower = new T.Group(), upper = new T.Group(); scene.add(lower); cross.add(upper)
  const wires: { lo: T.Mesh, hi: T.Mesh, outer: number, a: number, yb: number, plane: T.Plane }[] = []
  const layers: [number, number, number, T.MeshPhysicalMaterial][] = [[0, 1, 0, metals.steel], [2 * RW, 6, .9, metals.steel], [4 * RW, 12, -1.3, metals.aluminium], [6 * RW, 18, 1.7, metals.aluminium]]
  layers.forEach(([r, n, lay, mat], li) => {
    for (let k = 0; k < n; k++) {
      const phase = k / n * Math.PI * 2
      const geo = r === 0 ? new T.CylinderGeometry(RW, RW, Y1 - Y0, 12).translate(0, (Y0 + Y1) / 2, 0) : helix(r, lay * (Y1 - Y0) / 2.2, phase, RW, Y0, Y1)
      const yb = YB + (rnd() - .5) * (li === 0 ? .03 : .16)   // ragged, staggered fracture
      const mLo = mat.clone(); mLo.clippingPlanes = [new T.Plane(new T.Vector3(0, -1, 0), yb)]
      const mHi = mat.clone(); mHi.clippingPlanes = [new T.Plane(new T.Vector3(0, 1, 0), -yb)]
      const lo = new T.Mesh(geo, mLo), hi = new T.Mesh(geo, mHi)
      lower.add(lo); upper.add(hi)
      wires.push({ lo, hi, outer: li, a: phase, yb, plane: mHi.clippingPlanes[0] })
      disposers.push(() => { geo.dispose(); mLo.dispose(); mHi.dispose() })
    }
  })
  // The upper half rides in the crosshead group: offset it so it sits at world height while the crosshead moves.
  const CROSS_Y0 = Y1 + 1.1
  upper.position.y = -CROSS_Y0

  // The break: a burst of hot fragments and a flash at the fracture.
  const sparkCount = 220
  const sparkGeo = new T.BufferGeometry(); const sp = new Float32Array(sparkCount * 3)
  sparkGeo.setAttribute('position', new T.BufferAttribute(sp, 3))
  const sparkMat = new T.PointsMaterial({ color: 0xffc27a, size: .05, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })
  const sparks = new T.Points(sparkGeo, sparkMat); sparks.frustumCulled = false; scene.add(sparks)
  const sv = Array.from({ length: sparkCount }, () => {
    const a = rnd() * Math.PI * 2, up = (rnd() - .35) * 3
    return new T.Vector3(Math.cos(a) * (2 + rnd() * 4), up, Math.sin(a) * (2 + rnd() * 4))
  })
  const flash = new T.PointLight(0xffd6a8, 0, 9, 2); flash.position.set(0, YB, .3); scene.add(flash)

  // The console: a desk and a monitor drawing the live load-extension curve.
  const desk = new T.Group(); desk.position.set(-3.3, FLOOR, 2.1); desk.rotation.y = .75; scene.add(desk)
  box(2.4, 1.5, 1.1, grey, 0, .75, 0, desk)
  box(2.5, .08, 1.2, dark, 0, 1.54, 0, desk)
  box(.12, .7, .12, dark, 0, 1.9, -.25, desk)
  const screen = canvasTex(1280, 800, () => {})
  const screenMat = new T.MeshBasicMaterial({ map: screen.tex, toneMapped: false, color: 0xd8d8d8 })
  const monitor = new T.Mesh(new T.PlaneGeometry(1.9, 1.19), screenMat); monitor.position.set(0, 2.75, -.2); monitor.rotation.x = -.08; desk.add(monitor)
  box(2.0, 1.29, .07, dark, 0, 2.75, -.25, desk).rotation.x = -.08
  const screenGlow = new T.PointLight(0x8fc4ff, 3, 4, 2); screenGlow.position.set(0, 2.7, .6); desk.add(screenGlow)
  disposers.push(() => { screen.tex.dispose(); screenMat.dispose() })
  const g = screen.canvas.getContext('2d')!
  function drawScreen(t: number) {
    const W = 1280, H = 800
    g.fillStyle = '#071019'; g.fillRect(0, 0, W, H)
    g.fillStyle = '#0d1b28'; g.fillRect(0, 0, W, 92)
    g.fillStyle = '#fd8b01'; g.fillRect(0, 0, 10, 92)
    g.textBaseline = 'middle'
    g.fillStyle = '#e8eef4'; g.font = '700 40px Display'; g.fillText('PCI CABLES  ·  QUALITY LAB', 36, 47)
    g.fillStyle = '#8fa3b6'; g.font = '500 30px UI'; g.textAlign = 'right'; g.fillText('BREAKING LOAD  ·  ACSR', W - 36, 47); g.textAlign = 'left'
    // the plot
    const x0 = 90, y0 = H - 90, pw = 760, ph = 560
    g.strokeStyle = 'rgba(143,163,182,.25)'; g.lineWidth = 2
    for (let k = 0; k <= 5; k++) { g.beginPath(); g.moveTo(x0, y0 - ph * k / 5); g.lineTo(x0 + pw, y0 - ph * k / 5); g.stroke() }
    for (let k = 0; k <= 6; k++) { g.beginPath(); g.moveTo(x0 + pw * k / 6, y0); g.lineTo(x0 + pw * k / 6, y0 - ph); g.stroke() }
    g.fillStyle = '#8fa3b6'; g.font = '500 24px UI'; g.fillText('kN', x0 - 60, y0 - ph - 10); g.fillText('EXTENSION', x0 + pw - 150, y0 + 40)
    g.strokeStyle = '#ffa94a'; g.lineWidth = 5; g.beginPath()
    const end = Math.min(t, BREAK_AT + .12)
    for (let k = 0; k <= 160; k++) {
      const tt = end * k / 160, f = loadAt(tt) / 150
      const px = x0 + pw * span(tt, .35, BREAK_AT + .12) * .95, py = y0 - ph * f
      if (k) g.lineTo(px, py); else g.moveTo(px, py)
    }
    g.stroke()
    // the readout
    const kn = t < BREAK_AT ? loadAt(t) : PEAK_KN
    g.fillStyle = '#8fa3b6'; g.font = '500 28px UI'; g.fillText(t < BREAK_AT ? 'LOAD' : 'PEAK LOAD', 900, 200)
    g.fillStyle = '#ffffff'; g.font = '700 110px Display'; g.fillText(kn.toFixed(1), 892, 300)
    g.fillStyle = '#ffa94a'; g.font = '700 44px Display'; g.fillText('kN', 900, 380)
    if (t >= BREAK_AT) {
      g.fillStyle = Math.floor((t - BREAK_AT) * 6) % 2 ? '#fd8b01' : '#ffb347'
      g.fillRect(900, 450, 300, 76); g.fillStyle = '#071019'; g.font = '700 40px Display'; g.fillText('BREAK', 960, 490)
    }
    screen.tex.needsUpdate = true
  }

  // Behind the machine, across the bay: a backlit sign, soft in the depth of field.
  const sign = canvasTex(2048, 512, g2 => {
    g2.fillStyle = '#0b1622'; g2.fillRect(0, 0, 2048, 512)
    g2.fillStyle = '#fd8b01'; g2.fillRect(0, 0, 2048, 14)
    g2.textBaseline = 'middle'; g2.textAlign = 'center'
    g2.fillStyle = '#eef3f7'; g2.font = '700 150px Display'; g2.fillText('IN-HOUSE TESTING', 1024, 230)
    g2.fillStyle = '#ffa94a'; g2.font = '500 64px UI'; g2.fillText('PCI CABLES INDUSTRIES  ·  QUALITY LAB', 1024, 390)
  })
  const signMesh = new T.Mesh(new T.PlaneGeometry(12, 3), new T.MeshBasicMaterial({ map: sign.tex, toneMapped: false, color: 0x9a9a9a }))
  signMesh.position.set(1.5, FLOOR + 9.5, -14); scene.add(signMesh)
  disposers.push(() => sign.tex.dispose())
  // A safety line on the floor round the machine.
  const hatch = canvasTex(512, 64, g2 => { for (let k = 0; k < 16; k++) { g2.fillStyle = k % 2 ? '#1a1a1a' : '#e8b400'; g2.beginPath(); g2.moveTo(k * 32, 64); g2.lineTo(k * 32 + 32, 0); g2.lineTo(k * 32 + 64, 0); g2.lineTo(k * 32 + 32, 64); g2.fill() } })
  hatch.tex.wrapS = T.RepeatWrapping; hatch.tex.repeat.set(6, 1)
  const hatchMat = new T.MeshStandardMaterial({ map: hatch.tex, roughness: .7 })
  for (const [w, x, z, r] of [[6, 0, 2.2, 0], [6, 0, -2.2, 0], [4.4, -3, 0, Math.PI / 2], [4.4, 3, 0, Math.PI / 2]] as const) {
    const m = new T.Mesh(new T.PlaneGeometry(w, .22).rotateX(-Math.PI / 2), hatchMat); m.rotation.y = r; m.position.set(x, FLOOR + .01, z); scene.add(m)
  }
  disposers.push(() => hatch.tex.dispose())

  scene.traverse(o => { if (o instanceof T.Mesh) { o.castShadow = o !== signMesh && o !== monitor; o.receiveShadow = true } })
  set.key.position.set(5, 10, 7); set.key.intensity = 2.6
  set.rim.position.set(-6, 6, -7); set.rim.intensity = 3
  const work = new T.SpotLight(0xfff0dc, 26, 18, .5, .6, 1.6); work.position.set(2.5, 8, 4); work.target.position.set(0, YB, 0); scene.add(work, work.target)

  const target = new T.Vector3(), focus = new T.Vector3()
  return {
    scene,
    frame(t, camera, look) {
      camera.fov = 34
      // After the break the action runs in slow motion: s is the physical time of the parted sample.
      const s = t < BREAK_AT ? 0 : (t - BREAK_AT) * .45
      const stretch = .1 * span(t, .35, BREAK_AT)
      const recoil = t < BREAK_AT ? 0 : .65 * easeOut(s / .35)
      cross.position.y = CROSS_Y0 + stretch + recoil + (t >= BREAK_AT ? s * .05 : 0)
      upperGrip.position.y = -.75
      // The strands neck and part: lower ends splay a little (birdcaging), the upper half kicks up and sways.
      wires.forEach(w => {
        if (w.outer === 0) return
        const k = t < BREAK_AT ? 0 : easeOut(s / .3) * (.012 + w.outer * .008)
        w.lo.rotation.set(Math.sin(w.a) * k, 0, -Math.cos(w.a) * k)
        w.hi.rotation.set(-Math.sin(w.a) * k * .7, 0, Math.cos(w.a) * k * .7)
      })
      // Clipping planes are in world space: the upper halves' planes ride up with the crosshead.
      // The sample stretches with the crosshead before the break (it is held by both grips), so only the recoil parts it.
      upper.position.y = -CROSS_Y0 - stretch
      const off = cross.position.y - CROSS_Y0 - stretch
      wires.forEach(w => { w.plane.constant = -(w.yb + off) })
      upper.rotation.z = t < BREAK_AT ? 0 : Math.sin(s * 9) * .02 * Math.exp(-s * 3)
      // sparks
      sparks.visible = t >= BREAK_AT && s < .9
      if (sparks.visible) sv.forEach((v, i) => { const a = s * (.6 + (i % 7) * .1); sp[i * 3] = v.x * a; sp[i * 3 + 1] = YB + v.y * a - 4.9 * a * a; sp[i * 3 + 2] = v.z * a })
      sparkGeo.attributes.position.needsUpdate = true
      sparkMat.opacity = 1 - span(s, .2, .9)
      flash.intensity = t >= BREAK_AT ? 14 * Math.exp(-s / .05) : 0
      drawScreen(t)
      // Camera: close on the strands under load, easing back to the machine and the console; a jolt on the break.
      const u = easeInOut(span(t, 0, 4.4))
      const shake = t >= BREAK_AT ? Math.exp(-(t - BREAK_AT) * 5) * .06 : 0
      // Square on between the two columns, so they frame the sample at the edges and never cross it.
      camera.position.set(lerp(.35, -.4, u) + drift(t * .4, 81) * .02 + Math.sin(t * 61) * shake, lerp(YB + .15, YB + .75, u) + Math.sin(t * 53) * shake, lerp(2.2, 4.3, u))
      target.set(0, lerp(YB + .02, YB + .3, u), 0)
      if (t > BREAK_AT) target.y += .25 * ease((t - BREAK_AT) / 1.2)
      camera.up.set(0, 1, 0); camera.lookAt(target)
      camera.updateProjectionMatrix()
      focus.set(0, YB, 0)
      look.setDepthOfField(camera.position.distanceTo(focus), lerp(.0009, .0006, u), .008)
      look.setAo(.8, .6)
      look.setBloom(.22, 1.2, .62)
      look.setFlare(.5, .5, 0)
    },
    dispose() { disposers.forEach(d => d()); set.dispose() },
  }
}

// ------------------------------------------------------------------------------------------------ dispatch
export function createDispatchShot(renderer: T.WebGLRenderer): Shot {
  const FLOOR = -3.3
  const set = createWorksSet(renderer, { floorY: FLOOR, haze: .018, columns: true })
  const { scene } = set
  const disposers: (() => void)[] = []
  const R_FL = 2.9, R_BAR = 1.25, HALF = 1.7, TUBE = .13
  // Flange face: sawn planks with a white stencil, and a plain plank texture for the rim.
  const rndW = mulberry(808)
  const planks = (g: CanvasRenderingContext2D, s: number) => {
    for (let k = 0; k < 9; k++) {
      const x = k * s / 9, tone = 120 + rndW() * 30
      g.fillStyle = `rgb(${tone + 40},${tone + 6},${tone - 40})`; g.fillRect(x, 0, s / 9, s)
      for (let j = 0; j < 60; j++) { g.strokeStyle = `rgba(60,30,10,${.05 + rndW() * .1})`; g.lineWidth = 1 + rndW() * 2; const gx = x + rndW() * s / 9; g.beginPath(); g.moveTo(gx, 0); g.bezierCurveTo(gx + 6, s * .3, gx - 6, s * .6, gx + 3, s); g.stroke() }
      g.fillStyle = 'rgba(25,12,4,.8)'; g.fillRect(x, 0, 4, s)
    }
  }
  const face = canvasTex(1024, 1024, g => {
    planks(g, 1024)
    g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = 'rgba(244,244,238,.92)'
    g.font = '700 150px Display'; g.fillText('PCI', 512, 330)
    g.font = '700 74px Display'; g.fillText('CABLES INDUSTRIES', 512, 450)
    g.font = '500 44px UI'; g.fillText('DANKUNI  ·  WEST BENGAL', 512, 540)
    g.font = '600 40px UI'; g.fillText('3C × 300 SQ.MM  ·  11 kV  ·  500 M', 512, 640)
    g.strokeStyle = 'rgba(244,244,238,.9)'; g.lineWidth = 10
    g.beginPath(); g.arc(512, 512, 120, Math.PI * .15, Math.PI * .85); g.stroke()   // "roll this way"
    g.beginPath(); g.moveTo(400, 600); g.lineTo(440, 560); g.lineTo(450, 620); g.closePath(); g.fillStyle = 'rgba(244,244,238,.9)'; g.fill()
    g.fillStyle = '#1c120a'; g.beginPath(); g.arc(512, 512, 70, 0, Math.PI * 2); g.fill()                // the arbor hole
  })
  const rim = canvasTex(1024, 128, g => planks(g, 1024))
  rim.tex.wrapS = T.RepeatWrapping; rim.tex.repeat.set(4, 1)
  const faceMat = new T.MeshStandardMaterial({ map: face.tex, roughness: .8 })
  const rimMat = new T.MeshStandardMaterial({ map: rim.tex, roughness: .85 })
  const plainFace = canvasTex(512, 512, g => planks(g, 512))
  const plainMat = new T.MeshStandardMaterial({ map: plainFace.tex, roughness: .8 })
  disposers.push(() => { face.tex.dispose(); rim.tex.dispose(); plainFace.tex.dispose() })
  const sheath = new T.MeshPhysicalMaterial({ color: 0x121416, roughness: .32, clearcoat: .6, clearcoatRoughness: .25, metalness: 0 })
  const steel = weathered(0x8a9298, { metalness: .85, roughness: .35 })
  const blue = weathered(0x2c5f8c, { metalness: .3, roughness: .5 })

  /** A cable drum along x: two flanges, barrel, `layers` full layers of turns, an optional partial top layer. */
  function drum(face: T.Material, layers: number) {
    const d = new T.Group()
    for (const s of [-1, 1]) {
      const fl = new T.Mesh(new T.CylinderGeometry(R_FL, R_FL, .2, 96).rotateZ(Math.PI / 2), [rimMat, plainMat, plainMat])
      fl.position.x = s * (HALF + .1); d.add(fl)
      const disc = new T.Mesh(new T.CircleGeometry(R_FL - .02, 96).rotateY(s * Math.PI / 2), s > 0 ? face : plainMat)
      disc.position.x = s * (HALF + .201); d.add(disc)
    }
    const barrel = new T.Mesh(new T.CylinderGeometry(R_BAR, R_BAR, HALF * 2, 64).rotateZ(Math.PI / 2), plainMat); d.add(barrel)
    const turns = Math.floor(HALF * 2 / (TUBE * 2))
    const turnGeos: T.TorusGeometry[] = []
    for (let L = 0; L < layers; L++) {
      const r = R_BAR + TUBE + L * TUBE * 1.85
      const geo = new T.TorusGeometry(r, TUBE, 14, 120).rotateY(Math.PI / 2); turnGeos.push(geo)
      const inst = new T.InstancedMesh(geo, sheath, turns); const m = new T.Matrix4()
      for (let k = 0; k < turns; k++) { m.makeTranslation(-HALF + TUBE + k * TUBE * 2 + (L % 2) * TUBE * .5, 0, 0); inst.setMatrixAt(k, m) }
      d.add(inst)
    }
    disposers.push(() => turnGeos.forEach(g => g.dispose()))
    return d
  }
  const LAYERS = 5
  const hero = drum(faceMat, LAYERS); hero.position.set(0, FLOOR + R_FL + .2, 0); scene.add(hero)
  // The top layer winding on: turns appear as the traverse walks across.
  const topR = R_BAR + TUBE + LAYERS * TUBE * 1.85
  const topGeo = new T.TorusGeometry(topR, TUBE, 14, 120).rotateY(Math.PI / 2)
  const TURNS = Math.floor(HALF * 2 / (TUBE * 2))
  const top = new T.InstancedMesh(topGeo, sheath, TURNS); { const m = new T.Matrix4(); for (let k = 0; k < TURNS; k++) { m.makeTranslation(-HALF + TUBE + k * TUBE * 2, 0, 0); top.setMatrixAt(k, m) } }
  hero.add(top)
  disposers.push(() => topGeo.dispose())
  // The incoming cable: from a guide sheave behind, onto the top of the drum.
  const feed = new T.Mesh(new T.CylinderGeometry(TUBE, TUBE, 1, 24).rotateX(Math.PI / 2).translate(0, 0, .5), sheath); scene.add(feed)
  const sheave = new T.Group(); scene.add(sheave)
  const wheel = new T.Mesh(new T.TorusGeometry(.7, .14, 16, 64).rotateY(Math.PI / 2), steel); sheave.add(wheel)
  const post = new T.Mesh(new T.BoxGeometry(.3, 4, .3), blue); post.position.y = -2.2; sheave.add(post)
  // Stands under the hero drum (jack stands and arbor).
  // The drum turns on floor rollers under its flanges (the stencil stays clear).
  for (const s of [-1, 1]) for (const z of [-1.1, 1.1]) {
    const r = new T.Mesh(new T.CylinderGeometry(.28, .28, .5, 24).rotateZ(Math.PI / 2), steel); r.position.set(s * (HALF + .1), FLOOR + .1, z); scene.add(r)
  }
  // Finished drums waiting to ship down the bay: depth and scale behind the hero.
  const rr = mulberry(77)
  for (let i = 0; i < 9; i++) {
    const d = drum(plainMat, 7)
    const side = i % 3 - 1
    d.position.set(side * 7.5 + (rr() - .5) * 1.5 - 2, FLOOR + R_FL, -9 - Math.floor(i / 3) * 8 - rr() * 2)
    d.rotation.y = (rr() - .5) * .4
    scene.add(d)
  }
  scene.traverse(o => { if (o instanceof T.Mesh) { o.castShadow = true; o.receiveShadow = true } })
  set.key.position.set(8, 9, 6); set.key.intensity = 2.8
  set.rim.position.set(-6, 5, -8); set.rim.intensity = 3
  const target = new T.Vector3()
  const tmp = new T.Matrix4()
  return {
    scene,
    frame(t, camera, look) {
      camera.fov = 34
      const spin = (t - 1.6) * .32                      // the stencil passes upright mid-shot
      hero.rotation.x = spin
      // Traverse: the top layer fills left to right over the shot.
      const fill = lerp(.25, .85, t / 3)
      const shown = Math.floor(fill * TURNS)
      top.count = Math.max(1, shown)
      const xFeed = -HALF + TUBE + shown * TUBE * 2
      tmp.makeTranslation(xFeed, 0, 0); top.setMatrixAt(Math.max(0, shown - 1), tmp); top.instanceMatrix.needsUpdate = true
      // feed from the sheave to the top of the drum (tangent point)
      const tp = new T.Vector3(xFeed, FLOOR + R_FL + topR, 0)
      sheave.position.set(xFeed * .6, FLOOR + R_FL + topR + .8, -6)
      wheel.rotation.x = -t * 4
      const sp = new T.Vector3(sheave.position.x, sheave.position.y - .7, sheave.position.z)
      feed.position.copy(tp); feed.lookAt(sp); feed.scale.set(1, 1, tp.distanceTo(sp))
      // A low dolly along the stencilled flange, the drum filling the frame against the bay of finished drums.
      const u = easeInOut(t / 3)
      camera.position.set(lerp(7.4, 6.1, u) + drift(t * .4, 91) * .04, lerp(FLOOR + 1.0, FLOOR + 2.3, u), lerp(5.6, 7.6, u))
      target.set(lerp(1.4, .4, u), FLOOR + R_FL - .3, lerp(.4, -1.4, u))
      camera.up.set(0, 1, 0); camera.lookAt(target)
      camera.updateProjectionMatrix()
      look.setDepthOfField(camera.position.distanceTo(new T.Vector3(HALF, FLOOR + R_FL, 0)), .0014, .012)
      look.setAo(.8, .6)
      look.setBloom(.3, 1.3, .55)
      look.setFlare(.5, .5, 0)
    },
    dispose() { disposers.forEach(d => d()); set.dispose() },
  }
}
