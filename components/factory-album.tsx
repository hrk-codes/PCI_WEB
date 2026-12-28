'use client'

import Image from 'next/image'
import { useEffect, useRef, useState } from 'react'
import styles from './factory-album.module.css'

const photos = [
  { src: '/media/factory.webp', caption: 'Drum winding', alt: 'An operator beside a yellow winding drum on the Dankuni production line' },
  { src: '/media/plant.webp', caption: 'At the stranding machine', alt: 'Two operators working with wires fed from blue reels' },
  { src: '/media/factory/stranding-and-winding.webp', caption: 'From wire to reel', alt: 'Close-ups of wires converging at the stranding head and a conductor winding onto a reel' },
  { src: '/media/factory/production-line.jpg', caption: 'On the production line', alt: 'Operators working beside red machinery in the blue-walled production hall' },
  {
    src: '/media/capabilities/stranding-hall.webp',
    caption: 'Around the Dankuni works',
    alt: 'Stranding machines and reels lined up in the production hall',
    additionalPhotos: [
      { src: '/media/factory/drum-yard.jpg', alt: 'Rows of wooden cable drums in the yard' },
      { src: '/media/factory/wrapped-drums.jpg', alt: 'Wrapped cable drums outside the factory' },
      { src: '/media/capabilities/production-floor.webp', alt: 'A view down the production floor between the machines' },
    ],
  },
  { src: '/media/factory/loading-drum.webp', caption: 'Loading a cable drum', alt: 'A forklift lifting a wooden cable drum onto a flatbed truck' },
]

export function FactoryAlbum() {
  const album = useRef<HTMLDivElement>(null)
  const touchStart = useRef<{ x: number; y: number } | null>(null)
  const [{ current, previous }, setSlide] = useState({ current: 0, previous: -1 })
  const [keyboardFocus, setKeyboardFocus] = useState(false)
  const [hovered, setHovered] = useState(false)
  const [visible, setVisible] = useState(false)
  const [motionAllowed, setMotionAllowed] = useState(false)

  useEffect(() => {
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)')
    const root = document.documentElement
    const syncMotion = () => setMotionAllowed(!document.hidden && !reduced.matches && root.dataset.pciMotion !== 'paused')
    const preference = new MutationObserver(syncMotion)
    const viewport = new IntersectionObserver(([entry]) => setVisible(entry.intersectionRatio >= .3), { threshold: .3 })
    if (album.current) viewport.observe(album.current)
    preference.observe(root, { attributes: true, attributeFilter: ['data-pci-motion'] })
    reduced.addEventListener('change', syncMotion)
    document.addEventListener('visibilitychange', syncMotion)
    syncMotion()
    return () => {
      viewport.disconnect()
      preference.disconnect()
      reduced.removeEventListener('change', syncMotion)
      document.removeEventListener('visibilitychange', syncMotion)
    }
  }, [])

  const playing = motionAllowed && !keyboardFocus && !hovered && visible
  useEffect(() => {
    if (!playing) return
    const timer = window.setTimeout(() => {
      setSlide({ current: (current + 1) % photos.length, previous: current })
    }, 5500)
    return () => window.clearTimeout(timer)
  }, [playing, current])

  function select(index: number) {
    const next = (index + photos.length) % photos.length
    if (next !== current) setSlide({ current: next, previous: current })
  }

  return <div ref={album} className={styles.album} role="region" aria-roledescription="carousel" aria-label="Dankuni factory photos"
    onPointerEnter={event => setHovered(event.pointerType === 'mouse')}
    onPointerLeave={() => setHovered(false)}
    onFocus={event => setKeyboardFocus(event.target.matches(':focus-visible'))}
    onBlur={() => setKeyboardFocus(false)}
    onKeyDown={event => {
      if (event.key === 'ArrowLeft') select(current - 1)
      if (event.key === 'ArrowRight') select(current + 1)
    }}>
    <div className={styles.stack} aria-live={playing ? 'off' : 'polite'} aria-atomic="true"
      onTouchStart={event => {
        const touch = event.touches[0]
        touchStart.current = event.touches.length === 1 ? { x: touch.clientX, y: touch.clientY } : null
      }}
      onTouchEnd={event => {
        const start = touchStart.current
        touchStart.current = null
        if (!start) return
        const touch = event.changedTouches[0]
        const dx = touch.clientX - start.x
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(touch.clientY - start.y)) select(current + (dx < 0 ? 1 : -1))
      }}>
      {photos.map((photo, index) => {
        const depth = (index - current + photos.length) % photos.length
        return <figure key={photo.src} className={styles.print} data-depth={depth} data-outgoing={index === previous} aria-hidden={depth !== 0}>
          <div className={photo.additionalPhotos ? styles.spread : styles.frame}>
            {photo.additionalPhotos ? [photo, ...photo.additionalPhotos].map(item =>
              <div key={item.src}>
                <Image src={item.src} alt={item.alt} fill sizes="(max-width: 640px) 42vw, 19vw" draggable={false}/>
              </div>
            ) : <Image src={photo.src} alt={photo.alt} fill sizes="(max-width: 640px) 84vw, 38vw" draggable={false}/>}
          </div>
          <figcaption>
            <h3>{photo.caption}</h3>
            <span>{String(index + 1).padStart(2, '0')} / {String(photos.length).padStart(2, '0')}</span>
          </figcaption>
        </figure>
      })}
    </div>
    <div className={styles.controls}>
      <div className={styles.thumbnails}>
        {photos.map((photo, index) => <button type="button" key={photo.src} onClick={() => select(index)}
          aria-label={`Show photo ${index + 1}, ${photo.caption}`} aria-current={index === current ? 'true' : undefined}>
          <Image src={photo.src} alt="" fill sizes="(max-width: 640px) 12vw, 5vw" draggable={false}/>
        </button>)}
      </div>
      {[-1, 1].map(direction => <button type="button" className={styles.arrow} key={direction} onClick={() => select(current + direction)}
        aria-label={direction < 0 ? 'Previous photo' : 'Next photo'}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d={direction < 0 ? 'M20 12H4m7-7-7 7 7 7' : 'M4 12h16m-7-7 7 7-7 7'}/>
        </svg>
      </button>)}
    </div>
  </div>
}
