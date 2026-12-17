import * as T from 'three'
import { createLook, drift, ease, easeInOut, lerp } from '@/lib/hero-film/look'
import { buildCountryside } from '@/lib/hero-film/countryside'
import { createMist } from '@/lib/hero-film/mist'
import { addPulse } from '@/lib/hero-film/pulse'
import type { Shot } from '@/lib/hero-film/studio-set'
import { createEarthShot, loadEarthAssets, type EarthAssets } from './earth'
import { createAssemblyShot, createDrawingShot, createInsulationShot } from './making'
import { BREAK_AT, createDispatchShot, createTestingShot } from './testing'
import { createHeavyStrandingShot } from './stranding'
import { createShowroomShot } from './showroom'

/**
 * PCI Cables exhibition film "From Dankuni to the Grid": 95 s, 80 bpm (1 beat = 0.75 s), built on the site's own
 * film look (lib/hero-film/look.ts) and 3D models. Deterministic: every frame depends only on setTime(t).
 * The shot plan is docs/shotlist.md (v6).
 */
export const FILM_SECONDS = 95
export { loadEarthAssets }
export { loadAt, BREAK_AT, PEAK_KN } from './testing'

type Run = (t: number) => void
type Entry = { start: number, end: number, run: Run, warmth: number, dip?: boolean }
const BLUE_HOUR = { top: 0x0a1830, mid: 0x1f3a66, band: 0xc0714a, ground: 0x0b111a }

export function createExhibitionFilm(canvas: HTMLCanvasElement, width: number, height: number, earthAssets: EarthAssets) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true, powerPreference: 'high-performance' })
  renderer.setPixelRatio(1)
  renderer.setSize(width, height, false)
  const scene = new T.Scene()
  const camera = new T.PerspectiveCamera(38, width / height, .1, 25000)
  const look = createLook(renderer, scene, camera, width, height)

  // The grid: the site's countryside and transmission line at blue hour, with a warm current pulse.
  const land = buildCountryside(scene)
  const mist = createMist(scene)
  const linePulse = addPulse(land.conductorMaterial, { axis: new T.Vector3(0, 0, -1), speed: 150, spacing: 330, width: 8, phase: new T.Vector3(0, 330 / 3 / 6.5, 0) })
  let gridReady = false

  const earth = createEarthShot(renderer, earthAssets)
  const stranding = createHeavyStrandingShot(renderer)
  const assembly = createAssemblyShot(renderer)
  const showroom = createShowroomShot(renderer, width, height)
  const drawing = createDrawingShot(renderer)
  const insulation = createInsulationShot(renderer)
  const testing = createTestingShot(renderer)
  const dispatch = createDispatchShot(renderer)

  function inScene(s: T.Scene, toneMapping: T.ToneMapping, exposure: number) {
    look.useScene(s)
    renderer.toneMapping = toneMapping
    renderer.toneMappingExposure = exposure
  }
  const closeUp = (shot: Shot, near: number, far: number, exposure: number, pace = 1): Run => t => {
    inScene(shot.scene, T.NeutralToneMapping, exposure)
    camera.near = near; camera.far = far
    shot.frame(t * pace, camera, look)
  }
  const earthRun = (fn: 'descent' | 'reach' | 'finale', exposure: number, dur?: number): Run => t => {
    inScene(earth.scene, T.ACESFilmicToneMapping, exposure)
    if (fn === 'reach') earth.reach(t, camera, look, dur)
    else earth[fn](t, camera, look)
  }
  /** The proof chapter's backdrop: the empty gallery, products away, a slow glide over the mirror floor. */
  const gallery: Run = t => {
    inScene(showroom.scene, T.NeutralToneMapping, .8)
    camera.near = .1; camera.far = 900
    showroom.frame(-Math.max(t, 1e-4), camera, look)
  }
  const target = new T.Vector3(), focus = new T.Vector3()
  /** 63–69 s: blue hour, a slow crane up beside a tower as the current runs the line, pitching up to the sky. */
  const grid: Run = t => {
    look.useScene(scene)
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
    { start: 0, end: 12, run: earthRun('descent', 1), warmth: .55 },                          // 01 arrival
    { start: 12, end: 16.5, run: closeUp(drawing, .1, 900, .95), warmth: .6 },                // 02 making: wire drawing
    { start: 16.5, end: 22.5, run: closeUp(stranding, .1, 900, .95, .75), warmth: .55 },      //   stranding
    { start: 22.5, end: 27, run: closeUp(insulation, .1, 900, .95), warmth: .5 },             //   insulation
    { start: 27, end: 33, run: closeUp(assembly, .05, 900, .95, .75), warmth: .55 },          //   armour & sheath
    { start: 33, end: 39, run: closeUp(testing, .05, 900, .95), warmth: .5 },                 //   tested to breaking
    { start: 39, end: 42, run: closeUp(dispatch, .1, 900, .95), warmth: .6 },                 //   ready to ship
    { start: 42, end: 63, run: closeUp(showroom, .1, 900, .9), warmth: .45, dip: true },      // 03 the range
    { start: 63, end: 69, run: grid, warmth: .3, dip: true },                                 // 04 proof: 800 kV
    { start: 69, end: 81, run: gallery, warmth: .4, dip: true },                              //   numbers, trusted by
    { start: 81, end: 88.5, run: earthRun('reach', 1.1, 7.5), warmth: .4, dip: true },        // 05 reach
    { start: 88.5, end: 95, run: earthRun('finale', 1), warmth: .55 },                        // the mark, end card
  ]

  function resize(w: number, h: number) {
    renderer.setSize(w, h, false)
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    look.resize(w, h)
  }
  resize(width, height)

  function setTime(seconds: number) {
    const t = Math.min(Math.max(seconds, 0), FILM_SECONDS - 1e-6)
    const shot = shots.find(s => t >= s.start && t < s.end) ?? shots[0]
    shot.run(t - shot.start)
    camera.updateProjectionMatrix()
    // Act changes marked `dip` ease briefly through the navy; every other cut is a straight cut on the beat.
    let fade = 0
    for (const s of shots) if (s.dip) fade = Math.max(fade, 1 - ease(Math.abs(t - s.start) / .3))
    // A short warm flash on the cut into the making, and a hard white one as the test sample parts.
    const flash = Math.max(...[12].map(c => t >= c ? Math.pow(Math.max(0, 1 - (t - c) / .2), 2) * .4 : 0),
      t >= 33 + BREAK_AT ? Math.pow(Math.max(0, 1 - (t - 33 - BREAK_AT) / .2), 2) * .35 : 0)
    look.setGrade({ time: t, fade: fade * .85, warmth: shot.warmth, flash })
    look.render()
    return true
  }
  return { setTime, resize, duration: FILM_SECONDS }
}
