import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import catalogue from '@/content/catalogue.json'
import { productModel } from '@/lib/product-viewer'
import { createStudioEnvironment } from '@/lib/studio'
import type { Shot } from '@/lib/hero-film/studio-set'
import { drift, ease, easeInOut, easeOut, lerp, span } from './util'

/**
 * The range (30–45 s) in a dark gallery: charcoal backdrop with soft light panels, a polished black floor that
 * reflects the products, cool overhead light and copper accents.
 * 0–9 s: four hero products, one at a time, each gliding in, turning and opening its layers (the site's own
 *   separation, lib/product-viewer.ts productModel), then handing over. 2.25 s (3 beats) each.
 * 9–15 s: the full range, all 21 catalogue products on a two-tier display grouped by family (13 conductors on the
 *   back tier; 6 cables and 2 earth wires in front), each with its name; a wave of layers opens along the rows as the
 *   camera travels from the conductors' cut ends out to the whole display.
 */
type Model = ReturnType<typeof productModel>
const HERO = 3
const Q = HERO / 2.25                  // the hand-over choreography was timed for 2.25 s heroes
const SOLO: { slug: string, start: number }[] = [
  { slug: 'control-cable', start: 0 },
  { slug: 'aerial-bunched-cable', start: HERO },
  { slug: 'acsr', start: HERO * 2 },
  { slug: 'gi-earth-wire', start: HERO * 3 },
]
export const RANGE_AT = HERO * 4
const name = (slug: string) => catalogue.find(p => p.slug === slug)!.short.toUpperCase()
const byFamily = (f: string) => catalogue.filter(p => p.family === f).map(p => p.slug)

/** A text label as a plane: canvas type in the film's faces, lit like print on the display. */
function label(text: string, { size = 64, weight = 600, face = 'UI', colour = '#e8eef4', track = .12, height = .22 } = {}) {
  const c = document.createElement('canvas'), ctx = c.getContext('2d')!
  const font = `${weight} ${size}px ${face}`
  ctx.font = font
  const spaced = text.split('').join(String.fromCharCode(8202).repeat(Math.round(track * 4)))
  const w = Math.ceil(ctx.measureText(spaced).width) + size
  c.width = w; c.height = Math.ceil(size * 1.5)
  ctx.font = font; ctx.fillStyle = colour; ctx.textBaseline = 'middle'
  ctx.fillText(spaced, size / 2, c.height / 2)
  const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8
  const mat = new T.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, toneMapped: false })
  const mesh = new T.Mesh(new T.PlaneGeometry(height * w / c.height, height), mat)
  return { mesh, dispose() { tex.dispose(); mat.dispose(); mesh.geometry.dispose() } }
}

export function createShowroomShot(renderer: T.WebGLRenderer, width: number, height: number): Shot {
  const scene = new T.Scene()
  const env = createStudioEnvironment(renderer)
  scene.environment = env.texture
  scene.environmentIntensity = .55
  const disposers: (() => void)[] = [() => env.dispose()]

  // Backdrop: charcoal seamless, a soft overhead softbox, and a row of tall light panels far behind that the depth of
  // field melts into soft pillars; a faint copper line at the horizon.
  const backdropMat = new T.ShaderMaterial({
    side: T.BackSide, depthWrite: false,
    vertexShader: 'varying vec3 vDir;void main(){vDir=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader: `varying vec3 vDir;
      void main(){vec3 d=normalize(vDir);
        vec3 c=mix(vec3(.018,.022,.028),vec3(.055,.064,.076),smoothstep(-.25,.02,d.y));
        c=mix(c,vec3(.03,.035,.043),smoothstep(.05,.7,d.y));
        float az=atan(d.x,-d.z);
        float panel=smoothstep(.035,.0,abs(fract(az*2.6+.5)-.5)-.03)*smoothstep(-.06,.02,d.y)*smoothstep(.42,.2,d.y);
        c+=vec3(.55,.62,.7)*panel*.22*smoothstep(1.4,.2,abs(az));
        c+=vec3(.75,.42,.2)*exp(-pow((d.y+.005)/.006,2.))*.18*smoothstep(1.6,.3,abs(az));
        c+=vec3(.5,.56,.62)*pow(max(d.y,0.),6.)*.12;
        gl_FragColor=vec4(c,1.);}`,
  })
  const backdrop = new T.Mesh(new T.SphereGeometry(400, 64, 32), backdropMat); scene.add(backdrop)
  disposers.push(() => { backdrop.geometry.dispose(); backdropMat.dispose() })

  // Floor: a mirror under a tinted, slightly hazy lacquer, so the products sit on polished black stone.
  const floorY = -2.2
  const mirror = new Reflector(new T.PlaneGeometry(200, 200), { textureWidth: width / 2, textureHeight: height / 2, color: 0x6b737c, clipBias: .003 })
  mirror.rotation.x = -Math.PI / 2; mirror.position.y = floorY; scene.add(mirror)
  const lacquer = new T.Mesh(new T.PlaneGeometry(200, 200).rotateX(-Math.PI / 2), new T.MeshPhysicalMaterial({ color: 0x07090c, roughness: .42, metalness: .1, transparent: true, opacity: .72, clearcoat: .8, clearcoatRoughness: .3 }))
  lacquer.position.y = floorY + .004; lacquer.receiveShadow = true; scene.add(lacquer)
  disposers.push(() => { mirror.dispose(); lacquer.geometry.dispose(); (lacquer.material as T.Material).dispose() })

  // Plinth for the heroes: black satin stone with a fine copper edge.
  const stone = new T.MeshPhysicalMaterial({ color: 0x0b0e12, roughness: .3, metalness: .2, clearcoat: .7, clearcoatRoughness: .35 })
  const riser = new T.MeshPhysicalMaterial({ color: 0x0b0e12, roughness: .5, metalness: .15, clearcoat: .25, clearcoatRoughness: .6 })
  const copperLine = new T.MeshBasicMaterial({ color: 0xd98a4e, toneMapped: false })
  const plinth = new T.Group()
  const disc = new T.Mesh(new T.CylinderGeometry(8, 8.1, .5, 128), stone); disc.position.y = floorY + .25; plinth.add(disc)
  const edge = new T.Mesh(new T.TorusGeometry(8.04, .02, 8, 256).rotateX(Math.PI / 2), copperLine); edge.position.y = floorY + .5; plinth.add(edge)
  scene.add(plinth)

  // The display for the full range: two risers, a copper line along each front edge, family titles and names.
  const display = new T.Group(); scene.add(display)
  const S = .36 // product scale on the display
  const conductors = byFamily('conductors'), cables = byFamily('cables'), earth = byFamily('earth-wire')
  const back = { top: floorY + 2.4, z: -3.4, depth: 2.6 }, front = { top: floorY + 1.0, z: -.4, depth: 2.6 }
  for (const r of [back, front]) {
    const h = r.top - floorY
    const box = new T.Mesh(new T.BoxGeometry(14.6, h, r.depth), riser); box.position.set(0, floorY + h / 2, r.z); display.add(box)
    const line = new T.Mesh(new T.BoxGeometry(14.6, .02, .02), copperLine); line.position.set(0, r.top - .01, r.z + r.depth / 2 + .01); display.add(line)
  }
  const slots: { slug: string, x: number, y: number, z: number, yaw: number, m?: Model }[] = []
  conductors.forEach((slug, i) => slots.push({ slug, x: (i - 6) * 1.0, y: back.top + .3, z: back.z + .1, yaw: -.42 }))
  cables.forEach((slug, i) => slots.push({ slug, x: -6.1 + i * 1.6, y: front.top + .34, z: front.z + .1, yaw: -.42 }))
  earth.forEach((slug, i) => slots.push({ slug, x: 4.1 + i * 1.6, y: front.top + .3, z: front.z + .1, yaw: -.42 }))
  slots.forEach(s => { s.m = productModel(s.slug); display.add(s.m.group); disposers.push(() => s.m!.dispose()) })
  const tag = (text: string, x: number, y: number, z: number, opts = {}) => {
    const l = label(text, opts); l.mesh.position.set(x, y, z); display.add(l.mesh); disposers.push(l.dispose)
  }
  slots.forEach(s => tag(name(s.slug), s.x, s.y - (s.z === back.z + .1 ? .62 : .66), s.z + 1.31, { size: 64, weight: 600, colour: '#d5dde4', height: .19, track: .1 }))
  tag(`CONDUCTORS  ·  ${conductors.length}`, 0, back.top - .66, back.z + 1.31, { size: 80, weight: 700, colour: '#ffa94a', height: .3 })
  tag(`CABLES  ·  ${cables.length}`, -2.1, front.top - .72, front.z + 1.31, { size: 80, weight: 700, colour: '#ffa94a', height: .3 })
  tag(`EARTH WIRE  ·  ${earth.length}`, 4.9, front.top - .72, front.z + 1.31, { size: 80, weight: 700, colour: '#ffa94a', height: .3 })

  const solos = SOLO.map(s => { const m = productModel(s.slug); scene.add(m.group); disposers.push(() => m.dispose()); return { ...s, m } })
  scene.traverse(o => { if (o instanceof T.Mesh && o !== mirror) { o.castShadow = true; o.receiveShadow = true } })
  // Mirror-bright strands bloom into each other under the light; give bare metal a satin finish.
  ;[...slots.map(s => s.m!), ...solos.map(s => s.m)].forEach(m => m.group.traverse(o => {
    if (!(o instanceof T.Mesh)) return
    for (const mat of [o.material].flat()) if (mat instanceof T.MeshStandardMaterial && mat.metalness > .85) { mat.roughness = Math.max(mat.roughness, .34); mat.envMapIntensity = .75 }
  }))

  // Light: a cool-neutral overhead spot, a soft key, a cool rim. Copper comes only from the edge lines.
  const spot = new T.SpotLight(0xfff3e6, 115, 45, .55, .75, 1.4); spot.position.set(1, 15, 5); spot.target.position.set(0, -1, -1); spot.castShadow = true
  spot.shadow.mapSize.set(2048, 2048)
  const key = new T.DirectionalLight(0xf2f5ff, 1.6); key.position.set(-7, 8, 8)
  const rim = new T.DirectionalLight(0xa9cbff, 2.2); rim.position.set(9, 5, -9)
  const fill = new T.HemisphereLight(0xa8bccf, 0x0a0c10, .3)
  scene.add(spot, spot.target, key, rim, fill)
  disposers.push(() => { stone.dispose(); riser.dispose(); copperLine.dispose() })

  const target = new T.Vector3(), focus = new T.Vector3()
  function place(m: Model, x: number, y: number, z: number, yaw: number, s = 1) {
    m.group.position.set(x, y, z); m.group.rotation.set(0, yaw, 0); m.group.scale.multiplyScalar(s)
  }
  return {
    scene,
    frame(t, camera, look) {
      camera.fov = 32
      // t < 0 is the empty gallery (proof chapter): no products, a slow low glide over the mirror floor, local time -t.
      const ambient = t < 0
      const range = !ambient && t >= RANGE_AT
      plinth.visible = !range
      display.visible = range
      spot.intensity = range ? 55 : 115
      solos.forEach(({ m, start }) => {
        const local = t - start
        const visible = !ambient && !range && local > -.55 && local < HERO + .55 * Q
        m.group.visible = visible
        if (!visible) return
        const open = ease(span(local, .3 * Q, 1.25 * Q)) * (1 - ease(span(local, 1.5 * Q, 2.05 * Q)))
        // productModel's fit() centres in world space, so a leftover position from the previous frame would be
        // subtracted into the model: reset it first, or a sequential render differs from a single still.
        m.group.position.set(0, 0, 0)
        m.separate(open * .85)
        const enter = 1 - easeOut(span(local, -.55, .3))
        const exit = easeInOut(span(local, 1.95 * Q, 2.8 * Q))
        place(m, enter * 16 - exit * 16 + 2.3, .3, 0, lerp(-.75, -.4, ease(span(local, 0, HERO))) + drift(t * .3, 7) * .02)
      })
      if (ambient) {
        const a = -t, u = easeInOut(span(a, 0, 12))
        camera.fov = 36
        camera.position.set(lerp(-4.5, 4.5, u), lerp(.5, 1.1, u), lerp(8.5, 7.2, u))
        target.set(lerp(-1.5, 1.5, u), lerp(1.6, 1.3, u), -6)
        look.setDepthOfField(camera.position.distanceTo(target), .0006, .006)
      } else if (range) {
        const r = t - RANGE_AT
        slots.forEach((s, i) => {
          // A wave of layers opening along the rows, back tier first, closed again before the wide hold.
          const at = (.45 + (i < 13 ? i * .17 : 1.1 + (i - 13) * .22)) * 1.35
          const open = ease(span(r, at, at + .55)) * (1 - ease(span(r, at + 1.1, at + 1.65)))
          s.m!.group.position.set(0, 0, 0)
          s.m!.separate(open * .7)
          place(s.m!, s.x, s.y, s.z, s.yaw, S)
        })
        // From low along the conductors' cut ends, travelling right and pulling up and back to the whole display.
        const u = easeInOut(span(r, 0, 6.4))
        camera.fov = lerp(32, 36, u)
        camera.position.set(lerp(-7.6, .3, u) + drift(r * .3, 21) * .04, lerp(1.2, 3.0, u), lerp(1.4, 14.6, easeInOut(span(r, .3, 6.6))))
        target.set(lerp(-3.8, .1, u), lerp(.55, -1.45, u), lerp(-3.2, -1.6, u))
        focus.copy(target)
        look.setDepthOfField(camera.position.distanceTo(focus), lerp(.0012, .0004, u), .008)
      } else {
        const a = lerp(.32, .1, easeInOut((t % HERO) / HERO)) + drift(t * .25, 9) * .01
        camera.position.set(Math.sin(a) * 9.5, 2.1, Math.cos(a) * 9.5)
        target.set(0, -.2, 0)
        look.setDepthOfField(camera.position.distanceTo(target), .0012, .008)
      }
      camera.updateProjectionMatrix()
      camera.up.set(0, 1, 0); camera.lookAt(target)
      look.setAo(.8, .6)
      look.setBloom(.2, 1.5, .5)
      look.setFlare(.5, .5, 0)
    },
    dispose() { disposers.forEach(d => d()) },
  }
}
