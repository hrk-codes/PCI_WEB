import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { createStudioEnvironment } from '@/lib/studio'
import type { Shot } from '@/lib/hero-film/studio-set'
import { drift, easeInOut, lerp, mulberry } from './util'
import { weathered } from './works'

/**
 * Into the works (after the client's own drum-hall footage, rebuilt in 3-D): PCI's finished-goods hall in daylight.
 * A steel portal shed (blue lattice columns, dark roof trusses, translucent roof sheets), cream cladding over a pale
 * blue dado with a row of blue vents, a dusty concrete floor, and rows of finished cable drums: black flanges, the
 * barrels lagged in white wrap printed with the PCI mark, in kraft paper or black film, a few wooden drums.
 * A slow drift along the rows (2.25 s). Illustrative; no people.
 *
 * Layout: floor at y = 0, the camera looks down -Z across the rows to the long back wall at z = -34.
 */
export function createDrumHallShot(renderer: T.WebGLRenderer, logo?: CanvasImageSource): Shot {
  const scene = new T.Scene()
  const env = createStudioEnvironment(renderer)
  scene.environment = env.texture
  scene.environmentIntensity = .55
  scene.background = new T.Color(0xcfc8b8)
  scene.fog = new T.FogExp2(0xbfb6a4, .0085)
  const rnd = mulberry(311)
  const geos: T.BufferGeometry[] = [], mats: T.Material[] = [], texs: T.Texture[] = []
  const keep = <G extends T.BufferGeometry>(g: G) => { geos.push(g); return g }
  const own = <M extends T.Material>(m: M) => { mats.push(m); return m }
  const canvasTex = (c: HTMLCanvasElement, colour = true) => {
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8
    if (colour) t.colorSpace = T.SRGBColorSpace
    texs.push(t); return t
  }
  const canvas = (w: number, h: number, paint: (g: CanvasRenderingContext2D) => void) => {
    const c = document.createElement('canvas'); c.width = w; c.height = h; paint(c.getContext('2d')!); return c
  }

  // Static structure is merged per material: a few draw calls for hundreds of members.
  const parts = new Map<T.Material, T.BufferGeometry[]>()
  const put = (geo: T.BufferGeometry, mat: T.Material, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) => {
    const g = geo.clone(); g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(rx, ry, rz)), new T.Vector3(1, 1, 1)))
    if (!parts.has(mat)) parts.set(mat, [])
    parts.get(mat)!.push(g.index ? g.toNonIndexed() : g)
  }
  /** A member between two points, of square section s. */
  const member = (a: T.Vector3, b: T.Vector3, s: number, mat: T.Material) => {
    const len = a.distanceTo(b), g = new T.BoxGeometry(s, len, s)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize()))
    g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
    if (!parts.has(mat)) parts.set(mat, [])
    parts.get(mat)!.push(g.toNonIndexed())
  }

  // ------------------------------------------------------------------ materials
  const blue = own(weathered(0x1f56a8, { metalness: .3, roughness: .55, repeat: 2, wear: 3 }))
  const truss = own(weathered(0x3b3f44, { metalness: .5, roughness: .6, repeat: 4, wear: 5 }))
  const ribs = canvas(64, 8, g => { const gr = g.createLinearGradient(0, 0, 64, 0); [0, .2, .5, .8, 1].forEach((p, k) => gr.addColorStop(p, ['#9a9a9a', '#f4f4f4', '#cfcfcf', '#6e6e6e', '#9a9a9a'][k])); g.fillStyle = gr; g.fillRect(0, 0, 64, 8) })
  const cladding = (repeat: number) => {
    const m = own(weathered(0xe0d2b0, { metalness: .15, roughness: .75, repeat: 3, wear: 7 }))
    const b = canvasTex(ribs, false); b.repeat.set(repeat, 1); m.bumpMap = b; m.bumpScale = 3
    return m
  }
  const dado = own(weathered(0x9cc0cf, { metalness: 0, roughness: .9, repeat: 6, wear: 2 }))
  const vent = own(new T.MeshStandardMaterial({ color: 0x1d4f9c, roughness: .6, metalness: .2 }))
  const plinth = own(weathered(0x23272c, { metalness: .4, roughness: .6, repeat: 2, wear: 4 }))
  const grout = own(weathered(0x9b958a, { metalness: 0, roughness: .95, repeat: 2, wear: 6 }))
  const roofSheet = own(weathered(0x8d9297, { metalness: .5, roughness: .55, repeat: 4, wear: 9 }))
  const skylight = own(new T.MeshBasicMaterial({ color: new T.Color(0xf7f2e8).multiplyScalar(1.08), toneMapped: false, side: T.DoubleSide }))
  // concrete, dusty: a warm grey with darker tyre and pallet marks
  const floorC = canvas(512, 512, g => {
    g.fillStyle = '#8a8070'; g.fillRect(0, 0, 512, 512)
    const r = mulberry(5)
    for (let k = 0; k < 2600; k++) { const v = 100 + r() * 60; g.fillStyle = `rgba(${v},${v * .93},${v * .82},${.05 + r() * .08})`; const s = 2 + r() * 26; g.fillRect(r() * 512, r() * 512, s, s * (.3 + r())) }
    for (let k = 0; k < 14; k++) { g.strokeStyle = `rgba(60,52,44,${.05 + r() * .07})`; g.lineWidth = 6 + r() * 10; g.beginPath(); const y = r() * 512; g.moveTo(0, y); g.bezierCurveTo(170, y + r() * 80 - 40, 340, y + r() * 80 - 40, 512, y + r() * 60 - 30); g.stroke() }
    for (let k = 0; k < 900; k++) { g.fillStyle = `rgba(150,112,72,${.03 + r() * .05})`; const s = 4 + r() * 40; g.beginPath(); g.ellipse(r() * 512, r() * 512, s, s * .6, r() * 3, 0, 6.3); g.fill() }   // brown dust
    g.strokeStyle = 'rgba(50,45,40,.18)'; g.lineWidth = 1.5; g.beginPath(); g.moveTo(256, 0); g.lineTo(256, 512); g.stroke()   // one saw cut per tile
  })
  const floorMap = canvasTex(floorC); floorMap.repeat.set(7, 7)
  const floorMat = own(new T.MeshStandardMaterial({ map: floorMap, roughness: .88, metalness: 0 }))

  // drum lagging: white wrap printed with the PCI mark, kraft paper, black film
  const printC = canvas(1024, 256, g => {
    g.fillStyle = '#e4e1d9'; g.fillRect(0, 0, 1024, 256)
    const r = mulberry(19)
    for (let k = 0; k < 90; k++) { g.strokeStyle = `rgba(110,104,94,${.06 + r() * .12})`; g.lineWidth = 1 + r() * 3; g.beginPath(); const x = r() * 1024; g.moveTo(x, 0); g.lineTo(x + r() * 60 - 30, 256); g.stroke() }   // creases
    for (let row = 0; row < 3; row++) for (let col = 0; col < 6; col++) {
      const x = col * 172 + (row % 2) * 86 + 8, y = 44 + row * 58
      if (logo) g.drawImage(logo, x, y - 4, 50, 50)
      else { g.font = 'bold 30px sans-serif'; g.fillStyle = '#f28a1c'; g.fillText('p', x, y + 36); g.fillStyle = '#2b8fe0'; g.fillText('ci', x + 18, y + 36) }
      g.font = '600 12px sans-serif'; g.fillStyle = 'rgba(70,74,80,.8)'; g.fillText('PCI CABLES', x + 54, y + 20); g.fillText('INDUSTRIES', x + 54, y + 35)
    }
    g.fillStyle = 'rgba(30,30,30,.75)'; g.fillRect(0, 30, 1024, 5); g.fillRect(0, 221, 1024, 5)   // strapping
  })
  const printTex = canvasTex(printC); printTex.repeat.set(2, 1)
  const kraftC = canvas(512, 128, g => {
    g.fillStyle = '#b48a58'; g.fillRect(0, 0, 512, 128); const r = mulberry(23)
    for (let k = 0; k < 600; k++) { g.fillStyle = `rgba(${90 + r() * 80},${60 + r() * 50},${30 + r() * 30},${.08 + r() * .1})`; g.fillRect(r() * 512, r() * 128, 1 + r() * 30, 1 + r() * 2) }
    for (let k = 0; k < 12; k++) { g.fillStyle = `rgba(80,55,30,${.15 + r() * .1})`; g.fillRect(k * 43 + r() * 10, 0, 2, 128) }
    g.fillStyle = 'rgba(30,30,30,.7)'; g.fillRect(0, 18, 512, 3); g.fillRect(0, 107, 512, 3)
  })
  const kraftTex = canvasTex(kraftC); kraftTex.repeat.set(2, 1)
  const lagging = [
    own(new T.MeshStandardMaterial({ map: printTex, bumpMap: printTex, bumpScale: .6, roughness: .72, metalness: 0 })),
    own(new T.MeshStandardMaterial({ map: kraftTex, roughness: .85, metalness: 0 })),
    own(new T.MeshPhysicalMaterial({ color: 0x15161a, roughness: .45, metalness: 0, clearcoat: .2, clearcoatRoughness: .5 })),
  ]
  // flanges: black-painted steel drums with a hub ring and a white stencil, or wooden boards
  const faceVariant = (seed: number, size: string) => {
    const r = mulberry(seed)
    const ribs = (g: CanvasRenderingContext2D, light: boolean) => {
      g.strokeStyle = light ? 'rgba(255,255,255,.95)' : 'rgba(62,64,68,.9)'; g.lineWidth = light ? 7 : 4
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4 + .2; g.beginPath(); g.moveTo(128 + Math.cos(a) * 44, 128 + Math.sin(a) * 44); g.lineTo(128 + Math.cos(a) * 118, 128 + Math.sin(a) * 118); g.stroke() }
      g.lineWidth = light ? 9 : 6; g.beginPath(); g.arc(128, 128, 120, 0, Math.PI * 2); g.stroke()
      g.lineWidth = 10; g.strokeStyle = light ? '#fff' : 'rgba(80,82,86,.9)'; g.beginPath(); g.arc(128, 128, 36, 0, Math.PI * 2); g.stroke()
    }
    const col = canvas(256, 256, g => {
      g.fillStyle = '#1b1c1f'; g.fillRect(0, 0, 256, 256)
      for (let k = 0; k < 420; k++) { g.fillStyle = `rgba(${150 + r() * 40},${135 + r() * 30},${110 + r() * 20},${r() * .05})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 10, 1 + r() * 10) }   // dust
      ribs(g, false)
      g.fillStyle = '#0b0b0c'; g.beginPath(); g.arc(128, 128, 22, 0, Math.PI * 2); g.fill()
      g.fillStyle = 'rgba(225,225,220,.82)'; g.textAlign = 'center'; g.font = 'bold 17px sans-serif'; g.fillText('PCI', 128, 186); g.font = '11px sans-serif'; g.fillText(size, 128, 202)
      g.save(); g.translate(78, 78); g.rotate(-.3 + r() * .2); g.fillStyle = '#ece8de'; g.fillRect(-17, -11, 34, 22); g.fillStyle = 'rgba(40,40,40,.75)'
      for (let k = 0; k < 4; k++) g.fillRect(-13, -7 + k * 4.5, 10 + r() * 16, 1.6); g.restore()                    // the despatch tag
    })
    const bump = canvas(256, 256, g => { g.fillStyle = '#000'; g.fillRect(0, 0, 256, 256); ribs(g, true) })
    const bt = canvasTex(bump, false)
    return own(new T.MeshStandardMaterial({ map: canvasTex(col), bumpMap: bt, bumpScale: 2.5, roughness: .68, metalness: .3 }))
  }
  const faceMats = [faceVariant(29, '3C × 300 SQ MM'), faceVariant(31, '4C × 185 SQ MM'), faceVariant(37, '3.5C × 240 SQ MM')]
  const woodC = canvas(256, 256, g => {
    const pr = mulberry(77)
    for (let k = 0; k < 8; k++) { const l = 120 + pr() * 40; g.fillStyle = `rgb(${l},${l * .78},${l * .55})`; g.fillRect(k * 32, 0, 32, 256)
      for (let j = 0; j < 14; j++) { g.fillStyle = `rgba(60,40,20,${.08 + pr() * .12})`; g.fillRect(k * 32 + pr() * 30, 0, 1 + pr() * 2, 256) } }
    g.fillStyle = 'rgba(25,16,8,.9)'; for (let k = 1; k < 8; k++) g.fillRect(k * 32 - 1.5, 0, 3, 256)
    g.strokeStyle = 'rgba(30,32,34,.95)'; g.lineWidth = 16; g.beginPath(); g.arc(128, 128, 40, 0, Math.PI * 2); g.stroke()
  })
  const woodMat = own(new T.MeshStandardMaterial({ map: canvasTex(woodC), roughness: .85, metalness: 0 }))
  const rimMat = own(new T.MeshStandardMaterial({ color: 0x141517, roughness: .7, metalness: .3 }))

  // ------------------------------------------------------------------ the shed
  const W0 = -24, W1 = 30, BACK = -34, FRONT = 30, EAVE = 12, RIDGE = 15.5
  const floor = new T.Mesh(keep(new T.PlaneGeometry(120, 120).rotateX(-Math.PI / 2)), floorMat); floor.position.set(3, 0, -10); floor.receiveShadow = true; scene.add(floor)
  // back wall: dado, cladding, a row of blue vents; girts on the inside face
  const wall = (len: number, x: number, z: number, ry: number) => {
    const d = new T.Mesh(keep(new T.PlaneGeometry(len, 3.2)), dado); d.position.set(x, 1.6, z); d.rotation.y = ry; scene.add(d)
    const c = new T.Mesh(keep(new T.PlaneGeometry(len, EAVE - 3.2)), cladding(len * 1.4)); c.position.set(x, 3.2 + (EAVE - 3.2) / 2, z); c.rotation.y = ry; scene.add(c)
    const n = new T.Vector3(Math.sin(ry), 0, Math.cos(ry)), along = new T.Vector3(Math.cos(ry), 0, -Math.sin(ry))
    for (let s = -len / 2 + 3; s < len / 2; s += 5.2) { const p = new T.Vector3(x, 3.95, z).addScaledVector(along, s).addScaledVector(n, .04); put(keep(new T.BoxGeometry(.9, .9, .06)), vent, p.x, p.y, p.z, 0, ry) }
    for (const y of [3.25, 7, 10.5]) { const p = new T.Vector3(x, y, z).addScaledVector(n, .2); put(keep(new T.BoxGeometry(len, .22, .12)), truss, p.x, p.y, p.z, 0, ry) }
  }
  wall(W1 - W0, (W0 + W1) / 2, BACK, 0)
  wall(FRONT - BACK, W0, (FRONT + BACK) / 2, Math.PI / 2)
  wall(FRONT - BACK, W1, (FRONT + BACK) / 2, -Math.PI / 2)
  // blue lattice columns along the walls: two flanges and zig-zag lacing
  const column = (x: number, z: number) => {
    const h = EAVE + .3, sep = .72
    for (const s of [-1, 1]) put(keep(new T.BoxGeometry(.3, h, .3)), blue, x + s * sep / 2, h / 2, z)
    for (let y = .9, k = 0; y < h - .6; y += .8, k++) { const e = k % 2 ? 1 : -1; member(new T.Vector3(x + e * sep / 2, y, z), new T.Vector3(x - e * sep / 2, y + .8, z), .08, blue) }
    put(keep(new T.BoxGeometry(sep + .3, .5, .32)), blue, x, .25, z)                       // closed foot
    put(keep(new T.BoxGeometry(sep + .7, .04, .75)), plinth, x, .02, z)                   // base plate on its grout pad
    put(keep(new T.BoxGeometry(sep + .9, .12, .95)), grout, x, .06, z)
  }
  for (let x = W0 + 1, k = 0; x < W1; x += 6.8, k++) column(x, BACK + .5)
  for (let z = BACK + 7, k = 0; z < FRONT; z += 7) { column(W0 + .5, z); column(W1 - .5, z) }
  // roof trusses: pitched lattice girders across the span, with purlins and translucent roof sheets in strips
  for (let z = BACK + .5; z < FRONT; z += 7) {
    const mid = (W0 + W1) / 2
    const top = (x: number) => EAVE + (RIDGE - EAVE) * (1 - Math.abs(x - mid) / ((W1 - W0) / 2))
    const xs: number[] = []; for (let x = W0; x <= W1 + .01; x += 2.25) xs.push(x)
    for (let i = 0; i < xs.length - 1; i++) {
      const a = xs[i], b = xs[i + 1]
      member(new T.Vector3(a, top(a), z), new T.Vector3(b, top(b), z), .22, truss)
      member(new T.Vector3(a, EAVE - .2, z), new T.Vector3(b, EAVE - .2, z), .2, truss)
      member(new T.Vector3(a, EAVE - .2, z), new T.Vector3(b, top(b), z), .08, truss)
      member(new T.Vector3(b, EAVE - .2, z), new T.Vector3(b, top(b), z), .08, truss)
    }
  }
  {
    // each slope: a sheet from ridge to eave, three translucent strips and nine purlins under it
    const mid = (W0 + W1) / 2, half = (W1 - W0) / 2, pitch = Math.atan2(RIDGE - EAVE, half), slope = Math.hypot(half, RIDGE - EAVE)
    for (const s of [-1, 1]) {
      const c = new T.Vector3(mid + s * half / 2, (EAVE + RIDGE) / 2 + .25, (FRONT + BACK) / 2)
      const down = new T.Vector3(s * Math.cos(pitch), -Math.sin(pitch), 0), up = new T.Vector3(s * Math.sin(pitch), Math.cos(pitch), 0)
      const at = (w: number, lift: number) => c.clone().addScaledVector(down, w).addScaledVector(up, lift)
      const LW = 1.5, lights = [1, 2, 3, 4].map(k => (k / 5 - .5) * slope)
      const edges = [-slope / 2, ...lights.flatMap(w => [w - LW / 2, w + LW / 2]), slope / 2]
      for (let k = 0; k < edges.length; k += 2) {
        const a = edges[k], b = edges[k + 1]
        const sheet = new T.Mesh(keep(new T.PlaneGeometry(b - a, FRONT - BACK).rotateX(Math.PI / 2)), roofSheet)
        sheet.rotation.z = -s * pitch; sheet.position.copy(at((a + b) / 2, 0)); scene.add(sheet)
      }
      for (const w of lights) {
        const light = new T.Mesh(keep(new T.PlaneGeometry(LW, FRONT - BACK).rotateX(Math.PI / 2)), skylight)
        light.rotation.z = -s * pitch; light.position.copy(at(w, .02)); light.userData.noShadow = true; scene.add(light)
      }
      for (let k = 0; k < 9; k++) { const p = at(((k + .5) / 9 - .5) * slope, -.28); put(keep(new T.BoxGeometry(.12, .2, FRONT - BACK)), truss, p.x, p.y, p.z, 0, 0, -s * pitch) }
    }
  }

  // ------------------------------------------------------------------ the services: what makes it a working hall
  const red = own(weathered(0xb3201c, { metalness: .3, roughness: .5, repeat: 2, wear: 8 }))
  const galv = own(weathered(0xa4a9ad, { metalness: .75, roughness: .42, repeat: 3, wear: 10 }))
  const greyPanel = own(weathered(0xb9bcb8, { metalness: .3, roughness: .55, repeat: 2, wear: 12 }))
  const darkSteel = own(weathered(0x2a2c2f, { metalness: .6, roughness: .5, repeat: 2, wear: 13 }))
  const yellow = own(weathered(0xd9a514, { metalness: .3, roughness: .55, repeat: 3, wear: 14 }))
  const label = (w: number, h: number, paint: (g: CanvasRenderingContext2D) => void, rough = .65) => {
    const t = canvasTex(canvas(w, h, paint)); t.wrapS = t.wrapT = T.ClampToEdgeWrapping
    return own(new T.MeshStandardMaterial({ map: t, roughness: rough, metalness: 0, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
  }
  const decal = (mat: T.Material, w: number, h: number, x: number, y: number, z: number, ry: number) => {
    const m = new T.Mesh(keep(new T.PlaneGeometry(w, h)), mat); m.position.set(x, y, z); m.rotation.y = ry; m.userData.noShadow = true; scene.add(m); return m
  }
  const grime = (g: CanvasRenderingContext2D, w: number, h: number, seed: number, a = .1) => {
    const r = mulberry(seed); for (let k = 0; k < 160; k++) { g.fillStyle = `rgba(70,62,50,${r() * a})`; g.fillRect(r() * w, r() * h, 2 + r() * 40, 1 + r() * 6) }
  }
  // the signboard over the stock, on the back wall
  decal(label(1024, 256, g => {
    g.fillStyle = '#f1efe9'; g.fillRect(0, 0, 1024, 256)
    if (logo) g.drawImage(logo, 34, 38, 180, 180)
    g.fillStyle = '#1d3a6e'; g.font = 'bold 76px sans-serif'; g.fillText('PCI CABLES INDUSTRIES', 244, 128, 742)
    g.fillStyle = '#e8781e'; g.fillRect(246, 152, 742, 8)
    g.fillStyle = '#4b4f55'; g.font = '600 40px sans-serif'; g.fillText('FINISHED GOODS STORE  ·  DANKUNI', 246, 212, 742)
    g.strokeStyle = '#1d3a6e'; g.lineWidth = 10; g.strokeRect(5, 5, 1014, 246); grime(g, 1024, 256, 41, .06)
  }), 5, 1.25, 1.05, 8.75, BACK + .34, 0)
  // safety signs on the walls
  const sign = (bg: string, fg: string, a: string, b: string) => label(256, 128, g => {
    g.fillStyle = bg; g.fillRect(0, 0, 256, 128); g.fillStyle = fg; g.textAlign = 'center'
    g.font = 'bold 34px sans-serif'; g.fillText(a, 128, 58); g.font = '600 22px sans-serif'; g.fillText(b, 128, 96); grime(g, 256, 128, a.length * 7, .08)
  })
  const helmet = sign('#1f5fa8', '#ffffff', 'SAFETY FIRST', 'WEAR HELMET & SHOES'), exit = sign('#1d7d3b', '#ffffff', 'FIRE EXIT', '→'), smoke = sign('#f4f1ea', '#c3201c', 'NO SMOKING', 'STRICTLY PROHIBITED')
  decal(helmet, 1.2, .6, -6.2, 4.6, BACK + .34, 0); decal(smoke, 1.2, .6, 7.6, 4.6, BACK + .34, 0); decal(exit, 1.1, .55, W1 - .34, 7.1, -16.5, -Math.PI / 2)
  decal(helmet, 1.2, .6, W1 - .34, 4.6, -6.6, -Math.PI / 2); decal(smoke, 1.2, .6, W1 - .34, 4.6, -24, -Math.PI / 2)

  // fire main along the walls, on brackets, with hose cabinets and extinguishers
  const pipe = keep(new T.CylinderGeometry(.08, .08, 1, 14))
  const runPipe = (a: T.Vector3, b: T.Vector3, r: number, mat: T.Material) => {
    const g = pipe.clone(); g.scale(r / .08, a.distanceTo(b), r / .08)
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), b.clone().sub(a).normalize())); g.translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2)
    if (!parts.has(mat)) parts.set(mat, []); parts.get(mat)!.push(g.toNonIndexed())
  }
  runPipe(new T.Vector3(W0, 2.75, BACK + .85), new T.Vector3(W1 - .85, 2.75, BACK + .85), .085, red)
  runPipe(new T.Vector3(W1 - .85, 2.75, BACK + .85), new T.Vector3(W1 - .85, 2.75, FRONT), .085, red)
  for (let x = W0 + 2; x < W1; x += 3.4) put(keep(new T.BoxGeometry(.06, .2, .85)), darkSteel, x, 2.62, BACK + .45)
  for (let z = BACK + 2; z < FRONT; z += 3.4) put(keep(new T.BoxGeometry(.85, .2, .06)), darkSteel, W1 - .45, 2.62, z)
  const hoseBox = label(128, 160, g => {
    g.fillStyle = '#b3201c'; g.fillRect(0, 0, 128, 160); g.fillStyle = 'rgba(200,215,220,.55)'; g.fillRect(14, 14, 100, 100)
    g.strokeStyle = '#b3201c'; g.lineWidth = 9; g.beginPath(); g.arc(64, 64, 30, 0, 6.3); g.stroke()
    g.fillStyle = '#fff'; g.font = 'bold 15px sans-serif'; g.textAlign = 'center'; g.fillText('FIRE HOSE', 64, 142)
  })
  for (const x of [-12.8, 14.6]) { put(keep(new T.BoxGeometry(.85, 1.05, .28)), red, x, 1.45, BACK + .16); decal(hoseBox, .82, 1.02, x, 1.45, BACK + .31, 0) }
  const extinguisher = (x: number, z: number, ry: number) => {
    const g = new T.Group(); g.position.set(x, 0, z); g.rotation.y = ry; scene.add(g)
    const body = new T.Mesh(keep(new T.CylinderGeometry(.1, .1, .55, 16)), red); body.position.set(0, 1.05, 0); g.add(body)
    const head = new T.Mesh(keep(new T.CylinderGeometry(.04, .07, .12, 10)), darkSteel); head.position.set(0, 1.38, 0); g.add(head)
    const plate = new T.Mesh(keep(new T.BoxGeometry(.32, .5, .02)), red); plate.position.set(0, 1.95, -.1); g.add(plate)
  }
  for (let z = BACK + 7; z < FRONT; z += 14) extinguisher(W1 - .95, z + .45, -Math.PI / 2)
  for (const x of [-16.2 + .5, 4.2 + .5, 17.8 + .5]) extinguisher(x, BACK + .9, 0)

  // cable tray along the back and side walls, with drops to the distribution panels
  const tray = (a: T.Vector3, b: T.Vector3, alongX: boolean) => {
    const len = a.distanceTo(b), c = a.clone().add(b).multiplyScalar(.5)
    const [sx, sz] = alongX ? [len, .5] : [.5, len]
    put(keep(new T.BoxGeometry(sx, .03, sz)), galv, c.x, c.y, c.z)
    for (const e of [-1, 1]) alongX ? put(keep(new T.BoxGeometry(len, .12, .03)), galv, c.x, c.y + .06, c.z + e * .25) : put(keep(new T.BoxGeometry(.03, .12, len)), galv, c.x + e * .25, c.y + .06, c.z)
  }
  tray(new T.Vector3(W0, 6.1, BACK + 1), new T.Vector3(W1 - 1, 6.1, BACK + 1), true)
  tray(new T.Vector3(W1 - 1, 6.1, BACK + 1), new T.Vector3(W1 - 1, 6.1, FRONT), false)
  for (let x = W0 + 1; x < W1; x += 1.7) put(keep(new T.BoxGeometry(.04, .05, 1.2)), galv, x, 6.06, BACK + .7)
  for (let z = BACK + 1.5; z < FRONT; z += 1.7) put(keep(new T.BoxGeometry(1.2, .05, .04)), galv, W1 - .7, 6.06, z)
  const panelFace = label(128, 256, g => {
    g.fillStyle = '#b9bcb8'; g.fillRect(0, 0, 128, 256); g.strokeStyle = 'rgba(60,64,66,.7)'; g.lineWidth = 3; g.strokeRect(6, 6, 116, 244); g.beginPath(); g.moveTo(64, 6); g.lineTo(64, 250); g.stroke()
    g.fillStyle = '#222'; g.fillRect(50, 120, 6, 22); g.fillRect(72, 120, 6, 22)
    g.fillStyle = '#f2c230'; g.beginPath(); g.moveTo(40, 40); g.lineTo(88, 40); g.lineTo(64, 78); g.closePath(); g.fill(); g.fillStyle = '#111'; g.font = 'bold 26px sans-serif'; g.textAlign = 'center'; g.fillText('⚡', 64, 68)
    g.fillStyle = '#f4f2ec'; g.fillRect(24, 176, 80, 26); g.fillStyle = '#222'; g.font = 'bold 15px sans-serif'; g.fillText('DB-04', 64, 195); grime(g, 128, 256, 61, .08)
  })
  for (const x of [-9.3, 10.4]) {
    put(keep(new T.BoxGeometry(1.1, 2, .4)), greyPanel, x, 1.0, BACK + .2); decal(panelFace, 1.08, 1.98, x, 1.0, BACK + .41, 0)
    for (const dx of [-.2, .2]) { runPipe(new T.Vector3(x + dx, 2, BACK + .3), new T.Vector3(x + dx, 5.7, BACK + .3), .05, galv); runPipe(new T.Vector3(x + dx, 5.7, BACK + .3), new T.Vector3(x + dx, 6.06, BACK + .9), .05, galv) }
  }

  // high-bay lamps hung from the trusses
  {
    const body = keep(new T.CylinderGeometry(.24, .44, .36, 24)), rod = keep(new T.CylinderGeometry(.02, .02, 1.1, 6)), lens = keep(new T.CircleGeometry(.4, 24).rotateX(Math.PI / 2))
    const lensMat = own(new T.MeshBasicMaterial({ color: new T.Color(0xfff1dc).multiplyScalar(1.25), toneMapped: false }))
    for (let z = BACK + .5 + 7; z < FRONT; z += 7) for (let x = W0 + 6; x < W1 - 3; x += 6.75) {
      put(rod, darkSteel, x, EAVE - .75, z); put(body, darkSteel, x, EAVE - 1.45, z)
      const l = new T.Mesh(lens, lensMat); l.position.set(x, EAVE - 1.64, z); l.userData.noShadow = true; scene.add(l)
    }
  }
  // translucent light band under the eaves of the side and back walls
  const band = own(new T.MeshBasicMaterial({ color: new T.Color(0xe9e6dc).multiplyScalar(.95), toneMapped: false }))
  decal(band, W1 - W0, .9, (W0 + W1) / 2, 11.35, BACK + .05, 0); decal(band, FRONT - BACK, .9, W1 - .05, 11.35, (FRONT + BACK) / 2, -Math.PI / 2)

  // a roller shutter on the side wall, part open: daylight and the yard beyond
  {
    const z0 = -16.5, wd = 5.6, open = 1.5, top = 6.3
    const ribsC = canvas(64, 256, g => { for (let y = 0; y < 256; y += 16) { const gr = g.createLinearGradient(0, y, 0, y + 16); gr.addColorStop(0, '#7d8286'); gr.addColorStop(.45, '#c9cdd0'); gr.addColorStop(1, '#8b9094'); g.fillStyle = gr; g.fillRect(0, y, 64, 16) } })
    const rt = canvasTex(ribsC); rt.repeat.set(4, 6)
    const shutter = own(new T.MeshStandardMaterial({ map: rt, bumpMap: rt, bumpScale: 2, roughness: .5, metalness: .55, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
    decal(shutter, wd, top - open, W1 - .07, open + (top - open) / 2, z0, -Math.PI / 2)
    const yard = own(new T.MeshBasicMaterial({ color: new T.Color(0xf4eee2).multiplyScalar(1.12), toneMapped: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }))
    decal(yard, wd, open, W1 - .07, open / 2, z0, -Math.PI / 2)
    put(keep(new T.BoxGeometry(.3, .26, wd)), darkSteel, W1 - .22, open - .05, z0)                        // bottom rail
    put(keep(new T.BoxGeometry(.7, .7, wd + .8)), greyPanel, W1 - .45, top + .35, z0)                     // the roll box
    const hazardC = canvas(64, 256, g => { g.fillStyle = '#e2b11a'; g.fillRect(0, 0, 64, 256); g.fillStyle = '#1a1a1a'; for (let y = -64; y < 256; y += 48) { g.beginPath(); g.moveTo(0, y); g.lineTo(64, y + 32); g.lineTo(64, y + 56); g.lineTo(0, y + 24); g.fill() } grime(g, 64, 256, 71, .12) })
    const hz = own(new T.MeshStandardMaterial({ map: canvasTex(hazardC), roughness: .7 }))
    for (const e of [-1, 1]) {
      const post = new T.Mesh(keep(new T.BoxGeometry(.3, 1.3, .3)), hz); post.position.set(W1 - .7, .65, z0 + e * (wd / 2 + .3)); scene.add(post)
      put(keep(new T.BoxGeometry(.25, top, .25)), darkSteel, W1 - .15, top / 2, z0 + e * (wd / 2 + .12))
    }
    // the daylight spilling in across the floor
    const spillC = canvas(256, 256, g => { const gr = g.createLinearGradient(0, 0, 256, 0); gr.addColorStop(0, 'rgba(255,244,222,.32)'); gr.addColorStop(1, 'rgba(255,244,222,0)'); g.fillStyle = gr; g.fillRect(0, 0, 256, 256) })
    const st = canvasTex(spillC); st.wrapS = st.wrapT = T.ClampToEdgeWrapping
    const spill = new T.Mesh(keep(new T.PlaneGeometry(7, wd + 1.2).rotateX(-Math.PI / 2)), own(new T.MeshBasicMaterial({ map: st, transparent: true, depthWrite: false, blending: T.AdditiveBlending, toneMapped: false })))
    spill.position.set(W1 - 3.6, .012, z0); spill.rotation.y = Math.PI; spill.userData.noShadow = true; scene.add(spill)
  }
  // floor: a marked aisle down the side of the stock, worn yellow lines
  {
    const lineC = canvas(32, 512, g => { g.fillStyle = '#d8a81c'; g.fillRect(0, 0, 32, 512); const r = mulberry(83); for (let k = 0; k < 500; k++) { g.fillStyle = `rgba(130,118,96,${.2 + r() * .5})`; g.fillRect(r() * 32, r() * 512, 1 + r() * 6, 1 + r() * 12) } })
    const lt = canvasTex(lineC); lt.repeat.set(1, 8)
    const lineMat = own(new T.MeshStandardMaterial({ map: lt, roughness: .8, transparent: true, opacity: .85, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }))
    for (const x of [21.4, 26.6]) { const l = new T.Mesh(keep(new T.PlaneGeometry(.14, FRONT - BACK - 2).rotateX(-Math.PI / 2)), lineMat); l.position.set(x, .006, (FRONT + BACK) / 2); l.userData.noShadow = true; scene.add(l) }
    const l = new T.Mesh(keep(new T.PlaneGeometry(W1 - W0 - 4, .14).rotateX(-Math.PI / 2)), lineMat); l.position.set((W0 + W1) / 2, .006, BACK + 2.2); l.userData.noShadow = true; scene.add(l)
  }
  // pallets and spare flanges stacked by the shutter
  {
    const pallet = own(weathered(0xa27a4c, { metalness: 0, roughness: .9, repeat: 2, wear: 15 }))
    for (const [x, z, n] of [[28.3, -22.6, 7], [28.3, -10.8, 4]] as const) for (let k = 0; k < n; k++) {
      for (const dz of [-.5, 0, .5]) put(keep(new T.BoxGeometry(1.2, .08, .1)), pallet, x, k * .15 + .04, z + dz, 0, (k % 2) * .02)
      for (let dx = -.55; dx <= .56; dx += .18) put(keep(new T.BoxGeometry(.1, .025, 1.2)), pallet, x + dx, k * .15 + .1, z)
    }
  }

  // ------------------------------------------------------------------ the overhead crane on its runway
  const RUN_Y = 8.6
  for (const x of [W0 + 1.2, W1 - 1.2]) {
    put(keep(new T.BoxGeometry(.45, .9, FRONT - BACK)), blue, x, RUN_Y, (FRONT + BACK) / 2)
    put(keep(new T.BoxGeometry(.12, .12, FRONT - BACK)), darkSteel, x, RUN_Y + .51, (FRONT + BACK) / 2)
    for (let z = BACK + 7; z < FRONT; z += 7) put(keep(new T.BoxGeometry(1.1, .45, .4)), blue, x + (x < 0 ? -.45 : .45), RUN_Y - .65, z)
  }
  const crane = new T.Group(); scene.add(crane)
  {
    const span = W1 - W0 - 2.4, cx = (W0 + W1) / 2, gy = RUN_Y + .57 + .45 + .6
    const plate = label(1024, 96, g => {
      g.fillStyle = '#d9a514'; g.fillRect(0, 0, 1024, 96); g.fillStyle = '#1a1a1a'; g.font = 'bold 54px sans-serif'; g.textAlign = 'center'
      g.fillText('PCI CABLES  ·  EOT CRANE  ·  SWL 10 T', 512, 66); grime(g, 1024, 96, 91, .14)
    }, .6)
    for (const dz of [-1.2, 1.2]) {
      const gird = new T.Mesh(keep(new T.BoxGeometry(span, 1.2, .55)), yellow); gird.position.set(cx, gy, dz); crane.add(gird)
      const rail = new T.Mesh(keep(new T.BoxGeometry(span, .1, .1)), darkSteel); rail.position.set(cx, gy + .65, dz); crane.add(rail)
    }
    const p = new T.Mesh(keep(new T.PlaneGeometry(9, .84)), plate); p.position.set(cx + 1, gy, 1.48); p.userData.noShadow = true; crane.add(p)
    for (const x of [W0 + 1.2, W1 - 1.2]) { const truck = new T.Mesh(keep(new T.BoxGeometry(1.1, .9, 4.4)), yellow); truck.position.set(x, RUN_Y + .57 + .45, 0); crane.add(truck) }
    // the crab, its hoist ropes and the hook block, parked over the stock
    const tx = 7
    const crab = new T.Mesh(keep(new T.BoxGeometry(2.6, .9, 3.1)), yellow); crab.position.set(tx, gy + 1.15, 0); crane.add(crab)
    const motor = new T.Mesh(keep(new T.CylinderGeometry(.32, .32, 1.1, 16)), darkSteel); motor.rotation.x = Math.PI / 2; motor.position.set(tx + .7, gy + 1.8, 0); crane.add(motor)
    const hookY = 5.4
    for (const dx of [-.28, .28]) { const rope = new T.Mesh(keep(new T.CylinderGeometry(.025, .025, gy - hookY, 6)), darkSteel); rope.position.set(tx + dx, (gy + hookY) / 2, 0); crane.add(rope) }
    const block = new T.Mesh(keep(new T.BoxGeometry(.8, .95, .45)), yellow); block.position.set(tx, hookY - .4, 0); crane.add(block)
    const hook = new T.Mesh(keep(new T.TorusGeometry(.3, .09, 10, 24, Math.PI * 1.45)), darkSteel); hook.position.set(tx, hookY - 1.25, 0); hook.rotation.z = -Math.PI * .22; crane.add(hook)
    crane.traverse(o => { if (o instanceof T.Mesh && !o.userData.noShadow) o.castShadow = o.receiveShadow = true })
  }

  // ------------------------------------------------------------------ the drums
  const barrelGeo = keep(new T.CylinderGeometry(1, 1, 1, 48, 1, true))
  const flangeGeo = keep(new T.CylinderGeometry(1, 1, 1, 48))
  /** A finished drum on its flanges: axis along X before ry; R flange radius, W overall width. */
  const drum = (x: number, z: number, R: number, W: number, ry: number, lag: number, wooden: boolean) => {
    const g = new T.Group(); g.position.set(x, R, z); g.rotation.y = ry; scene.add(g)
    const fl = wooden ? woodMat : faceMats[Math.floor(rnd() * 3)], t = .09
    for (const s of [-1, 1]) {
      const f = new T.Mesh(flangeGeo, [rimMat, fl, fl] as unknown as T.Material); f.scale.set(R, t, R); f.rotation.z = Math.PI / 2; f.position.x = s * (W / 2 - t / 2); g.add(f)
    }
    const b = new T.Mesh(barrelGeo, lagging[lag]); b.scale.set(R * .985, W - 2 * t, R * .985); b.rotation.z = Math.PI / 2; b.rotation.x = rnd() * 6.28; g.add(b)
    return g
  }
  const pick = () => { const v = rnd(); return v < .62 ? 0 : v < .84 ? 2 : 1 }
  // the stock, packed as on the real floor: rows of drums standing on their flanges, faces three-quarter to the
  // camera, flange to flange; bigger drums further back, the back row against the wall
  const rows: { z: number, R: number, n: number, x0: number }[] = []
  for (let k = 0, z = -3.6; k < 10; k++) { const R = 1.02 + k * .075; rows.push({ z, R, n: 13 - Math.floor(k / 4), x0: -9.5 - k * .6 }); z -= R * 1.15 + .55 }
  rows.forEach((row, ri) => {
    let x = row.x0
    for (let i = 0; i < row.n; i++) {
      const R = row.R * (.93 + rnd() * .14), Wd = R * (.95 + rnd() * .25), wooden = rnd() < .1
      x += R + .06
      if (rnd() < .05 && ri < 6) { x += R + .5; continue }                  // a gap here and there, as stock moves
      drum(x, row.z + (rnd() - .5) * .5, R, Wd, Math.PI / 2 + (rnd() - .5) * .25, wooden ? 1 : pick(), wooden)
      x += R + .06
    }
  })
  // a few turned side-on at the row ends, printed wrap to the camera
  for (const [x, z, R] of [[-11.5, -5.4, 1.05], [-12.8, -9.2, 1.15], [-13.8, -13, 1.25]] as const) drum(x, z, R, 1.9, .05, 0, false)

  // merge the structure
  for (const [mat, list] of parts) { const m = new T.Mesh(keep(mergeGeometries(list)!), mat); m.castShadow = m.receiveShadow = true; scene.add(m); list.forEach(g => g.dispose()) }

  // ------------------------------------------------------------------ daylight
  const sky = new T.HemisphereLight(0xf1eee6, 0x5a5348, .88); scene.add(sky)
  const sun = new T.DirectionalLight(0xfff0d8, 2.7); sun.position.set(12, 40, 14); sun.target.position.set(3, 0, -16); scene.add(sun, sun.target)
  sun.castShadow = true; sun.shadow.mapSize.set(3072, 3072)
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 90 }); sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; sun.shadow.radius = 4
  const bounce = new T.DirectionalLight(0xd9e4ee, .35); bounce.position.set(-20, 6, 20); scene.add(bounce)
  scene.traverse(o => { if (o instanceof T.Mesh && !o.userData.noShadow) { o.castShadow = true; o.receiveShadow = true } })

  const target = new T.Vector3()
  return {
    scene,
    frame(t, camera, look) {
      camera.fov = 48; camera.updateProjectionMatrix()
      crane.position.z = lerp(-19.6, -18.6, t / 2.25)                          // the crane creeping down the bay
      // a slow drift to the right along the rows, a touch of rise, like a slider move
      const u = easeInOut(Math.min(1, t / 2.6)), v = t / 2.25
      camera.position.set(lerp(-15.5, -13.2, lerp(v, u, .5)) + drift(t * .4, 71) * .04, lerp(2.5, 2.8, u), lerp(1.2, .4, u))
      target.set(lerp(4, 6, u), lerp(2.1, 2.2, u), -21)
      camera.up.set(drift(t * .3, 72) * .004, 1, 0).normalize(); camera.lookAt(target)
      look.setDepthOfField(camera.position.distanceTo(new T.Vector3(-6, 1.5, -9)), .00016, .004)
      look.setAo(1.4, .5)
      look.setBloom(.2, 1.4, .5)
      look.setFlare(.5, .5, 0)
    },
    dispose() { env.dispose(); geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); texs.forEach(x => x.dispose()) },
  }
}
