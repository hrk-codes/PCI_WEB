import * as T from 'three'
import { buildConductor, conductorMaterials, constructions } from '@/lib/conductor-models'
import type { Shot } from '@/lib/hero-film/studio-set'
import { createWorksSet, weathered } from './works'
import { drift, ease, easeInOut, lerp } from './util'

/**
 * Making 02 · stranding, as a heavy rigid strander on the works floor (after the site's stranding shot, made
 * industrial): a long cage of four bolted ring frames and three banks of six bobbins spins hard, the wires whip in
 * to a bolted closing die, and the ACSR conductor turns out of it toward the camera. Weathered blue enamel and worn
 * steel, high-bay lamps in the haze. Illustrative, not a drawing of PCI's actual line.
 */
const SPIN = 2.1 // cage rad/s
const FEED = 1.4 // conductor units/s out of the die

export function createHeavyStrandingShot(renderer: T.WebGLRenderer): Shot {
  const set = createWorksSet(renderer, { floorY: -6.2, haze: .016 })
  const { scene } = set
  const geos: T.BufferGeometry[] = []
  const keep = <G extends T.BufferGeometry>(g: G) => { geos.push(g); return g }
  const paint = weathered(0x2c5f8c, { metalness: .3, roughness: .5, repeat: 1.5 })
  const paint2 = weathered(0x24506f, { metalness: .3, roughness: .55, repeat: 1.2, wear: 2 })
  const steel = weathered(0x9aa2a8, { metalness: .9, roughness: .3, repeat: 3, wear: 3 })
  const darkSteel = weathered(0x40474d, { metalness: .8, roughness: .45, repeat: 2, wear: 4 })
  const metals = conductorMaterials()
  const wound = metals.aluminium.clone(); wound.roughness = .32

  // Closing die: a heavy bolted block with a bell-mouth, on a cast pedestal.
  const die = new T.Group()
  die.add(new T.Mesh(keep(new T.BoxGeometry(3.6, 3.6, 1.8)), paint))
  const plate = new T.Mesh(keep(new T.CylinderGeometry(1.7, 1.7, .35, 48)), darkSteel); plate.rotation.x = Math.PI / 2; plate.position.z = .95; die.add(plate)
  const mouth = new T.Mesh(keep(new T.CylinderGeometry(1.3, .9, .4, 40, 1, true)), steel); mouth.rotation.x = Math.PI / 2; mouth.position.z = -1.05; die.add(mouth)
  const bolt = keep(new T.CylinderGeometry(.13, .13, .22, 6)); bolt.rotateX(Math.PI / 2)
  for (let k = 0; k < 8; k++) { const a = k / 8 * Math.PI * 2, b = new T.Mesh(bolt, steel); b.position.set(Math.cos(a) * 1.4, Math.sin(a) * 1.4, 1.2); die.add(b) }
  const pedestal = new T.Mesh(keep(new T.BoxGeometry(2.8, 4.6, 2.8)), paint2); pedestal.position.y = -4; die.add(pedestal)
  scene.add(die)

  // The cage: four ring frames with spokes and bolt circles, six tie bars, three banks of six bobbins.
  const cage = new T.Group()
  const ringZ = [-3.4, -9.2, -15, -20.8]
  for (const z of ringZ) {
    const ring = new T.Mesh(keep(new T.TorusGeometry(4.5, .32, 18, 120)), paint); ring.position.z = z; cage.add(ring)
    for (let k = 0; k < 18; k++) { const a = k / 18 * Math.PI * 2, b = new T.Mesh(bolt, steel); b.position.set(Math.cos(a) * 4.5, Math.sin(a) * 4.5, z + .36); cage.add(b) }
  }
  for (let k = 0; k < 6; k++) {
    const a = (k + .5) / 6 * Math.PI * 2, bar = new T.Mesh(keep(new T.CylinderGeometry(.16, .16, 17.6, 12)), steel)
    bar.rotation.x = Math.PI / 2; bar.position.set(Math.cos(a) * 4.2, Math.sin(a) * 4.2, -12.1); cage.add(bar)
  }
  const hubGeo = keep(new T.CylinderGeometry(.66, .66, 1.4, 40)); hubGeo.rotateX(Math.PI / 2)
  const turnsGeo = keep(new T.CylinderGeometry(.74, .74, 1.36, 48, 30)); turnsGeo.rotateX(Math.PI / 2)
  { const p = turnsGeo.attributes.position; for (let i = 0; i < p.count; i++) { const z = p.getZ(i), r = Math.hypot(p.getX(i), p.getY(i)); if (r > .68) { const k = 1 + Math.sin(z * 64) * .014; p.setXY(i, p.getX(i) * k, p.getY(i) * k) } } turnsGeo.computeVertexNormals() }
  const flangeGeo = keep(new T.CylinderGeometry(1.12, 1.12, .1, 56)); flangeGeo.rotateX(Math.PI / 2)
  const bobbins: { exit: T.Object3D }[] = []
  for (const [bank, z] of [[0, -6.3], [1, -12.1], [2, -17.9]] as const) for (let k = 0; k < 6; k++) {
    const a = (k + bank * .33) / 6 * Math.PI * 2
    const b = new T.Group(); b.position.set(Math.cos(a) * 2.95, Math.sin(a) * 2.95, z)
    b.add(new T.Mesh(turnsGeo, wound), new T.Mesh(hubGeo, darkSteel))
    for (const dz of [-.74, .74]) { const f = new T.Mesh(flangeGeo, darkSteel); f.position.z = dz; b.add(f) }
    const exit = new T.Object3D(); exit.position.set(0, .78, .8); b.add(exit)
    cage.add(b); bobbins.push({ exit })
  }
  scene.add(cage)
  // Bearing housings and the machine bed the cage turns in.
  for (const z of [-1.9, -22.4]) {
    const housing = new T.Mesh(keep(new T.TorusGeometry(5.3, .75, 20, 96)), paint2); housing.position.z = z; scene.add(housing)
    const foot = new T.Mesh(keep(new T.BoxGeometry(7, 3.2, 1.8)), paint2); foot.position.set(0, -5, z); scene.add(foot)
  }
  const bed = new T.Mesh(keep(new T.BoxGeometry(9, 1, 24)), darkSteel); bed.position.set(0, -6, -12); scene.add(bed)
  // Guard rails along the machine, as on the works floor.
  const railMat = weathered(0xc8a23a, { metalness: .3, roughness: .55, repeat: 2, wear: 5 })
  for (const x of [-7.5, 7.5]) {
    const rail = new T.Mesh(keep(new T.CylinderGeometry(.09, .09, 26, 10)), railMat); rail.rotation.x = Math.PI / 2; rail.position.set(x, -3.2, -12); scene.add(rail)
    for (let i = 0; i < 6; i++) { const post = new T.Mesh(keep(new T.CylinderGeometry(.09, .09, 3, 10)), railMat); post.position.set(x, -4.7, -1 - i * 4.6); scene.add(post) }
  }

  // Wires from each spool to the die, rebuilt every frame as the cage turns.
  const wireGeo = keep(new T.CylinderGeometry(.034, .034, 1, 8)); wireGeo.translate(0, .5, 0); wireGeo.rotateX(Math.PI / 2)
  const wires = bobbins.map(() => { const m = new T.Mesh(wireGeo, metals.aluminium); scene.add(m); return m })
  const entry = new T.Vector3(), from = new T.Vector3()

  // The finished conductor, clipped at the die face so it only exists once it has been closed.
  renderer.localClippingEnabled = true
  const dieFace = [new T.Plane(new T.Vector3(0, 0, 1), -1.1)]
  const productMetals = conductorMaterials()
  Object.values(productMetals).forEach(m => { m.clippingPlanes = dieFace })
  const built = buildConductor('acsr', productMetals, { length: 46, wire: .2, step: 0, layers: [...constructions.acsr], segmentsPerUnit: 4 })
  const core = new T.Mesh(keep(new T.CylinderGeometry(.3, .3, 22, 24)), metals.steel); core.rotation.x = Math.PI / 2; core.position.z = -12; scene.add(core)
  scene.add(built.group)
  scene.traverse(o => { if (o instanceof T.Mesh) { o.castShadow = true; o.receiveShadow = true } })
  set.key.position.set(9, 11, 8); set.key.intensity = 2.6
  set.rim.position.set(-10, 5, -8); set.rim.intensity = 3
  // A warm work lamp over the die, as on the real line.
  const work = new T.SpotLight(0xffc890, 160, 30, .5, .6, 1.5); work.position.set(2, 8, 4); work.target.position.set(0, 0, -1); scene.add(work, work.target)

  const target = new T.Vector3(), focus = new T.Vector3()
  return {
    scene,
    frame(t, camera, look) {
      camera.fov = 34; camera.updateProjectionMatrix()
      // The cage runs up to speed as the shot opens, so the first frames read as a machine starting.
      const angle = SPIN * (t - .6 * (1 - Math.exp(-t / .6)))
      cage.rotation.z = angle
      cage.updateMatrixWorld(true)
      bobbins.forEach(({ exit }, i) => {
        exit.getWorldPosition(from)
        const a = angle + i * .35
        entry.set(Math.cos(a) * .4, Math.sin(a) * .4, -1.25)
        const w = wires[i]
        w.position.copy(from); w.lookAt(entry); w.scale.set(1, 1, from.distanceTo(entry))
      })
      built.group.position.z = 30 + t * FEED
      built.group.rotation.z = angle
      // Low along the spinning cage toward the die, then round to the conductor coming at the lens.
      const u = easeInOut(t / 4.4)
      camera.position.set(lerp(11.5, 5.2, u) + drift(t * .5, 71) * .05, lerp(-.8, 1.4, u) + drift(t * .45, 72) * .04, lerp(-17, 8.5, ease(t / 4.3)))
      target.set(lerp(-1.5, -1.8, u), lerp(.4, 0, u), lerp(-13, 2.5, u))
      camera.up.set(drift(t * .3, 73) * .01, 1, 0).normalize()
      camera.lookAt(target)
      focus.set(0, 0, lerp(-12, 1.8, u))
      look.setDepthOfField(camera.position.distanceTo(focus), .0013, .012)
      look.setAo(.8, .7)
      look.setBloom(.4, 1.3, .6)
      look.setFlare(.5, .5, 0)
    },
    dispose() {
      geos.forEach(g => g.dispose()); built.dispose()
      ;[paint, paint2, steel, darkSteel, wound, railMat, ...Object.values(metals), ...Object.values(productMetals)].forEach(m => m.dispose())
      set.dispose()
    },
  }
}
