import * as T from 'three'
import { conductorMaterials } from '@/lib/conductor-models'
import { createCableKit } from '@/lib/cable-models'
import { drawnMarks, pvcGrain, legendShell } from '@/lib/cable-scene-fx'
import { productModel } from '@/lib/product-viewer'
import { createStudioSet, type Shot } from '@/lib/hero-film/studio-set'
import type { Look } from '@/lib/hero-film/look'
import { drift, ease, easeInOut, lerp, mulberry, span } from './util'
import { createWorksSet, weathered } from './works'

/** The armouring line around the assembly shot: a cage of galvanised wire bobbins turning on the cable's axis behind it,
 * and a pair of guide rollers with their stand. Returns the per-frame pose. */
function armouringLine(scene: T.Scene) {
  const paint = weathered(0x2c5f8c, { metalness: .3, roughness: .5, repeat: 1.5, wear: 6 })
  const steel = weathered(0x9aa2a8, { metalness: .9, roughness: .3, repeat: 3, wear: 7 })
  const galv = new T.MeshStandardMaterial({ color: 0xb9c2c8, metalness: .85, roughness: .38 })
  const cage = new T.Group(); cage.position.z = -9; scene.add(cage)
  const ring = new T.Mesh(new T.TorusGeometry(4.2, .3, 16, 96), paint); cage.add(ring)
  const ring2 = ring.clone(); ring2.position.z = -3.5; cage.add(ring2)
  const spool = new T.CylinderGeometry(.6, .6, 1.1, 32); spool.rotateX(Math.PI / 2)
  for (let k = 0; k < 10; k++) { const a = k / 10 * Math.PI * 2, b = new T.Mesh(spool, galv); b.position.set(Math.cos(a) * 3.1, Math.sin(a) * 3.1, -1.75); cage.add(b) }
  const rollerGeo = new T.CylinderGeometry(.55, .55, 1.6, 40); rollerGeo.rotateZ(Math.PI / 2)
  const rollers = [0, 1].map(i => { const r = new T.Mesh(rollerGeo, steel); r.position.set(0, i ? 1.35 : -1.35, 6.5); scene.add(r); return r })
  const stand = new T.Mesh(new T.BoxGeometry(.5, 5, .5), paint); stand.position.set(1.2, -1.7, 6.5); scene.add(stand)
  return (t: number) => { cage.rotation.z = t * 1.6; rollers.forEach((r, i) => { r.rotation.x = (i ? -1 : 1) * t * 2.4 }) }
}

/**
 * The making act: wire drawing, insulation through the cooling trough, and the armoured cable assembling.
 * Each shot is a pure function of its local time; machines are illustrative, not drawings of PCI's actual line.
 */

const paint = () => new T.MeshStandardMaterial({ color: 0x2a4e6e, metalness: .35, roughness: .45 })      // machine enamel (as the site's stranding shot)
const steel = () => new T.MeshStandardMaterial({ color: 0x8e979e, metalness: .9, roughness: .32 })
const darkSteel = () => new T.MeshStandardMaterial({ color: 0x3b4247, metalness: .8, roughness: .5 })

/** Deterministic spray: droplets leave a nozzle along a cone and fall; position is a function of t only. */
function spray(parent: T.Object3D, origin: T.Vector3, dir: T.Vector3, { count = 260, speed = 4, spread = .35, life = .7, size = .035, seed = 1, colour = 0xdfeef5 } = {}) {
  const rnd = mulberry(seed)
  const geo = new T.BufferGeometry()
  const pos = new Float32Array(count * 3)
  geo.setAttribute('position', new T.BufferAttribute(pos, 3))
  const mat = new T.PointsMaterial({ color: colour, size, transparent: true, opacity: .55, depthWrite: false, blending: T.AdditiveBlending })
  const pts = new T.Points(geo, mat); pts.frustumCulled = false; parent.add(pts)
  const p = Array.from({ length: count }, () => ({ phase: rnd(), v: new T.Vector3(dir.x + (rnd() - .5) * spread, dir.y + (rnd() - .5) * spread, dir.z + (rnd() - .5) * spread).normalize().multiplyScalar(speed * (.7 + rnd() * .6)) }))
  return (t: number) => {
    p.forEach((q, i) => {
      const a = ((t / life + q.phase) % 1) * life
      pos[i * 3] = origin.x + q.v.x * a; pos[i * 3 + 1] = origin.y + q.v.y * a - 4.9 * a * a; pos[i * 3 + 2] = origin.z + q.v.z * a
    })
    geo.attributes.position.needsUpdate = true
  }
}

/** Soft rising steam/mist: camera-facing sprites drifting up, seeded. */
function vapour(parent: T.Object3D, box: { min: T.Vector3, max: T.Vector3 }, { count = 40, rise = .6, life = 3, size = 2.2, seed = 3, opacity = .07 } = {}) {
  const rnd = mulberry(seed)
  const c = document.createElement('canvas'); c.width = c.height = 128
  const g = c.getContext('2d')!
  const grad = g.createRadialGradient(64, 64, 0, 64, 64, 64); grad.addColorStop(0, 'rgba(255,255,255,1)'); grad.addColorStop(1, 'rgba(255,255,255,0)')
  g.fillStyle = grad; g.fillRect(0, 0, 128, 128)
  const tex = new T.CanvasTexture(c)
  const sprites = Array.from({ length: count }, () => {
    const m = new T.SpriteMaterial({ map: tex, transparent: true, depthWrite: false, opacity: 0, color: 0xf3f6f8 })
    const s = new T.Sprite(m); parent.add(s)
    return { s, m, x: lerp(box.min.x, box.max.x, rnd()), z: lerp(box.min.z, box.max.z, rnd()), phase: rnd(), scale: size * (.6 + rnd() * .8) }
  })
  return (t: number) => sprites.forEach(q => {
    const a = (t / life + q.phase) % 1
    q.s.position.set(q.x + Math.sin(a * 6 + q.phase * 9) * .3, box.min.y + a * rise * life, q.z)
    q.s.scale.setScalar(q.scale * (.6 + a))
    q.m.opacity = opacity * Math.sin(Math.PI * a)
  })
}

// ------------------------------------------------------------------------------------------------ wire drawing
export function createDrawingShot(renderer: T.WebGLRenderer): Shot {
  const set = createStudioSet(renderer, { glow: 0xffa25a, glowAt: new T.Vector3(.4, .2, -1), envIntensity: .6, glowStrength: .14, size: 300 })
  const { scene } = set
  const metals = conductorMaterials()
  const enamel = paint(), st = steel(), dk = darkSteel()
  const marksIn = drawnMarks(true), marksOut = drawnMarks(true)
  const rodMat = metals.aluminium.clone(); rodMat.roughnessMap = marksIn; rodMat.bumpMap = marksIn; rodMat.bumpScale = .6
  const wireMat = metals.aluminium.clone(); wireMat.roughnessMap = marksOut; wireMat.roughness = .22
  const RIN = .5, ROUT = .16
  // Rod in (from the left), wire out (to the right). Cylinders along X.
  const rod = new T.Mesh(new T.CylinderGeometry(RIN, RIN, 40, 48, 1).rotateZ(Math.PI / 2), rodMat); rod.position.x = -20.6; scene.add(rod)
  const wire = new T.Mesh(new T.CylinderGeometry(ROUT, ROUT, 12, 32, 1).rotateZ(Math.PI / 2), wireMat); wire.position.x = 5.6; scene.add(wire)
  marksIn.repeat.set(1, 30); marksOut.repeat.set(1, 30)
  // Die box: a heavy block with the die insert, glowing warm where the metal is drawn.
  const box = new T.Group(); scene.add(box)
  const block = new T.Mesh(new T.BoxGeometry(1.8, 3.4, 3.4), enamel); box.add(block)
  const plinth = new T.Mesh(new T.BoxGeometry(2.6, 3, 4), enamel); plinth.position.y = -3.2; box.add(plinth)
  const insertRing = new T.Mesh(new T.TorusGeometry(.78, .16, 24, 64).rotateY(Math.PI / 2), st); insertRing.position.x = -.92; box.add(insertRing)
  const bell = new T.Mesh(new T.CylinderGeometry(.62, .3, .4, 48, 1, true).rotateZ(Math.PI / 2), st); bell.position.x = -.95; box.add(bell)
  const heatMat = new T.MeshStandardMaterial({ color: 0x1a0a04, emissive: 0xff7a2a, emissiveIntensity: 1.1, roughness: .6 })
  const heat = new T.Mesh(new T.RingGeometry(.5, .62, 64).rotateY(-Math.PI / 2), heatMat); heat.position.x = -1.16; box.add(heat)
  const exitRing = new T.Mesh(new T.TorusGeometry(.3, .07, 16, 48).rotateY(Math.PI / 2), st); exitRing.position.x = .92; box.add(exitRing)
  const warm = new T.PointLight(0xff9a4a, 7, 7, 1.8); warm.position.set(-1.6, .3, .9); scene.add(warm)
  // Coolant pipes over the die with nozzles spraying onto the rod.
  const pipeMat = dk
  for (const z of [-.9, .9]) {
    const pts = [new T.Vector3(-2.4, 4, z * 2), new T.Vector3(-2.4, 2.2, z * 1.6), new T.Vector3(-1.6, 1.1, z * .8)]
    scene.add(new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(pts), 32, .09, 12), pipeMat))
  }
  const sprays = [-1, 1].map((z, i) => spray(scene, new T.Vector3(-1.6, 1.05, z * .8), new T.Vector3(-.2, -1, -z * .55), { seed: 11 + i, speed: 3.2, life: .45, count: 320 }))
  const mist = vapour(scene, { min: new T.Vector3(-3.5, -.4, -1.5), max: new T.Vector3(-.8, -.2, 1.5) }, { count: 28, rise: .8, life: 2.6, size: 2.6, seed: 5, opacity: .06 })
  // Capstan: the drawn wire wraps a turning drum.
  const capstan = new T.Group(); capstan.position.set(11.6, -1.9, 0); scene.add(capstan)
  const drum = new T.Mesh(new T.CylinderGeometry(2.1, 2.1, 1.8, 72).rotateX(Math.PI / 2), dk); capstan.add(drum)
  for (let k = 0; k < 6; k++) { const ring = new T.Mesh(new T.TorusGeometry(2.1 + ROUT, ROUT, 16, 96), wireMat); ring.position.z = -.6 + k * .24; capstan.add(ring) }
  const flange = new T.Mesh(new T.CylinderGeometry(2.6, 2.6, .12, 72).rotateX(Math.PI / 2), enamel); flange.position.z = -1; capstan.add(flange)
  const floor = new T.Mesh(new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x0c1420, roughness: .55, metalness: .2 })); floor.position.y = -4.7; scene.add(floor)
  scene.traverse(o => { if (o instanceof T.Mesh) { o.castShadow = true; o.receiveShadow = true } })
  set.key.position.set(-4, 8, 7); set.key.intensity = 2.2
  set.rim.position.set(6, 4, -7); set.rim.intensity = 2.6

  const VIN = .55, VOUT = VIN * (RIN / ROUT) ** 2
  const target = new T.Vector3()
  return {
    scene,
    frame(t, camera, look) {
      camera.fov = 34; camera.updateProjectionMatrix()
      // Metal moves through the die: texture runs with the surface speed in and out.
      marksIn.offset.y = -(t * VIN) / 40 * 30
      marksOut.offset.y = -(t * VOUT) / 12 * 30
      capstan.rotation.z = -t * VOUT / 2.1
      sprays.forEach(s => s(t)); mist(t)
      heatMat.emissiveIntensity = 1 + .15 * Math.sin(t * 9)
      // From the glowing die mouth (match from the beacon's warm cut end), pulling back along the rod.
      const u = easeInOut(t / 4.5)
      camera.position.set(lerp(-4.2, -.6, u) + drift(t * .4, 41) * .04, lerp(.9, 3.1, u) + drift(t * .45, 42) * .03, lerp(2.8, 12.5, u))
      target.set(lerp(-1.2, 4.6, u), lerp(0, -.8, u), 0)
      camera.up.set(0, 1, 0); camera.lookAt(target)
      look.setDepthOfField(camera.position.distanceTo(new T.Vector3(lerp(-1, 3, u), 0, 0)), .0012, .01)
      look.setAo(.6, .6)
      look.setBloom(.3, 1.4, .5)
      look.setFlare(.5, .5, 0)
    },
    dispose() { set.dispose() },
  }
}

// ------------------------------------------------------------------------------------------------ insulation
export function createInsulationShot(renderer: T.WebGLRenderer): Shot {
  const set = createStudioSet(renderer, { glow: 0x7fb6ff, glowAt: new T.Vector3(-.3, .3, -1), envIntensity: .65, glowStrength: .1, size: 400 })
  const { scene } = set
  const kit = createCableKit()
  const enamel = paint(), st = steel(), dk = darkSteel()
  const grains = kit.materials.colours.map(() => { const g = pvcGrain(); g.repeat.set(1, 40); return g })
  const cores = kit.materials.colours.map((c, i) => { const m = c.clone(); m.roughnessMap = grains[i]; m.bumpMap = grains[i]; m.bumpScale = .3; return m })
  const ZS = [-1.5, -.5, .5, 1.5]
  // Extruder bank: a barrel from the back feeding a crosshead with four dies (one colour each).
  const head = new T.Group(); scene.add(head)
  const crosshead = new T.Mesh(new T.BoxGeometry(2.2, 2.2, 4.8), enamel); head.add(crosshead)
  const barrel = new T.Mesh(new T.CylinderGeometry(.9, .9, 9, 48).rotateX(Math.PI / 2), st); barrel.position.set(-1.2, .3, -6.4); head.add(barrel)
  const hopper = new T.Mesh(new T.CylinderGeometry(1.3, .4, 2.2, 32), enamel); hopper.position.set(-1.2, 2.4, -9); head.add(hopper)
  for (let k = 0; k < 5; k++) { const band = new T.Mesh(new T.CylinderGeometry(.98, .98, .35, 40).rotateX(Math.PI / 2), dk); band.position.set(-1.2, .3, -3.6 - k * 1.3); head.add(band) }
  ZS.forEach(z => { const die = new T.Mesh(new T.CylinderGeometry(.42, .5, .5, 40).rotateZ(Math.PI / 2), st); die.position.set(1.3, 0, z); head.add(die) })
  // Conductor entering from the left, insulated cores leaving to the right.
  const conductor = new T.Mesh(new T.CylinderGeometry(.14, .14, 14, 24).rotateZ(Math.PI / 2), conductorMaterials().aluminium)
  ZS.forEach(z => { const c = conductor.clone(); c.position.set(-8, 0, z); scene.add(c) })
  const coreMeshes = ZS.map((z, i) => { const m = new T.Mesh(new T.CylinderGeometry(.24, .24, 40, 40).rotateZ(Math.PI / 2), cores[i]); m.position.set(21.4, 0, z); scene.add(m); return m })
  // Cooling trough: a stainless channel with water the cores run through.
  const trough = new T.Group(); scene.add(trough)
  const tMat = new T.MeshStandardMaterial({ color: 0xaab4bb, metalness: .9, roughness: .28 })
  const L = 36, X0 = 3.2
  const bottom = new T.Mesh(new T.BoxGeometry(L, .12, 5), tMat); bottom.position.set(X0 + L / 2, -.75, 0); trough.add(bottom)
  for (const z of [-2.5, 2.5]) { const wall = new T.Mesh(new T.BoxGeometry(L, 1.1, .1), tMat); wall.position.set(X0 + L / 2, -.25, z); trough.add(wall) }
  const legs = new T.Mesh(new T.BoxGeometry(L, 3, 4.4), dk); legs.position.set(X0 + L / 2, -2.4, 0); trough.add(legs)
  // Water: a moving ripple normal map on a glossy dark-teal surface.
  const nc = document.createElement('canvas'); nc.width = nc.height = 256
  { const g = nc.getContext('2d')!, img = g.createImageData(256, 256), rnd = mulberry(77)
    const h = new Float32Array(256 * 256)
    for (let k = 0; k < 40; k++) { const cx = rnd() * 256, cy = rnd() * 256, f = .05 + rnd() * .12; for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) h[y * 256 + x] += Math.sin(Math.hypot(x - cx, y - cy) * f) / 40 }
    for (let y = 0; y < 256; y++) for (let x = 0; x < 256; x++) { const dx = h[y * 256 + (x + 1) % 256] - h[y * 256 + x], dy = h[((y + 1) % 256) * 256 + x] - h[y * 256 + x]; img.data.set([128 + dx * 900, 128 + dy * 900, 255, 255], (y * 256 + x) * 4) }
    g.putImageData(img, 0, 0) }
  const ripple = new T.CanvasTexture(nc); ripple.wrapS = ripple.wrapT = T.RepeatWrapping; ripple.repeat.set(10, 1.4)
  const water = new T.Mesh(new T.PlaneGeometry(L - .2, 4.9).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ color: 0x0b2a35, roughness: .06, metalness: .1, normalMap: ripple, normalScale: new T.Vector2(.35, .35), transparent: true, opacity: .82, clearcoat: 1, envMapIntensity: 1.3 }))
  water.position.set(X0 + L / 2, .02, 0); trough.add(water)
  const sprays = [6, 12, 18].map((x, i) => spray(scene, new T.Vector3(x, 1.6, -2.4), new T.Vector3(0, -.3, 1), { seed: 30 + i, speed: 2.6, life: .55, count: 160, size: .045 }))
  const steam = vapour(scene, { min: new T.Vector3(1.8, .1, -2.2), max: new T.Vector3(9, .3, 2.2) }, { count: 46, rise: .5, life: 3.4, size: 3.2, seed: 9, opacity: .09 })
  const floor = new T.Mesh(new T.PlaneGeometry(300, 300).rotateX(-Math.PI / 2), new T.MeshStandardMaterial({ color: 0x0c1420, roughness: .5, metalness: .2 })); floor.position.y = -3.9; scene.add(floor)
  const lamps = [4, 14, 24].map(x => { const l = new T.PointLight(0xffd2a0, 40, 22, 1.6); l.position.set(x, 7, 0); scene.add(l); return l })
  void lamps
  scene.traverse(o => { if (o instanceof T.Mesh && o !== water) { o.castShadow = true; o.receiveShadow = true } })
  set.key.position.set(5, 9, 8); set.key.intensity = 1.8
  set.rim.position.set(-6, 5, -8); set.rim.intensity = 2.2

  const SPEED = 2.2
  const target = new T.Vector3()
  return {
    scene,
    frame(t, camera, look) {
      camera.fov = 36; camera.updateProjectionMatrix()
      grains.forEach(g => { g.offset.y = -t * SPEED / 40 * 40 })
      coreMeshes.forEach((m, i) => { m.position.y = -.08 + Math.sin(t * 1.3 + i) * .01 })
      ripple.offset.set(-t * .25, t * .03)
      sprays.forEach(s => s(t)); steam(t)
      // One continuous dolly from the crosshead down the trough, high three-quarter view.
      const u = easeInOut(t / 4.5)
      camera.position.set(lerp(-1.5, 15, u) + drift(t * .35, 51) * .05, lerp(4.2, 3.4, u), lerp(7.6, 6.4, u))
      target.set(lerp(2.2, 20, u), -.2, 0)
      camera.up.set(0, 1, 0); camera.lookAt(target)
      look.setDepthOfField(camera.position.distanceTo(new T.Vector3(lerp(2.2, 17, u), 0, 0)), .0012, .01)
      look.setAo(.8, .6)
      look.setBloom(.3, 1.3, .5)
      look.setFlare(.5, .5, 0)
    },
    dispose() { set.dispose(); kit.dispose() },
  }
}

// ------------------------------------------------------------------------------------------------ laying up, armour, sheath
export function createAssemblyShot(renderer: T.WebGLRenderer): Shot {
  // On the works floor (works.ts), beside the armouring line: a spinning cage of galvanised wire bobbins behind the
  // cable and guide rollers in front, both soft in the depth of field.
  const set = createWorksSet(renderer, { floorY: -4.2, haze: .02, columns: false })
  const { scene } = set
  const line = armouringLine(scene)
  const model = productModel('lt-xlpe-cable')
  scene.add(model.group)
  // "PCI CABLES" printed along the sheath, as on PCI's cable (lib/cable-scene-fx.ts legendShell).
  const root = model.group.children[0] as T.Group
  const legend = legendShell(.8, 3.1, '4C × 95 SQ.MM · 1.1 KV · AL/XLPE/A2XFY')
  legend.mesh.position.y = -1.25
  // Half a turn about the print's own normal, so the legend reads upright from the camera's side.
  legend.mesh.quaternion.setFromAxisAngle(new T.Vector3(Math.sin(.38), 0, Math.cos(.38)), Math.PI)
  root.add(legend.mesh)
  scene.traverse(o => { if (o instanceof T.Mesh) { o.castShadow = true; o.receiveShadow = true } })
  set.key.position.set(5, 7, 6); set.key.intensity = 2.6
  set.rim.position.set(-7, 3, -6); set.rim.intensity = 2.8
  const target = new T.Vector3()
  const printAt = new T.Vector3(), axisAt = new T.Vector3(), normal = new T.Vector3(), endCam = new T.Vector3(), startCam = new T.Vector3()
  return {
    scene,
    frame(t, camera, look) {
      camera.fov = 32; camera.updateProjectionMatrix()
      // Assembly runs in reverse of the site's "separate": strands close, cores lay up, bedding, armour, then the sheath.
      const close = 1 - easeInOut(span(t, .1, 3.5))
      model.separate(close)
      legend.mesh.visible = close < .02
      ;(legend.mesh.material as T.MeshStandardMaterial).opacity = ease(span(t, 3.45, 3.9))
      ;(legend.mesh.material as T.MeshStandardMaterial).transparent = true
      // The cable turns slowly about its axis as it is laid up, then settles with the print toward the camera.
      model.group.rotation.set(0, 0, lerp(-1.1, 0, easeInOut(span(t, 0, 4))))
      const u = easeInOut(t / 4.5)
      // End framing is solved from the print itself: the camera settles square to the legend's centre.
      model.group.updateMatrixWorld(true)
      printAt.set(Math.sin(.38) * .8, 0, Math.cos(.38) * .8); legend.mesh.localToWorld(printAt)
      axisAt.set(0, 0, 0); legend.mesh.localToWorld(axisAt)
      normal.subVectors(printAt, axisAt).normalize()
      endCam.copy(printAt).addScaledVector(normal, 6.2); endCam.y += 1.1
      const a = -.9
      startCam.set(Math.sin(a) * 7.5, 2.6, Math.cos(a) * 7.5)
      // Swing round the cable on an arc (direction slerped, distance eased), never a straight line through it.
      const r0 = startCam.length(), r1 = endCam.length()
      const q = new T.Quaternion().setFromUnitVectors(startCam.clone().normalize(), endCam.clone().normalize())
      camera.position.copy(startCam).normalize().applyQuaternion(new T.Quaternion().slerp(q, u)).multiplyScalar(lerp(r0, r1, u))
      target.lerpVectors(new T.Vector3(0, 0, -.4), printAt, u)
      camera.up.set(0, 1, 0); camera.lookAt(target)
      line(t)
      look.setDepthOfField(camera.position.distanceTo(target), .0016, .012)
      look.setAo(.6, .6)
      look.setBloom(.35, 1.3, .5)
      look.setFlare(.5, .5, 0)
    },
    dispose() { model.dispose(); legend.dispose(); set.dispose() },
  }
}
