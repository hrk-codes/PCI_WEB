import * as T from 'three'
import { createLook, drift, ease, easeInOut, lerp } from '@/lib/hero-film/look'
import { buildCountryside } from '@/lib/hero-film/countryside'
import { createMist } from '@/lib/hero-film/mist'
import { addPulse } from '@/lib/hero-film/pulse'
import type { Shot } from '@/lib/hero-film/studio-set'
import { createEarthShot, loadEarthAssets, type EarthAssets } from './earth'
import { createAssemblyShot } from './making'
import { createHeavyStrandingShot } from './stranding'
import { createShowroomShot } from './showroom'

/**
 * PCI Cables exhibition film "From Dankuni to the Grid": 60 s, 80 bpm (1 beat = 0.75 s), built on the site's own
 * film look (lib/hero-film/look.ts) and 3D models. Deterministic: every frame depends only on setTime(t).
 * The shot plan is docs/shotlist.md (v4).
 */
export const FILM_SECONDS = 60
export { loadEarthAssets }

type Run = (t: number) => void
type Entry = { start: number, end: number, run: Run, warmth: number, dip?: boolean, footage?: boolean }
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
  const earthRun = (fn: 'descent' | 'reach' | 'finale', exposure: number): Run => t => {
    inScene(earth.scene, T.ACESFilmicToneMapping, exposure)
    earth[fn](t, camera, look)
  }
  const target = new T.Vector3(), focus = new T.Vector3()
  /** 45–49.5 s: blue hour, a slow crane up beside a tower as the current runs the line, pitching up to the sky. */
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
    const u = t / 4.5
    const b = new T.Vector3(0, land.heightAt(0, -330) + .2, -330)
    camera.position.set(b.x + lerp(-30, -22, easeInOut(u)) + drift(t * .3, 11) * .3, b.y + lerp(14, 52, easeInOut(u)), b.z + lerp(70, 30, u))
    const pitch = easeInOut((t - 2.6) / 1.9)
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
    { start: 0, end: 12, run: earthRun('descent', 1), warmth: .55 },
    // 12–16.5 and 21–25.5 are real machine footage, laid in by film.js (FOOTAGE): nothing to render here.
    { start: 12, end: 16.5, run: () => {}, warmth: .6, footage: true },
    { start: 16.5, end: 21, run: closeUp(stranding, .1, 900, .95), warmth: .55 },
    { start: 21, end: 25.5, run: () => {}, warmth: .6, footage: true },
    { start: 25.5, end: 30, run: closeUp(assembly, .05, 900, .95), warmth: .55 },
    { start: 30, end: 45, run: closeUp(showroom, .1, 900, .9), warmth: .45, dip: true },
    { start: 45, end: 49.5, run: grid, warmth: .3, dip: true },
    { start: 49.5, end: 54, run: earthRun('reach', 1.1), warmth: .4, dip: true },
    { start: 54, end: 60, run: earthRun('finale', 1), warmth: .55 },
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
    if (shot.footage) return false
    shot.run(t - shot.start)
    camera.updateProjectionMatrix()
    // Act changes marked `dip` ease briefly through the navy; every other cut is a straight cut on the beat.
    let fade = 0
    for (const s of shots) if (s.dip) fade = Math.max(fade, 1 - ease(Math.abs(t - s.start) / .3))
    // A short flash on the cuts into the 3D making shots, matching the cuts into the footage (film.js).
    const flash = Math.max(...[16.5, 25.5].map(c => t >= c ? Math.pow(Math.max(0, 1 - (t - c) / .2), 2) : 0))
    look.setGrade({ time: t, fade: fade * .85, warmth: shot.warmth, flash: flash * .5 })
    look.render()
    return true
  }
  return { setTime, resize, duration: FILM_SECONDS }
}
