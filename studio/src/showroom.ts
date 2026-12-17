import * as T from 'three'
import { productModel } from '@/lib/product-viewer'
import { createStudioSet, type Shot } from '@/lib/hero-film/studio-set'
import type { Look } from '@/lib/hero-film/look'
import { drift, ease, easeInOut, easeOut, lerp, span } from './util'

/**
 * The range (30–45 s): a dark showroom, one plinth, a warm key and haze. Each product glides in, turns and opens its
 * layers with the site's own separation (lib/product-viewer.ts productModel), closes and hands over; then the whole
 * family stands together. Local time 0–15 s.
 */
type Model = ReturnType<typeof productModel>
const SOLO: { slug: string, start: number, end: number }[] = [
  { slug: 'control-cable', start: 0, end: 3 },
  { slug: 'aerial-bunched-cable', start: 3, end: 6 },
  { slug: 'acsr', start: 6, end: 9 },
  { slug: 'gi-earth-wire', start: 9, end: 12 },
]
const FAMILY = ['lt-xlpe-cable', 'control-cable', 'aerial-bunched-cable', 'covered-conductor', 'acsr', 'aaac', 'gi-earth-wire']
export const FAMILY_AT = 12

export function createShowroomShot(renderer: T.WebGLRenderer): Shot {
  const set = createStudioSet(renderer, { glow: 0xff9a52, glowAt: new T.Vector3(0, .25, -1), envIntensity: .6, glowStrength: .18, size: 400 })
  const { scene } = set
  // Plinth: a dark lacquered disc with a thin warm edge light.
  const plinthMat = new T.MeshPhysicalMaterial({ color: 0x0a1420, roughness: .22, metalness: .3, clearcoat: .6, clearcoatRoughness: .4 })
  const plinth = new T.Mesh(new T.CylinderGeometry(9, 9.2, .5, 128), plinthMat); plinth.position.y = -2.4; scene.add(plinth)
  const edge = new T.Mesh(new T.TorusGeometry(9.05, .025, 8, 256).rotateX(Math.PI / 2), new T.MeshBasicMaterial({ color: 0xffa25a, toneMapped: false })); edge.position.y = -2.14; scene.add(edge)
  const spot = new T.SpotLight(0xffe0c0, 120, 40, .5, .7, 1.4); spot.position.set(2, 14, 6); spot.target.position.set(0, -1, 0); spot.castShadow = true; scene.add(spot, spot.target)

  const solos = SOLO.map(s => { const m = productModel(s.slug); scene.add(m.group); return { ...s, m } })
  const family = FAMILY.map(slug => { const m = productModel(slug); scene.add(m.group); return m })
  scene.traverse(o => { if (o instanceof T.Mesh) { o.castShadow = true; o.receiveShadow = true } })
  // Mirror-bright strands bloom into each other under the spot; give the bare metal a satin finish.
  ;[...family, ...solos.map(s => s.m)].forEach(m => m.group.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    for (const mat of [o.material].flat()) if (mat instanceof T.MeshStandardMaterial && mat.metalness > .85) { mat.roughness = Math.max(mat.roughness, .34); mat.envMapIntensity = .7 }
  }))
  set.key.position.set(-6, 8, 8); set.key.intensity = 2.1
  set.rim.position.set(8, 4, -8); set.rim.intensity = 2
  const target = new T.Vector3()

  function place(m: Model, x: number, y: number, z: number, yaw: number, s = 1) {
    m.group.position.set(x, y, z); m.group.rotation.set(0, yaw, 0); m.group.scale.multiplyScalar(s)
  }
  return {
    scene,
    frame(t, camera, look) {
      camera.fov = 32; camera.updateProjectionMatrix()
      const famOn = t >= FAMILY_AT - .6
      solos.forEach(({ m, start, end }) => {
        const local = t - start
        const visible = t > start - .7 && t < end + .7 && t < FAMILY_AT
        m.group.visible = visible
        if (!visible) return
        // Opens 0.5–1.8 s, holds, closes 2.1–2.8 s. separate() refits the model, so set it before placing.
        const open = ease(span(local, .5, 1.8)) * (1 - ease(span(local, 2.15, 2.85)))
        // productModel's fit() centres in world space, so a leftover position from the previous frame would be
        // subtracted into the model: reset it first, or a sequential render differs from a single still.
        m.group.position.set(0, 0, 0)
        m.separate(open * .85)
        // Glides in from the right, out to the left (both shots on screen during the hand-over).
        const enter = 1 - easeOut(span(local, -.7, .35))
        const exit = easeInOut(span(local, 2.75, 3.7))
        const x = enter * 16 - exit * 16
        place(m, x + 2.3, .3, 0, lerp(-.75, -.35, ease(span(local, 0, 3))) + drift(t * .3, 7) * .02)
      })
      family.forEach((m, i) => {
        m.group.visible = famOn
        if (!famOn) return
        m.group.position.set(0, 0, 0)
        m.separate(0)
        // Fan of products across the plinth, each turned a little, arriving one after another.
        const k = easeOut(span(t, FAMILY_AT - .6 + i * .09, FAMILY_AT + .5 + i * .09))
        const col = i - (FAMILY.length - 1) / 2
        place(m, col * 1.9 + .25, -1.05 + (1 - k) * 4, Math.abs(col) * -.5, -.62 + col * .05, .7)
      })
      // Camera: a slow orbit per product; for the family, a slow wide pull back.
      if (!famOn) {
        const a = lerp(.32, .08, easeInOut((t % 3) / 3)) + drift(t * .25, 9) * .01
        camera.position.set(Math.sin(a) * 9.5, 2.1, Math.cos(a) * 9.5)
        target.set(0, -.2, 0)
      } else {
        const u = easeInOut(span(t, FAMILY_AT - .6, 15))
        camera.position.set(lerp(.8, 0, u), lerp(1.6, 3.2, u), lerp(9.5, 14.5, u))
        target.set(0, -1.1, -.8)
      }
      camera.up.set(0, 1, 0); camera.lookAt(target)
      look.setDepthOfField(camera.position.distanceTo(target), famOn ? .0004 : .0012, .008)
      look.setAo(.8, .6)
      look.setBloom(.18, 1.6, .5)
      look.setFlare(.5, .5, 0)
    },
    dispose() { solos.forEach(s => s.m.dispose()); family.forEach(m => m.dispose()); set.dispose() },
  }
}
