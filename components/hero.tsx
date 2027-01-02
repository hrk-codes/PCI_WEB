'use client'

import { Fragment, useEffect, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { getImageProps } from 'next/image'
import { whenSettled } from '@/lib/when-settled'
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
/** Phones held upright get the tall film. Every other shape gets the wide one; hero.css keeps its subject in view. */
const PHONE = '(orientation: portrait) and (max-width: 600px)'
const filmAsset = (name: string) => `/media/pci-hero-film-${name}`

/** The film's own first frame, so the picture comes to life without a visible change. Art-directed: landscape on wide screens, portrait on tall phones. It is the LCP image and the reduced-motion view. */
function Poster() {
  const common = {alt:'', sizes:'100vw'}
  const { props: { srcSet: wide } } = getImageProps({...common, width:1920, height:1080, src:filmAsset(`${LANDSCAPE_FILM}-start.webp`)})
  const { props: { srcSet: tall, ...rest } } = getImageProps({...common, width:720, height:1280, src:filmAsset(`${PORTRAIT_FILM}-start.webp`)})
  return <picture>
    <source media={PHONE} srcSet={tall}/>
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
    let visible = true, struggling = false, ready = false, easing = 0
    // Data saver or a 2G or 3G connection: keep the poster and let the visitor choose to play the film.
    const connection = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection
    const motionOff = () => struggling || reduced.matches || connection?.saveData || /[23]g/.test(connection?.effectiveType ?? '') || document.documentElement.dataset.pciMotion === 'paused'
    function update() {
      const allowed = choice.current === 'play' || (choice.current === 'auto' && !motionOff())
      if (allowed && film!.preload !== 'auto') film!.preload = 'auto'
      if (allowed && visible && !document.hidden) {
        // The film waits, buffered, until the page has finished loading: starting earlier made it catch.
        if (!ready && choice.current !== 'play') return
        film!.play().catch(() => { /* Autoplay refused: the poster stays and the button offers Play. */ setPlaying(false) })
      } else film!.pause()
    }
    sync.current = update
    // From the still picture the camera gathers speed over a second and a half instead of setting off at full pace.
    const gather = () => {
      const from = performance.now()
      const step = () => {
        const p = Math.min(1, (performance.now() - from) / 1500)
        film.playbackRate = .3 + .7 * p * p * (3 - 2 * p)
        easing = p < 1 ? window.setTimeout(step, 80) : 0
      }
      clearTimeout(easing); step()
    }
    const show = (opening: boolean) => {
      // The first frame is the still picture, so the two are exchanged at once. Anywhere else the film fades in.
      film.style.transitionDuration = opening ? '0s' : ''
      el.dataset.film = 'playing'
      if (opening) gather()
    }
    // Starting a video decoder can hold an older computer for a second. The film therefore first runs behind the still
    // picture until its frames arrive evenly, then goes back to the first frame and is shown.
    let rehearsing = false
    const rehearse = () => {
      if (rehearsing) return
      rehearsing = true
      const from = performance.now()
      let last = 0, even = 0
      const frame = (now: number) => {
        even = last && now - last < 50 ? even + 1 : 0; last = now
        if (even < 8 && now - from < 3000) { film.requestVideoFrameCallback(frame); return }
        film.playbackRate = .3
        film.addEventListener('seeked', () => film.requestVideoFrameCallback(() => { rehearsing = false; show(true) }), {once:true})
        film.currentTime = 0
      }
      film.requestVideoFrameCallback(frame)
    }
    const onPlaying = () => {
      setPlaying(true)
      if (el.dataset.film === 'playing') return
      const opening = film.currentTime < .5
      if (!film.requestVideoFrameCallback) show(opening)
      else if (opening) rehearse()
      else if (!rehearsing) film.requestVideoFrameCallback(() => show(false))
    }
    const onPause = () => { setPlaying(false) }
    // A computer that has to drop a third of the frames shows the still picture rather than a stuttering film.
    const check = setInterval(() => {
      if (film.paused || choice.current !== 'auto' || !film.getVideoPlaybackQuality) return
      const { totalVideoFrames:total, droppedVideoFrames:dropped } = film.getVideoPlaybackQuality()
      if (total < 90) return
      clearInterval(check)
      if (dropped / total > .34) { struggling = true; update(); el.dataset.film = 'poster' }
    }, 1500)
    // A browser picks the film once. When a window is narrowed or a phone is turned, pick again and carry on from there.
    const phone = matchMedia(PHONE)
    const reframe = () => {
      if (!film.currentSrc) return
      const at = film.currentTime
      el.dataset.film = 'poster'
      film.load()
      film.addEventListener('loadedmetadata', () => { film.currentTime = at }, {once:true})
      update()
    }
    phone.addEventListener('change', reframe)
    const observer = new IntersectionObserver(entries => { visible = entries[0].isIntersecting; update() }, {threshold:.05})
    const preference = new MutationObserver(() => { if (choice.current === 'auto') update() })
    film.addEventListener('playing', onPlaying); film.addEventListener('pause', onPause)
    observer.observe(el)
    preference.observe(document.documentElement, {attributes:true, attributeFilter:['data-pci-motion']})
    reduced.addEventListener('change', update)
    document.addEventListener('visibilitychange', update)
    update()
    let buffering = 0
    const begin = () => { if (ready) return; clearTimeout(buffering); ready = true; film.removeEventListener('canplaythrough', begin); update() }
    const settled = whenSettled(() => {
      if (film.readyState >= 4) return begin()
      film.addEventListener('canplaythrough', begin)
      buffering = window.setTimeout(begin, 3000)
    })
    return () => {
      settled(); clearTimeout(buffering); clearTimeout(easing); film.removeEventListener('canplaythrough', begin)
      clearInterval(check); observer.disconnect(); preference.disconnect(); phone.removeEventListener('change', reframe)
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
        <source src={filmAsset(`${PORTRAIT_FILM}.mp4`)} type="video/mp4" media={PHONE}/>
        <source src={filmAsset(`${PORTRAIT_FILM}.webm`)} type="video/webm" media={PHONE}/>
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
