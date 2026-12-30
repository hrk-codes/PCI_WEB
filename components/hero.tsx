'use client'

import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { getImageProps } from 'next/image'
import './hero.css'

export const heroDefaults = {
  title: 'Engineered to carry the current.',
  summary: 'Cables, overhead conductors and earth wire from Dankuni, made for power networks across India and beyond.',
}

type Copy = { title: string; summary: string } | null
// v8 (2026-12-10): the same shots and cut times as v7, with continuous transitions instead of dips and flashes.
// Rendered in Video_PCI (tools/hero_capture).
const LANDSCAPE_FILM = 'landscape-v8'
const PORTRAIT_FILM = 'portrait-v8'
const FILM_RELEASE = `${LANDSCAPE_FILM}:${PORTRAIT_FILM}`
// New filenames keep Next's image cache from showing the previous film during the first frame.
const filmAsset = (name: string) => `/media/pci-hero-film-${name}`

/** Art-directed poster: landscape on wide screens, portrait on tall phones. It is the LCP image and the reduced-motion view. */
function Poster() {
  const common = {alt:'', sizes:'100vw'}
  const { props: { srcSet: wide } } = getImageProps({...common, width:1920, height:1080, src:filmAsset(`${LANDSCAPE_FILM}.webp`)})
  const { props: { srcSet: tall, ...rest } } = getImageProps({...common, width:720, height:1280, src:filmAsset(`${PORTRAIT_FILM}.webp`)})
  return <picture>
    <source media="(orientation: portrait) and (max-width: 820px)" srcSet={tall}/>
    <source srcSet={wide}/>
    <img {...rest} alt="" className="hero-film-poster" fetchPriority="high" loading="eager"/>
  </picture>
}

export function HeroFilm({ copy }: { copy: Copy }) {
  const { title, summary } = copy ?? heroDefaults
  const section = useRef<HTMLElement>(null)
  const video = useRef<HTMLVideoElement>(null)
  const [playing, setPlaying] = useState(false)
  const [failed, setFailed] = useState(false)
  const choice = useRef<'auto' | 'play' | 'pause'>('auto')
  const sync = useRef<() => void>(() => {})

  useEffect(() => {
    const el = section.current!, film = video.current
    if (!film) return
    el.dataset.film = 'poster'
    setPlaying(false)
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    let visible = true
    // Data saver or a 2G connection: keep the poster and let the visitor choose to play the film.
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
    const motionOff = () => reduced.matches || connection?.saveData || /2g/.test(connection?.effectiveType ?? '') || document.documentElement.dataset.pciMotion === 'paused'
    function update() {
      const allowed = choice.current === 'play' || (choice.current === 'auto' && !motionOff())
      if (allowed && visible && !document.hidden) {
        film!.play().catch(() => { /* Autoplay refused: the poster stays and the button offers Play. */ setPlaying(false) })
      } else film!.pause()
    }
    sync.current = update
    const onPlaying = () => { setPlaying(true); el.dataset.film = 'playing' }
    const onPause = () => { setPlaying(false) }
    const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; update() }, {threshold:.05})
    const preference = new MutationObserver(() => { if (choice.current === 'auto') update() })
    film.addEventListener('playing', onPlaying); film.addEventListener('pause', onPause)
    observer.observe(el)
    preference.observe(document.documentElement, {attributes:true, attributeFilter:['data-pci-motion']})
    reduced.addEventListener('change', update)
    document.addEventListener('visibilitychange', update)
    update()
    return () => {
      observer.disconnect(); preference.disconnect()
      film.removeEventListener('playing', onPlaying); film.removeEventListener('pause', onPause)
      reduced.removeEventListener('change', update); document.removeEventListener('visibilitychange', update)
      film.pause()
    }
  }, [failed, FILM_RELEASE])

  function toggle() {
    choice.current = playing ? 'pause' : 'play'
    sync.current()
  }

  const words = title.split(' ')
  return <section ref={section} className="hero-film" aria-label="PCI Cables introduction" data-film="poster">
    <div className="hero-film-media" aria-hidden="true">
      <Poster/>
      {!failed && <video key={FILM_RELEASE} ref={video} className="hero-film-video" muted loop playsInline preload="none" disablePictureInPicture onError={event => {
        // A source's error bubbles through React. Let the browser try the next codec first.
        if (event.target === event.currentTarget) setFailed(true)
      }}>
        <source src={filmAsset(`${PORTRAIT_FILM}.mp4`)} type="video/mp4" media="(orientation: portrait) and (max-width: 820px)"/>
        <source src={filmAsset(`${PORTRAIT_FILM}.webm`)} type="video/webm" media="(orientation: portrait) and (max-width: 820px)"/>
        <source src={filmAsset(`${LANDSCAPE_FILM}.mp4`)} type="video/mp4"/>
        <source src={filmAsset(`${LANDSCAPE_FILM}.webm`)} type="video/webm"/>
      </video>}
    </div>
    <div className="hero-film-shade" aria-hidden="true"/>
    <div className="wrap hero-film-content">
      <p className="kicker hero-film-kicker"><span aria-hidden="true"/>PCI Cables · Dankuni, India</p>
      <h1>{words.map((word, i) => <Fragment key={i}>{i > 0 && ' '}<span className="hero-word" style={{'--d':i} as CSSProperties}>{word}</span></Fragment>)}</h1>
      <p className="hero-film-lead">{summary}</p>
      <div className="hero-film-actions">
        <Link className="button" href="/products/">Explore our products <span aria-hidden="true">↗</span></Link>
        <Link className="hero-film-ghost" href="/request-quote/">Request a quote</Link>
      </div>
    </div>
    <div className="wrap hero-film-bar">
      {!failed && <button type="button" className="hero-film-toggle" onClick={toggle} aria-label={playing ? 'Pause background film' : 'Play background film'}>
        <span aria-hidden="true" data-icon={playing ? 'pause' : 'play'}/>
      </button>}
      <a className="hero-scroll" href="#about-pci-title"><span>Scroll</span><i aria-hidden="true"/></a>
    </div>
  </section>
}
