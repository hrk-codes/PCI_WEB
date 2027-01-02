'use client'

import { useEffect, useRef } from 'react'
import { lightDevice } from '@/lib/device'
import { whenScrollRests, whenSettled } from '@/lib/when-settled'

/** Loads real geometry once the visitor has scrolled to the About section. Making it earlier froze the hero film above. */
export function CableScene() {
  const mount = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const host = mount.current!
    const section = host.closest<HTMLElement>('.about-cable')!
    let stopped = false, dispose: (() => void) | undefined, cancel: (() => void) | undefined
    const build = async () => {
      try {
        const { createCableScene } = await import('@/lib/cable-scene')
        if (!stopped) dispose = createCableScene(host, section, lightDevice())
      } catch { /* The server-rendered artwork remains visible if WebGL is unavailable. */ }
    }
    const observer = new IntersectionObserver(entries => {
      if (!entries.some(e => e.isIntersecting)) return
      observer.disconnect()
      // The artwork underneath already shows the cable, so there is no hurry: the live scene is made once the reader
      // pauses, never in the middle of a scroll, and takes over without a visible change.
      cancel = whenSettled(() => { cancel = whenScrollRests(build) })
    }, {rootMargin:'0px 0px -25% 0px'})
    observer.observe(host)
    return () => { stopped = true; observer.disconnect(); cancel?.(); dispose?.() }
  }, [])
  return <div className="cable-webgl" ref={mount} aria-hidden="true"/>
}
