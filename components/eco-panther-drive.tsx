'use client'

import { useEffect, useRef, type ReactNode } from 'react'
import styles from './eco-panther-story.module.css'

/** Sizes in the drawing's own units: the scene is cropped around its middle to fill the screen. */
const scene = { width: 1600, height: 580 }
const truck = { length: 374, wheel: 15, speed: 290, margin: 36 }

/** 0 to 1 over the drive: already at speed when it comes into the picture, braking gently over the last stretch. */
function travelled(t: number) {
  const down = .3, pace = 1 / (1 - down / 2)
  return t < 1 - down ? pace * t : 1 - pace * (1 - t) ** 2 / (2 * down)
}

/**
 * Drives the truck in the morning scene from one end of the road to the other each time the road comes into view: left
 * to right first, back from the right on the next visit, and so on. Without JavaScript, with reduced motion or with
 * the site's motion paused it simply stands on the road.
 */
export function TruckDrive({ children }: { children: ReactNode }) {
  const root = useRef<HTMLDivElement>(null), watch = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const box = root.current!, vehicle = box.querySelector('[data-truck]')!, body = box.querySelector('[data-body]')!
    const wheels = [...box.querySelectorAll('[data-wheel]')], parked = vehicle.getAttribute('transform')!
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const still = () => reduced.matches || document.documentElement.dataset.pciMotion === 'paused'
    let frame = 0, last = 0, t = 0, back = true, visible = false, from = 0, to = 0

    const measure = () => {
      const shown = box.clientWidth / Math.max(box.clientWidth / scene.width, box.clientHeight / scene.height)
      const left = (scene.width - shown) / 2, right = left + shown
      from = back ? right : left - truck.length
      to = back ? left + truck.margin : right - truck.margin - truck.length
    }
    const draw = () => {
      const x = from + (to - from) * travelled(t), rolled = Math.abs(x - from)
      // On the way back the drawing is mirrored, so the cab still leads and the wheels still roll forwards.
      vehicle.setAttribute('transform', back ? `translate(${(x + truck.length).toFixed(2)} 0) scale(-1 1)` : `translate(${x.toFixed(2)} 0)`)
      body.setAttribute('transform', `translate(0 ${(Math.sin(rolled / 17) * .9 * Math.min(1, (1 - t) * 5)).toFixed(2)})`)
      wheels.forEach(wheel => wheel.setAttribute('transform', `rotate(${(rolled / truck.wheel * 180 / Math.PI % 360).toFixed(1)})`))
    }
    const tick = (now: number) => {
      const seconds = Math.min(.05, last ? (now - last) / 1000 : 0)
      last = now
      t = Math.min(1, t + seconds * truck.speed / Math.abs(to - from))
      draw()
      frame = t < 1 ? requestAnimationFrame(tick) : 0
    }
    /** Waits out of the picture, at the end it did not arrive at last time. */
    const prepare = () => {
      cancelAnimationFrame(frame); frame = 0
      back = !back; t = 0
      measure(); draw()
    }
    const stand = () => {
      cancelAnimationFrame(frame); frame = 0
      vehicle.setAttribute('transform', parked)
      ;[body, ...wheels].forEach(element => element.removeAttribute('transform'))
    }

    if (!still()) prepare()
    const observer = new IntersectionObserver(([entry]) => {
      if (still()) return
      if (!entry.isIntersecting) {
        if (visible) { visible = false; prepare() }
      } else if (!visible && entry.intersectionRatio >= .6) {
        visible = true; last = 0
        frame = requestAnimationFrame(tick)
      }
    }, { threshold: [0, .6] })
    observer.observe(watch.current!)

    const resize = new ResizeObserver(() => { if (!still()) { measure(); draw() } })
    resize.observe(box)
    const sync = () => {
      if (still()) return stand()
      // Motion switched on again: the next visit starts a fresh drive.
      if (!frame) { back = true; prepare(); visible = false; observer.disconnect(); observer.observe(watch.current!) }
    }
    const preference = new MutationObserver(sync)
    preference.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pci-motion'] })
    reduced.addEventListener('change', sync)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); resize.disconnect(); preference.disconnect(); reduced.removeEventListener('change', sync) }
  }, [])

  return <div ref={root} className={styles.drive}>
    {children}
    <div ref={watch} className={styles.watch} aria-hidden="true"/>
  </div>
}
