'use client'

import { useEffect, useRef, type CSSProperties } from 'react'
import { runnerPose, type RunnerPart } from '@/lib/runner-pose'
import styles from './home-milestones.module.css'

export type RunStop = { year: string; label: string }

/** Where the run starts and ends, as shares of the track's width. The years stand at the middle of equal columns. */
const start = -.04
const finish = .955
const finished = runnerPose({ phase: 0, stand: 1, cheer: 1, hop: 0, time: .3 })

/** 0 to 1 over the run: quick off the start, an even pace past the years, easing to a stop at the finish. */
function travelled(t: number) {
  const up = .07, down = .13, pace = 1 / (1 - (up + down) / 2)
  if (t < up) return pace * t * t / (2 * up)
  if (t < 1 - down) return pace * (t - up / 2)
  return 1 - pace * (1 - t) ** 2 / (2 * down)
}

const part = (name: RunnerPart) => ({ 'data-part': name, transform: finished[name] })

/**
 * Limbs are drawn twice with the same joints: a dark line first, then a slightly thinner one in the page colour. What
 * remains is one clean outline around the whole limb, with no lines across the knee or the elbow.
 */
const passes = [styles.edge, styles.inside]

function Leg({ side }: { side: 'near' | 'far' }) {
  return passes.map((pass, i) => <g key={i} className={pass}>
    <g {...part(`${side}Thigh`)}>
      <path className={styles.thigh} d="M0 0V34"/>
      <g transform="translate(0 34)"><g {...part(`${side}Shin`)}>
        <path className={styles.shin} d="M0 0V28"/>
        <g transform="translate(0 33)"><g {...part(`${side}Foot`)}>
          <path className={styles.boot} d="M-6 -4H5C7.500 -1 14 0 14 5.500H-6.500C-7 2 -7 -1 -6 -4Z"/>
        </g></g>
      </g></g>
    </g>
  </g>)
}

function Runner() {
  return <svg className={styles.figure} viewBox="-72 -214 124 222" aria-hidden="true" focusable="false">
    <g {...part('body')}>
      <g {...part('torso')}>
        <g transform="translate(1 -41)">{passes.map((pass, i) => <g key={i} className={pass}><g {...part('flagArm')}>
          <path className={styles.arm} d="M0 0V23"/>
          <g transform="translate(0 23)"><g {...part('flagForearm')}>
            {i === 0 && <g transform="translate(0 23)"><g {...part('pole')} className={styles.flag}>
              <path d="M0 16V-76"/>
              <g transform="translate(-1 -73)">
                <path data-part="cloth" d={finished.cloth}/>
                <text {...part('letters')} textAnchor="middle"><tspan className={styles.letterP}>P</tspan><tspan className={styles.letterC}>C</tspan><tspan>I</tspan></text>
              </g>
            </g></g>}
            <path className={styles.arm} d="M0 0V21"/>
          </g></g>
        </g></g>)}</g>
      </g>
      <Leg side="far"/>
      <Leg side="near"/>
      <g data-part="torso" transform={finished.torso} className={styles.drawn}>
        <path className={styles.shirt} d="M-9 3C-11 -14 -13 -28 -12 -40C-11 -47 -5 -49 1 -49C8 -49 13 -46 13 -39C13 -27 11 -13 9 3Z"/>
        <g transform="translate(2 -49)"><g {...part('head')}>
          <circle cx="2" cy="-17" r="14.500"/>
          <path className={styles.helmet} d="M-14 -20C-14 -43 18 -43 18 -21L25 -19.500C26 -17.500 24.500 -17 23 -17L-13 -18.500Z"/>
          <path d="M10.500 -13.500V-11.500M6 -7C8 -5.300 10.500 -5.500 12 -7.300"/>
        </g></g>
        <g transform="translate(-1 -41)">{passes.map((pass, i) => <g key={i} className={pass}><g {...part('nearArm')}>
          <path className={styles.arm} d="M0 0V23"/>
          <g transform="translate(0 23)"><g {...part('nearForearm')}><path className={styles.arm} d="M0 0V21"/></g></g>
        </g></g>)}</g>
      </g>
    </g>
  </svg>
}

/** What each year brought, drawn small in the gap after it: the works, a cable drum, a line tower, an export ship. */
const drawings = [
  { box: '0 0 78 56', paths: ['M3 56V28L19 17V28L35 17V28L51 17V56', 'M51 56V34H75V56', 'M60 34V6H67V34', 'M22 56V43H33V56', 'M10 37H15M39 37H44M58 43H68M58 49H68'] },
  { box: '0 0 72 56', paths: ['M55 32A23 23 0 1 1 9 32A23 23 0 1 1 55 32Z', 'M48 32A16 16 0 1 1 16 32A16 16 0 1 1 48 32Z', 'M38 32A6 6 0 1 1 26 32A6 6 0 1 1 38 32Z', 'M32 9V16M32 48V55M9 32H16M48 32H55', 'M46 54.500H70'] },
  { box: '0 0 64 92', paths: ['M14 92L27 44L29 8L32 1L35 8L37 44L50 92', 'M28 22L6 28H58L36 22M27.500 40L10 46H54L36.500 40', 'M29 10L36 28L27 44L43 66L14 92M35 10L28 28L37 44L21 66L50 92', 'M9 28V34M55 28V34M13 46V52M51 46V52'] },
  { box: '0 0 92 56', paths: ['M3 38H89L80 56H13Z', 'M10 38V18H26V38M13 24H23', 'M32 38V28H48V38M48 38V28H64V38M64 38V28H80V38M40 28V18H56V28M56 28V18H72V28', 'M18 18V8'] },
]

/**
 * A runner carries the PCI flag along a line that begins grey and turns blue towards them. Nothing marks the years in
 * advance: each one appears as the runner reaches it. There is no finish; the line goes on past the last year. The page
 * is served with the run complete, so every year shows without JavaScript and with reduced motion.
 */
export function MilestoneRun({ stops }: { stops: RunStop[] }) {
  const scene = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const root = scene.current!, runner = root.querySelector<HTMLElement>('[data-runner]')!
    const pins = [...root.querySelectorAll<HTMLElement | SVGElement>('[data-at]')], parts = [...root.querySelectorAll<SVGElement>('[data-part]')]
    const reduced = matchMedia('(prefers-reduced-motion: reduce)')
    const still = () => reduced.matches || document.documentElement.dataset.pciMotion === 'paused'
    let frame = 0, began = 0, seconds = 0, strides = 0, visible = false

    const draw = (at: number, state: Parameters<typeof runnerPose>[0]) => {
      runner.style.setProperty('--at', at.toFixed(5))
      const pose = runnerPose(state)
      for (const element of parts) {
        const name = element.dataset.part as RunnerPart
        element.setAttribute(name === 'cloth' ? 'd' : 'transform', pose[name])
      }
    }
    const complete = () => {
      cancelAnimationFrame(frame); frame = 0
      pins.forEach(pin => { pin.dataset.pin = 'up' })
      draw(finish, { phase: 0, stand: 1, cheer: 1, hop: 0, time: .3 })
    }
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick)
      began ||= now
      const time = (now - began) / 1000, t = Math.min(1, time / seconds)
      const at = start + (finish - start) * travelled(t)
      // Past the last year: a small hop, the free arm up, and the flag keeps waving while the section is on screen.
      const after = Math.max(0, time - seconds)
      const stand = Math.max(1 - Math.min(1, t / .05), Math.min(1, Math.max(0, (t - .93) / .07)))
      const hop = after < .5 ? Math.sin(after / .5 * Math.PI) * 8 : 0
      draw(at, { phase: strides * travelled(t), stand, cheer: Math.min(1, after / .22), hop, time })
      pins.forEach(pin => { if (at >= Number(pin.dataset.at)) pin.dataset.pin = 'up' })
    }
    const run = () => {
      const width = root.querySelector('ol')!.clientWidth
      // Enough strides for the distance, at a jogging cadence: long tracks take longer, phones stay lively.
      strides = Math.round(Math.max(5.5, width / (runner.clientHeight * 1.25)))
      seconds = strides / 1.25
      began = 0
      cancelAnimationFrame(frame); frame = requestAnimationFrame(tick)
    }

    const prepare = () => {
      cancelAnimationFrame(frame); frame = 0
      pins.forEach(pin => { pin.dataset.pin = 'down' })
      draw(start, { phase: 0, stand: 1, cheer: 0, hop: 0, time: 0 })
    }
    if (!still()) prepare()
    // Each visit to the section gets its own run.
    const observer = new IntersectionObserver(([entry]) => {
      if (still()) return
      if (!entry.isIntersecting) {
        visible = false
        prepare()
      } else if (!visible && (entry.intersectionRatio >= .55 || entry.intersectionRect.height > innerHeight * .4)) {
        visible = true
        run()
      }
    }, { threshold: [0, .15, .3, .55] })
    observer.observe(root)

    const sync = () => { if (still()) complete() }
    const preference = new MutationObserver(sync)
    preference.observe(document.documentElement, { attributes: true, attributeFilter: ['data-pci-motion'] })
    reduced.addEventListener('change', sync)
    return () => { cancelAnimationFrame(frame); observer.disconnect(); preference.disconnect(); reduced.removeEventListener('change', sync) }
  }, [])

  return <div ref={scene} className={styles.scene}>
    <div className={`wrap ${styles.course}`}>
      <ol className={styles.stops} role="list">
        {stops.map(({ year, label }, i) => <li key={year} data-at={(i + .5) / stops.length}>
          <div className={styles.sign}>
            <time dateTime={year}>{year}</time>
            <p>{label}</p>
            <svg className={styles.pin} viewBox="0 0 28 38" aria-hidden="true" focusable="false"><path d="M14 36C10 28.500 2 22 2 13.500a12 12 0 0 1 24 0C26 22 18 28.500 14 36Z"/><circle cx="14" cy="13.500" r="4"/></svg>
          </div>
          <span className={styles.stem} aria-hidden="true"/>
          {drawings[i] && i < stops.length - 1 && <svg data-at={(i + 1) / stops.length} className={styles.drawing} viewBox={drawings[i].box} style={{ '--w': Number(drawings[i].box.split(' ')[2]) } as CSSProperties} aria-hidden="true" focusable="false">{drawings[i].paths.map(d => <path key={d} pathLength="1" d={d}/>)}</svg>}
        </li>)}
      </ol>
      <div data-runner className={styles.runner} style={{ '--at': finish } as CSSProperties}><Runner/></div>
    </div>
  </div>
}
