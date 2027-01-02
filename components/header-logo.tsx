'use client'

import { useEffect, useState } from 'react'
import { whenSettled } from '@/lib/when-settled'

/** The 3D mark drawing itself, prepared as one looping picture by scripts/render-header-logo.mjs. */
const drawing = '/media/brand/pci-logo-drawing-v1.webp'

/**
 * Decorative moving mark inside the existing home link. The vector logo shows first, and stays when motion is paused,
 * reduced, or the visitor saves data.
 */
export function HeaderLogo() {
  const [loaded, setLoaded] = useState(false)
  const [moving, setMoving] = useState(false)
  useEffect(() => {
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const saving = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData
    const sync = () => setMoving(!saving && !reduced.matches && document.documentElement.dataset.pciMotion !== 'paused')
    // Once the page has loaded, so it never delays a page.
    const cancel = whenSettled(sync)
    const preference = new MutationObserver(sync)
    preference.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pci-motion'] })
    reduced.addEventListener('change', sync)
    return () => { cancel(); preference.disconnect(); reduced.removeEventListener('change', sync) }
  }, [])
  return <span className="brand-mark brand-mark-live" data-drawing={moving && loaded ? 'yes' : undefined} aria-hidden="true">
    <img src="/media/brand/pci-logo-mark.svg" width={165} height={100} alt="" />
    {moving && <img className="header-logo-drawing" src={drawing} width={168} height={156} alt="" decoding="async" onLoad={() => setLoaded(true)}/>}
  </span>
}
