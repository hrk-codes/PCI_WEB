import * as T from 'three'
import { createStudioEnvironment } from '@/lib/studio'
import { mulberry } from './util'

/**
 * The works: a dim cable-factory hall for the 3D making shots, so they sit beside the real machine footage.
 * Rows of high-bay lamps (they fall out of focus into bokeh), steel columns, blue machines in the haze,
 * a tread-plate floor, and weathered enamel and worn steel instead of clean studio paint.
 */

/** Seeded value noise, summed over octaves, as a canvas: the base for grime, wear and tread plate. */
function noiseCanvas(size: number, seed: number, octaves = 5, paint?: (v: number, x: number, y: number) => [number, number, number]) {
  const rnd = mulberry(seed)
  const grids = Array.from({ length: octaves }, (_, o) => {
    const n = 4 << o
    return { n, v: Float32Array.from({ length: n * n }, () => rnd()) }
  })
  const c = document.createElement('canvas'); c.width = c.height = size
  const ctx = c.getContext('2d')!
  const img = ctx.createImageData(size, size)
  const smooth = (x: number) => x * x * (3 - 2 * x)
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    let v = 0, amp = .5, sum = 0
    for (const { n, v: g } of grids) {
      const fx = x / size * n, fy = y / size * n
      const x0 = Math.floor(fx), y0 = Math.floor(fy), tx = smooth(fx - x0), ty = smooth(fy - y0)
      const at = (i: number, j: number) => g[((j % n) * n) + (i % n)]
      const a = at(x0, y0) + (at(x0 + 1, y0) - at(x0, y0)) * tx
      const b = at(x0, y0 + 1) + (at(x0 + 1, y0 + 1) - at(x0, y0 + 1)) * tx
      v += (a + (b - a) * ty) * amp; sum += amp; amp *= .55
    }
    v /= sum
    const [r, g, b] = paint ? paint(v, x, y) : [v * 255, v * 255, v * 255]
    const i = (y * size + x) * 4
    img.data[i] = r; img.data[i + 1] = g; img.data[i + 2] = b; img.data[i + 3] = 255
  }
  ctx.putImageData(img, 0, 0)
  return c
}

const textures: T.Texture[] = []
function tex(c: HTMLCanvasElement, repeat: number, colour = false) {
  const t = new T.CanvasTexture(c)
  t.wrapS = t.wrapT = T.RepeatWrapping
  t.repeat.set(repeat, repeat)
  t.anisotropy = 8
  if (colour) t.colorSpace = T.SRGBColorSpace
  textures.push(t)
  return t
}

let grimeColour: HTMLCanvasElement | undefined, grimeRough: HTMLCanvasElement | undefined
/** Weathered machine enamel or worn steel: colour mottled with grime, roughness broken up by wear and oil. */
export function weathered(colour: number, { metalness = .35, roughness = .5, repeat = 2, wear = 1 } = {}) {
  grimeColour ??= noiseCanvas(512, 11, 6, (v) => { const g = 255 * (.8 + .2 * Math.pow(v, .8)); return [g, g * .985, g * .97] })
  grimeRough ??= noiseCanvas(512, 23, 6, (v) => { const g = 255 * Math.min(1, .75 + .35 * (v - .5)); return [g, g, g] })
  const m = new T.MeshStandardMaterial({ color: colour, metalness, roughness: Math.min(1, roughness * 1.6), map: tex(grimeColour, repeat, true), roughnessMap: tex(grimeRough, repeat * 1.3) })
  m.map!.offset.set(wear * .37 % 1, wear * .61 % 1)
  return m
}

/** Diamond tread plate for the floor: a normal map of raised lozenges. */
function treadNormal() {
  const size = 256, c = document.createElement('canvas'); c.width = c.height = size
  const ctx = c.getContext('2d')!
  ctx.fillStyle = 'rgb(128,128,255)'; ctx.fillRect(0, 0, size, size)
  const lozenge = (x: number, y: number, a: number) => {
    ctx.save(); ctx.translate(x, y); ctx.rotate(a)
    const g = ctx.createLinearGradient(-14, 0, 14, 0)
    g.addColorStop(0, 'rgb(70,128,230)'); g.addColorStop(.5, 'rgb(128,128,255)'); g.addColorStop(1, 'rgb(186,128,230)')
    ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(0, 0, 16, 3.2, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore()
  }
  for (let y = 0; y < size + 32; y += 32) for (let x = 0; x < size + 32; x += 32) {
    lozenge(x, y, .78); lozenge(x + 16, y + 16, -.78)
  }
  const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(60, 60); textures.push(t)
  return t
}

export function createWorksSet(renderer: T.WebGLRenderer, { floorY = -5, haze = .012, envIntensity = .55, lampColour = 0xffd9a8, hallLength = 160, columns = true, machines = true, practicals = true } = {}) {
  const scene = new T.Scene()
  const env = createStudioEnvironment(renderer)
  scene.environment = env.texture
  scene.environmentIntensity = envIntensity
  scene.background = new T.Color(0x05080c)
  scene.fog = new T.FogExp2(0x1b232c, haze)
  const geos: T.BufferGeometry[] = []
  const mats: T.Material[] = []
  const keep = <G extends T.BufferGeometry>(g: G) => { geos.push(g); return g }
  const own = <M extends T.Material>(m: M) => { mats.push(m); return m }

  // Floor: oily tread plate.
  const floorMat = own(weathered(0x3a3f44, { metalness: .75, roughness: .55, repeat: 14 }))
  floorMat.normalMap = treadNormal(); floorMat.normalScale.set(.6, .6)
  const floor = new T.Mesh(keep(new T.PlaneGeometry(400, 400).rotateX(-Math.PI / 2)), floorMat)
  floor.position.y = floorY; floor.receiveShadow = true; scene.add(floor)

  // High-bay lamps in rows down the hall: bright discs that the depth of field turns into bokeh.
  const lampMat = own(new T.MeshBasicMaterial({ color: lampColour, toneMapped: false }))
  const lampMat2 = own(new T.MeshBasicMaterial({ color: 0xbfd8ff, toneMapped: false }))
  const lampGeo = keep(new T.CylinderGeometry(1.1, 1.1, .2, 24))
  const housingGeo = keep(new T.CylinderGeometry(1.5, 1.9, 1.2, 24, 1, true))
  const housingMat = own(weathered(0x2b3036, { metalness: .6, roughness: .6 }))
  const ceiling = floorY + 26
  for (let row = 0; row < 7; row++) for (const x of [-30, -12, 6, 24, 42]) {
    const z = -18 - row * (hallLength / 7)
    const lamp = new T.Mesh(lampGeo, (row + x) % 3 === 0 ? lampMat2 : lampMat); lamp.position.set(x, ceiling - .7, z); scene.add(lamp)
    const housing = new T.Mesh(housingGeo, housingMat); housing.position.set(x, ceiling, z); scene.add(housing)
  }
  // Roof trusses and steel columns, dark against the haze.
  const beamMat = own(weathered(0x2e3338, { metalness: .5, roughness: .7, repeat: 6 }))
  const truss = keep(new T.BoxGeometry(120, .9, .9))
  const column = keep(new T.BoxGeometry(1.4, 30, 1.4))
  if (columns) {
    for (let i = 0; i < 9; i++) { const b = new T.Mesh(truss, beamMat); b.position.set(6, ceiling + 1.5, -10 - i * 18); scene.add(b) }
    for (let i = 0; i < 8; i++) for (const x of [-38, 50]) { const c = new T.Mesh(column, beamMat); c.position.set(x, floorY + 15, -14 - i * 22); scene.add(c) }
  }
  // Practical lights on the machines at working height, all round: small points that become bokeh behind the subject.
  const dotGeo = keep(new T.SphereGeometry(.22, 12, 8))
  const dots = [own(new T.MeshBasicMaterial({ color: 0xffc27a, toneMapped: false })), own(new T.MeshBasicMaterial({ color: 0xd6e6ff, toneMapped: false })), own(new T.MeshBasicMaterial({ color: 0xff5a2a, toneMapped: false }))]
  const rd = mulberry(57)
  for (let i = 0; i < (practicals ? 60 : 0); i++) {
    const a = rd() * Math.PI * 2, r = 22 + rd() * 50
    const d = new T.Mesh(dotGeo, dots[rd() < .12 ? 2 : rd() < .55 ? 0 : 1]); d.position.set(Math.cos(a) * r, floorY + 1 + rd() * 9, Math.sin(a) * r); scene.add(d)
  }
  // Machines down the hall: blue enamel housings with steel drums, silhouettes in the haze.
  const blue = own(weathered(0x2c5f8c, { metalness: .3, roughness: .5 }))
  const steelM = own(weathered(0x8a9298, { metalness: .85, roughness: .4 }))
  const rnd = mulberry(91)
  for (let i = 0; i < (machines ? 14 : 0); i++) {
    const side = i % 2 ? 1 : -1
    const x = side * (16 + rnd() * 14), z = -26 - i * 10 - rnd() * 6
    const w = 4 + rnd() * 6, h = 3 + rnd() * 5, d = 3 + rnd() * 4
    const body = new T.Mesh(keep(new T.BoxGeometry(w, h, d)), blue); body.position.set(x, floorY + h / 2, z); scene.add(body)
    if (rnd() > .4) {
      const r = 2 + rnd() * 2.5
      const drum = new T.Mesh(keep(new T.CylinderGeometry(r, r, 1.6, 36)), steelM); drum.rotation.z = Math.PI / 2; drum.position.set(x - side * (w / 2 + 1.2), floorY + r, z); scene.add(drum)
    }
  }

  const key = new T.DirectionalLight(0xffe2c2, 3); key.position.set(6, 9, 6)
  const rim = new T.DirectionalLight(0x9cc6ff, 2.4); rim.position.set(-7, 5, -8)
  const fill = new T.HemisphereLight(0x9ab4cf, 0x15181c, .45)
  scene.add(key, rim, fill)
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -14, right: 14, top: 14, bottom: -14, near: .5, far: 60 })
  return {
    scene, key, rim, fill, floor,
    dispose() { env.dispose(); geos.forEach(g => g.dispose()); mats.forEach(m => m.dispose()); textures.forEach(t => t.dispose()) },
  }
}
