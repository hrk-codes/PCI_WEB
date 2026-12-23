import * as T from 'three'
import { createLook, drift, ease, easeInOut, lerp } from '@/lib/hero-film/look'
import { buildCountryside } from '@/lib/hero-film/countryside'
import { createMist } from '@/lib/hero-film/mist'
import { addPulse } from '@/lib/hero-film/pulse'
import type { Shot } from '@/lib/hero-film/studio-set'
import { createEarthShot, loadEarthAssets, type EarthAssets } from './earth'
import { createShowroomShot } from './showroom'
import { createDrumHallShot } from './drumhall'
import { createClientSet } from './clients'

/**
 * PCI Cables exhibition film "From Dankuni to the Grid": 125 s, 80 bpm (1 beat = 0.75 s), built on the site's own
 * film look (lib/hero-film/look.ts) and 3D models. Deterministic: every frame depends only on setTime(t).
 * The making chapter is all real machine footage (drawn by film.js over the `footage` slot, where nothing 3-D
 * renders), after a 3-D drum hall; the Earth, the range, the proof and the reach are 3-D. The shot plan is docs/shotlist.md (v8).
 * (The 3-D making shots in making.ts, stranding.ts, testing.ts and hall.ts are no longer in the cut.)
 */
export const FILM_SECONDS = 125
/** The client chapter (b100-148): the 3-D cable studio from src/clients.ts under film.js's logo cards. */
export const CLIENTS_AT = 75, CLIENTS_END = 111
/** v8 has no breaking-load test shot: film.js's readout never shows. */
export const TEST_START = Infinity
export { loadEarthAssets }
export { loadAt, BREAK_AT, PEAK_KN } from './testing'

type Run = (t: number) => void
type Entry = { start: number, end: number, run: Run, warmth: number, dip?: boolean, footage?: boolean, own?: boolean }
const BLUE_HOUR = { top: 0x0a1830, mid: 0x1f3a66, band: 0xc0714a, ground: 0x0b111a }

export function createExhibitionFilm(canvas: HTMLCanvasElement, width: number, height: number, earthAssets: EarthAssets, logo?: CanvasImageSource) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1)
  renderer.setSize(width, height, false)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(38, width / height, .1, 25000)
  const look = createLook(renderer, scene, camera, width, height)
  // The works and product shots run with far less glow than the shots were tuned for: highlights bleed only a
  // little and the anamorphic streak is a hint, so metal reads as metal, not light. `glow` is 1 for the Earth.
  let glow = 1
  const setBloom = look.setBloom.bind(look), setFlare = look.setFlare.bind(look)
  look.setBloom = (strength, threshold = 1.15, radius = .6) => setBloom(strength * glow, threshold * (glow < 1 ? 1.35 : 1), radius * (glow < 1 ? .8 : 1))
  look.setFlare = (x, y, strength) => setFlare(x, y, strength * glow * glow)

  // The grid: the site's countryside and transmission line at blue hour, with a warm current pulse.
  const land = buildCountryside(scene)
  const mist = createMist(scene)
  const linePulse = addPulse(land.conductorMaterial, { axis: new T.Vector3(0, 0, -1), speed: 150, spacing: 330, width: 8, phase: new T.Vector3(0, 330 / 3 / 6.5, 0) })
  let gridReady = false

  const earth = createEarthShot(renderer, earthAssets)
  const showroom = createShowroomShot(renderer, width, height)
  const drumHall = createDrumHallShot(renderer, logo)
  // the client chapter's set: its own camera and finish; screens change on b104, 116, 124, 132 and the wall on b140
  const clientSet = createClientSet(renderer, width, height, { duration: CLIENTS_END - CLIENTS_AT, screens: [104, 116, 124, 132, 140].map(b => (b - 100) * .75) })

  /**
   * The natural look for the 3-D works and product shots, applied once per scene: satin, not lacquer (little
   * clearcoat, rougher paint and plastic, metal a little less polished); paint colours and lights pulled toward
   * neutral, so the machines read as real enamel under daylight and lamps rather than blue neon.
   */
  const naturalised = new WeakSet<T.Scene>()
  function naturalise(s: T.Scene) {
    if (naturalised.has(s)) return
    naturalised.add(s)
    const hsl = { h: 0, s: 0, l: 0 }
    const desaturate = (c: T.Color, k: number) => { c.getHSL(hsl); c.setHSL(hsl.h, hsl.s * k, hsl.l) }
    // the haze and the backdrop lose most of their navy: a working hall's air is grey, not blue
    if (s.fog) desaturate(s.fog.color, .45)
    if (s.background instanceof T.Color) desaturate(s.background, .45)
    const seen = new Set<T.Material>()
    s.traverse(o => {
      if (o instanceof T.Light) {
        desaturate(o.color, .35)
        if (o instanceof T.HemisphereLight) desaturate(o.groundColor, .35)
      }
      const mats = (o as T.Mesh).material
      if (!mats) return
      for (const m of Array.isArray(mats) ? mats : [mats]) {
        if (seen.has(m) || !(m instanceof T.MeshStandardMaterial)) continue
        seen.add(m)
        if (m instanceof T.MeshPhysicalMaterial) {
          m.clearcoat *= .2; m.clearcoatRoughness = Math.max(m.clearcoatRoughness, .55); m.sheen *= .5; m.specularIntensity *= .75
        }
        // metal reads by what it reflects: it keeps its reflections and only loses a little polish
        if (m.metalness > .5) m.roughness = Math.min(1, m.roughness * 1.05 + .05)
        else { m.roughness = Math.min(1, m.roughness * 1.15 + .18); desaturate(m.color, .62); m.envMapIntensity *= .85 }
        m.needsUpdate = true
      }
    })
  }

  function inScene(s: T.Scene, toneMapping: T.ToneMapping, exposure: number) {
    look.useScene(s)
    renderer.toneMapping = toneMapping
    renderer.toneMappingExposure = exposure
  }
  const closeUp = (shot: Shot, near: number, far: number, exposure: number, pace = 1): Run => t => {
    inScene(shot.scene, T.NeutralToneMapping, exposure)
    naturalise(shot.scene); glow = .4
    camera.near = near; camera.far = far
    shot.frame(t * pace, camera, look)
  }
  /** Real footage fills this slot (film.js); the 3-D renders nothing underneath it. */
  const FOOTAGE = (start: number, end: number): Entry => ({ start, end, run: () => {}, warmth: .5, footage: true })
  const from = (run: Run, offset: number): Run => t => run(t + offset)
  const earthRun = (fn: 'descent' | 'reach' | 'finale', exposure: number, dur?: number): Run => t => {
    inScene(earth.scene, T.ACESFilmicToneMapping, exposure)
    glow = 1
    if (fn === 'reach') earth.reach(t, camera, look, dur)
    else earth[fn](t, camera, look)
  }
  /** The proof chapter's backdrop: the empty gallery, products away, a slow glide over the mirror floor. */
  const gallery: Run = t => {
    inScene(showroom.scene, T.NeutralToneMapping, .8)
    naturalise(showroom.scene); glow = .4
    camera.near = .1; camera.far = 900
    showroom.frame(-Math.max(t, 1e-4), camera, look)
  }
  const target = new T.Vector3(), focus = new T.Vector3()
  /** 63–69 s: blue hour, a slow crane up beside a tower as the current runs the line, pitching up to the sky. */
  const grid: Run = t => {
    look.useScene(scene)
    glow = .75
    renderer.toneMapping = T.ACESFilmicToneMapping
    camera.near = .5; camera.far = 25000
    if (!gridReady) {
      gridReady = true
      land.setNight(true)
      look.setTwilightColours(BLUE_HOUR); look.setTwilight(true, 1.05)
      look.hemisphere.color.set(0x7f97cc)
      scene.fog = new T.FogExp2(0x2c3a58, .00055)
    }
    renderer.toneMappingExposure = 1.05
    look.hemisphere.intensity = .8
    mist.visible = true
    mist.uniforms.opacity.value = .2
    camera.fov = 38
    const u = t / 6
    const b = new T.Vector3(0, land.heightAt(0, -330) + .2, -330)
    camera.position.set(b.x + lerp(-30, -22, easeInOut(u)) + drift(t * .3, 11) * .3, b.y + lerp(14, 52, easeInOut(u)), b.z + lerp(70, 30, u))
    const pitch = easeInOut((t - 3.6) / 2.4)
    target.set(lerp(6, 0, u), b.y + lerp(34, 46, u) + pitch * 160, b.z - lerp(260, 420, u))
    camera.up.set(drift(t * .2, 12) * .01, 1, 0).normalize()
    camera.lookAt(target)
    focus.set(0, 30, b.z)
    look.aimShadows(focus, 220)
    look.setDepthOfField(260, .000002, .001)
    look.setAo(2.5, .5)
    look.setBloom(.8, .9, .7)
    look.setFlare(.5, .5, 0)
    linePulse.time.value = t
    linePulse.strength.value = 4 * ease(t / .6)
    land.update(t + 21.5)
    mist.update(t + 21.5)
  }

  const shots: Entry[] = [
    { start: 0, end: 7.5, run: earthRun('descent', 1), warmth: .55 },                         // 01 arrival: orbit to Dankuni
    { start: 7.5, end: 9.75, run: closeUp(drumHall, .1, 300, .92), warmth: .5 },               //   into the works: the drum hall, 3-D
    FOOTAGE(9.75, 42),                                                                        // 02 the making, all real
    { start: 42, end: 63, run: closeUp(showroom, .1, 900, .9), warmth: .45, dip: true },      // 03 the range
    { start: 63, end: 69, run: grid, warmth: .3, dip: true },                                 // 04 proof: 800 kV
    { start: 69, end: 75, run: gallery, warmth: .4, dip: true },                              //   PCI in numbers
    { start: CLIENTS_AT, end: CLIENTS_END, run: t => clientSet.setTime(t), warmth: .4, dip: true, own: true }, // 05 trusted by
    { start: 111, end: 118.5, run: earthRun('reach', 1.1, 7.5), warmth: .4, dip: true },      // 06 reach
    { start: 118.5, end: 125, run: earthRun('finale', 1), warmth: .55 },                      // the mark, end card
  ]

  function resize(w: number, h: number) {
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    look.resize(w, h)
    clientSet.resize(w, h)
  }
  resize(width, height)

  function setTime(seconds: number) {
    const t = Math.min(Math.max(seconds, 0), FILM_SECONDS - 1e-6)
    const shot = shots.find(s => t >= s.start && t < s.end) ?? shots[0]
    if (shot.footage) return false
    // the client set renders through its own finish; film.js draws its dips
    if (shot.own) { shot.run(t - shot.start); return true }
    shot.run(t - shot.start)
    camera.updateProjectionMatrix()
    // Act changes marked `dip` ease briefly through the navy; every other cut is a straight cut on the beat.
    let fade = 0
    for (const s of shots) if (s.dip) fade = Math.max(fade, 1 - ease(Math.abs(t - s.start) / .3))
    look.setGrade({ time: t, fade: fade * .85, warmth: shot.warmth, flash: 0 })
    look.render()
    return true
  }
  const isFootage = (t: number) => !!shots.find(s => t >= s.start && t < s.end)?.footage
  return { setTime, resize, isFootage, duration: FILM_SECONDS }
}
