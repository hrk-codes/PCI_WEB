'use client'

import Image from 'next/image'
import Link from 'next/link'
import { useRef, useState } from 'react'
import styles from './photo-gallery.module.css'

const groups = {
  all: 'All photos',
  production: 'Production',
  dispatch: 'Storage & dispatch',
  branding: 'PCI branding',
}
type Group = keyof typeof groups
type Photo = {
  group: Exclude<Group, 'all'>
  src: string
  title: string
  alt: string
  position?: string
}

const photos: Photo[] = [
  { group: 'production', src: 'capabilities/drum-winding.webp', title: 'On the winding line', alt: 'An operator beside the yellow winding drum at the Dankuni works', position: '50% 65%' },
  { group: 'dispatch', src: 'capabilities/drum-stacks.webp', title: 'Drum storage', alt: 'Rows of wrapped cable drums inside the factory', position: '50% 75%' },
  { group: 'production', src: 'factory/production-line.jpg', title: 'The production floor', alt: 'Operators along the red production line in the workshop' },
  { group: 'production', src: 'capabilities/machine-operator.webp', title: 'At the reels', alt: 'Two operators monitoring wire running through blue reels' },
  { group: 'branding', src: 'brand/pci-logo-mark-dark.svg', title: 'The PCI mark', alt: 'PCI Cables logo in orange, blue and white' },
  { group: 'production', src: 'factory/stranding-and-winding.webp', title: 'Stranding and winding', alt: 'Close views of individual wires coming together and winding onto a reel' },
  { group: 'dispatch', src: 'factory/drum-yard.jpg', title: 'The drum yard', alt: 'Wooden cable drums lined up outside the workshop' },
  { group: 'production', src: 'gallery/factory-hall.jpg', title: 'Inside the workshop', alt: 'Wide view of the machines under the workshop roof', position: '50% 70%' },
  { group: 'dispatch', src: 'factory/loading-drum.webp', title: 'Loading a drum', alt: 'A wooden drum being lifted in the yard' },
  { group: 'dispatch', src: 'capabilities/dispatch-drums.webp', title: 'Ready for dispatch', alt: 'Blue cable drums secured on a flatbed truck' },
  { group: 'branding', src: 'gallery/pci-wrapping.jpg', title: 'PCI packaging', alt: 'Cable drums in printed PCI wrapping', position: '50% 70%' },
  { group: 'dispatch', src: 'factory/wrapped-drums.jpg', title: 'In the dispatch yard', alt: 'Wrapped reels arranged along the factory perimeter' },
  { group: 'production', src: 'capabilities/stranding-hall.webp', title: 'The stranding hall', alt: 'Reels and stranding machines beside the workshop aisle' },
  { group: 'production', src: 'gallery/stranding-head.jpg', title: 'The stranding head', alt: 'Detail of wires feeding into the stranding head' },
  { group: 'branding', src: 'gallery/dankuni-sign.jpg', title: 'Dankuni works', alt: 'PCI Cables Industries Private Limited office and works sign' },
]

const icons = {
  mosaic: 'M3 3h10v18H3z M17 3h4v7h-4z M17 14h4v7h-4z',
  grid: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  expand: 'M14 4h6v6 M20 4l-6 6 M4 14v6h6 M4 20l6-6',
  close: 'M5 5l14 14M19 5L5 19',
  previous: 'M20 12H4m7-7-7 7 7 7',
  next: 'M4 12h16m-7-7 7 7-7 7',
}

function Icon({ name }: { name: keyof typeof icons }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8"><path d={icons[name]}/></svg>
}

export function PhotoGallery({ title, intro }: { title: string; intro: string }) {
  const [group, setGroup] = useState<Group>('all')
  const [layout, setLayout] = useState<'mosaic' | 'grid'>('mosaic')
  const [index, setIndex] = useState<number | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const touch = useRef<{ x: number; y: number } | null>(null)
  const album = group === 'all' ? photos : photos.filter(photo => photo.group === group)
  const current = index === null ? null : album[index]
  const step = (by: number) => setIndex(i => i === null ? null : (i + by + album.length) % album.length)

  return <section className={`wrap ${styles.gallery}`} aria-labelledby="gallery-title">
    <nav aria-label="Breadcrumb" className={styles.crumb}><Link href="/">Home</Link><span aria-hidden="true">/</span>Gallery</nav>
    <header className={styles.heading}>
      <h1 id="gallery-title">{title}<span aria-hidden="true">.</span></h1>
      <p>{intro}</p>
    </header>
    <div className={styles.toolbar}>
      <div className={styles.filters} role="group" aria-label="Filter photos">
        {(Object.keys(groups) as Group[]).map(key => <button key={key} type="button" aria-pressed={group === key} onClick={() => setGroup(key)}>
          {groups[key]} <span>{key === 'all' ? photos.length : photos.filter(photo => photo.group === key).length}</span>
        </button>)}
      </div>
      <div className={styles.layouts} role="group" aria-label="Gallery layout">
        {(['mosaic', 'grid'] as const).map(mode => <button type="button" key={mode} aria-pressed={mode === layout}
          aria-label={mode === 'mosaic' ? 'Mosaic view' : 'Grid view'} onClick={() => setLayout(mode)}><Icon name={mode}/></button>)}
      </div>
    </div>
    <div key={group} className={styles.album} data-layout={layout}>
      {album.map((photo, i) => {
        const featured = layout === 'mosaic' && (i === 0 || i === 9)
        const fullOnMobile = i === 0 || featured || (layout === 'mosaic' && i === 10)
        const paired = album.length % 3 !== 0 && i >= 3
        const src = '/media/' + photo.src
        return <a key={src} href={src} className={styles.tile} data-featured={featured || undefined}
          style={{ animationDelay: Math.min(i, 6) * 45 + 'ms' }}
          aria-label={`View ${photo.title}`}
          onClick={event => {
            if (!dialog.current?.showModal || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
            event.preventDefault()
            setIndex(i)
            dialog.current.showModal()
          }}>
          <Image fill src={src} alt={photo.alt} preload={i === 0} style={{ objectPosition: photo.position }}
            sizes={`(max-width: 720px) ${fullOnMobile ? 94 : 48}vw, ${featured ? 62 : paired ? 47 : 34}vw`}/>
          <span className={styles.caption}>
            <span>{featured && <small>{groups[photo.group]}</small>}{photo.title}</span>
            <Icon name="expand"/>
          </span>
        </a>
      })}
    </div>
    <dialog className={styles.viewer} ref={dialog} aria-label="Photo viewer" onClose={() => setIndex(null)}
      onClick={event => { if (event.target === dialog.current) dialog.current.close() }}
      onKeyDown={event => {
        if (event.key === 'ArrowRight') step(1)
        if (event.key === 'ArrowLeft') step(-1)
      }}>
      <button className={styles.close} type="button" aria-label="Close photo" onClick={() => dialog.current?.close()}><Icon name="close"/></button>
      {current && <div className={styles.frame}
        onTouchStart={({ touches }) => {
          touch.current = touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null
        }}
        onTouchEnd={({ changedTouches }) => {
          if (!touch.current) return
          const dx = changedTouches[0].clientX - touch.current.x
          const dy = changedTouches[0].clientY - touch.current.y
          if (Math.abs(dx) > Math.max(45, Math.abs(dy))) step(dx < 0 ? 1 : -1)
          touch.current = null
        }}>
        <Image key={current.src} src={'/media/' + current.src} alt={current.alt} fill unoptimized loading="eager"/>
      </div>}
      <div className={styles.controls}>
        <div aria-live="polite" aria-atomic="true">
          {current && index !== null && <><small>{index + 1} / {album.length} &nbsp; · &nbsp; {groups[current.group]}</small>{current.title}</>}
        </div>
        <button type="button" aria-label="Previous photo" onClick={() => step(-1)}><Icon name="previous"/></button>
        <button type="button" aria-label="Next photo" onClick={() => step(1)}><Icon name="next"/></button>
      </div>
    </dialog>
  </section>
}
