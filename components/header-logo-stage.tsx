'use client'

import { useEffect, useRef } from 'react'

declare global { interface Window { __pciLogoFrame?: (seconds: number, glint: number) => string } }

/** Draws single frames of the compact 3D mark for scripts/render-header-logo.mjs. Local work only. */
export function HeaderLogoStage() {
  const host = useRef<HTMLDivElement>(null)
  useEffect(() => {
    let scene: { dispose(): void } | undefined, stopped = false
    import('@/lib/pci-logo-scene').then(({ createPciLogoScene }) => {
      if (stopped) return
      const made = createPciLogoScene(host.current!, {still:true, compact:true})
      scene = made
      window.__pciLogoFrame = made.capture
    })
    return () => { stopped = true; delete window.__pciLogoFrame; scene?.dispose() }
  }, [])
  return <div ref={host} style={{width:56, height:52}}/>
}
