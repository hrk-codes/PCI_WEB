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
  const roofSheet = own(weathered(0x8d9297, { metalness: .5, roughness: .55, repeat: 4, wear: 9 }))
  const skylight = own(new T.MeshBasicMaterial({ color: new T.Color(0xfff6e6).multiplyScalar(1.15), toneMapped: false, side: T.DoubleSide }))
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
  const faceC = canvas(256, 256, g => {
    g.fillStyle = '#1b1c1f'; g.fillRect(0, 0, 256, 256)
    const r = mulberry(29); for (let k = 0; k < 300; k++) { g.fillStyle = `rgba(255,255,255,${r() * .03})`; g.fillRect(r() * 256, r() * 256, 1 + r() * 8, 1 + r() * 8) }
    g.strokeStyle = 'rgba(80,82,86,.9)'; g.lineWidth = 10; g.beginPath(); g.arc(128, 128, 34, 0, Math.PI * 2); g.stroke()
    g.fillStyle = '#0b0b0c'; g.beginPath(); g.arc(128, 128, 22, 0, Math.PI * 2); g.fill()
    g.fillStyle = 'rgba(225,225,220,.8)'; g.font = 'bold 15px sans-serif'; g.fillText('PCI', 112, 190); g.font = '10px sans-serif'; g.fillText('3C × 300', 104, 206)
  })
  const faceMat = own(new T.MeshStandardMaterial({ map: canvasTex(faceC), roughness: .7, metalness: .25 }))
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
    const h = EAVE + .3, sep = .55
    for (const s of [-1, 1]) put(keep(new T.BoxGeometry(.26, h, .2)), blue, x + s * sep / 2, h / 2, z)
    for (let y = .6, k = 0; y < h - .6; y += .7, k++) { const e = k % 2 ? 1 : -1; member(new T.Vector3(x + e * sep / 2, y, z), new T.Vector3(x - e * sep / 2, y + .7, z), .07, blue) }
    put(keep(new T.BoxGeometry(.8, .25, .6)), blue, x, .12, z)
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
      const sheet = new T.Mesh(keep(new T.PlaneGeometry(slope, FRONT - BACK).rotateX(Math.PI / 2)), roofSheet)
      sheet.rotation.z = -s * pitch; sheet.position.copy(c); scene.add(sheet)
      for (let k = 1; k <= 3; k++) {
        const light = new T.Mesh(keep(new T.PlaneGeometry(1.3, FRONT - BACK).rotateX(Math.PI / 2)), skylight)
        light.rotation.z = -s * pitch; light.position.copy(at((k / 4 - .5) * slope, -.04)); scene.add(light)
      }
      for (let k = 0; k < 9; k++) { const p = at(((k + .5) / 9 - .5) * slope, -.28); put(keep(new T.BoxGeometry(.12, .2, FRONT - BACK)), truss, p.x, p.y, p.z, 0, 0, -s * pitch) }
    }
  }

  // ------------------------------------------------------------------ the drums
  const barrelGeo = keep(new T.CylinderGeometry(1, 1, 1, 48, 1, true))
  const flangeGeo = keep(new T.CylinderGeometry(1, 1, 1, 48))
  /** A finished drum on its flanges: axis along X before ry; R flange radius, W overall width. */
  const drum = (x: number, z: number, R: number, W: number, ry: number, lag: number, wooden: boolean) => {
    const g = new T.Group(); g.position.set(x, R, z); g.rotation.y = ry; scene.add(g)
    const fl = wooden ? woodMat : faceMat, t = .09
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
  const sky = new T.HemisphereLight(0xf4f0e6, 0x5a5348, 1.05); scene.add(sky)
  const sun = new T.DirectionalLight(0xfff2de, 1.9); sun.position.set(12, 40, 14); sun.target.position.set(3, 0, -16); scene.add(sun, sun.target)
  sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -32, right: 32, top: 32, bottom: -32, near: 1, far: 90 }); sun.shadow.camera.updateProjectionMatrix()
  sun.shadow.bias = -.0004; sun.shadow.normalBias = .05; sun.shadow.radius = 4
  const bounce = new T.DirectionalLight(0xd9e4ee, .35); bounce.position.set(-20, 6, 20); scene.add(bounce)
  scene.traverse(o => { if (o instanceof T.Mesh && o.material !== skylight) { o.castShadow = true; o.receiveShadow = true } })

  const target = new T.Vector3()
  return {
    scene,
    frame(t, camera, look) {
      camera.fov = 48; camera.updateProjectionMatrix()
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
