'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { milestoneChapter, milestoneKinds, milestoneYears, milestones, type MilestoneKind } from '@/content/milestones'
import styles from './milestone-story.module.css'

type Filter = 'all' | 'first' | MilestoneKind

const years = [...new Set(milestones.map(m => milestoneChapter(m.date)))]
const chapters = years.map(year => ({year, items: milestones.filter(m => milestoneChapter(m.date) === year)}))
const yearId = (year: string) => 'year-' + year.replace('–', '-')
const filters: [Filter, string][] = [
  ['all', 'All milestones'], ['first', 'PCI firsts'], ['Order', 'Orders'], ['Delivered', 'Deliveries'],
  ['Export', 'Exports'], ['Event', 'Events'], ['Company', 'Company'],
]

export function MilestoneTimeline() {
  const [filter, setFilter] = useState<Filter>('all')
  const [current, setCurrent] = useState(years[0])
  const root = useRef<HTMLElement>(null)
  const bar = useRef<HTMLDivElement>(null)
  const visibleChapters = chapters.map(({year, items}) => ({
    year,
    items: items.filter(m => filter === 'all' || (filter === 'first' ? m.first : m.kind === filter)),
  }))
  const activeYear = visibleChapters.find(chapter => chapter.year === current && chapter.items.length)?.year
    ?? visibleChapters.find(chapter => chapter.items.length)?.year
  const shown = visibleChapters.reduce((sum, chapter) => sum + chapter.items.length, 0)

  useEffect(() => {
    const timeline = root.current!
    const toolbar = bar.current!
    const header = document.querySelector<HTMLElement>('.site-head')
    const rows = [...timeline.querySelectorAll<HTMLElement>('[data-year]')]
    let frame = 0

    function highlightYear() {
      frame = 0
      const top = Math.max(header?.getBoundingClientRect().bottom ?? 0, toolbar.getBoundingClientRect().bottom)
      const landmark = top + Math.min(120, innerHeight * .16)
      const chapter = rows.findLast(row => row.getBoundingClientRect().top <= landmark) ?? rows[0]
      if (chapter) setCurrent(chapter.dataset.year!)
    }

    function schedule() {
      if (!frame) frame = requestAnimationFrame(highlightYear)
    }

    function measureToolbar() {
      const sticky = getComputedStyle(toolbar).position === 'sticky'
      timeline.style.setProperty('--milestone-toolbar', sticky ? toolbar.offsetHeight + 'px' : '0px')
      schedule()
    }

    const resize = new ResizeObserver(measureToolbar)
    resize.observe(toolbar)
    window.addEventListener('resize', measureToolbar)
    window.addEventListener('scroll', schedule, {passive: true})
    measureToolbar()

    return () => {
      cancelAnimationFrame(frame)
      resize.disconnect()
      window.removeEventListener('resize', measureToolbar)
      window.removeEventListener('scroll', schedule)
    }
  }, [filter])

  return <section ref={root} className={styles.timeline} aria-label="Milestone timeline">
    <div ref={bar} className={styles.bar}>
      <div className={`wrap ${styles.barInner}`}>
        <nav className={styles.rail} aria-label="Jump to a year">
          {visibleChapters.map(({year, items}) => items.length
            ? <a key={year} href={`#${yearId(year)}`} aria-current={activeYear === year ? 'true' : undefined}>{year}</a>
            : <span key={year} aria-disabled="true">{year}</span>)}
        </nav>
        <label className={styles.filter}>
          <span>Filter</span>
          <select value={filter} onChange={event => setFilter(event.target.value as Filter)}>
            {filters.map(([value, label]) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </div>
    </div>
    <p className={styles.status} role="status">{`Showing ${shown} of ${milestones.length} milestones`}</p>

    <div className={`wrap ${styles.spine}`}>
      {visibleChapters.filter(chapter => chapter.items.length).map(({year, items}) => <section
        key={year} id={yearId(year)} data-year={year} className={styles.year} aria-labelledby={`${yearId(year)}-title`}
      >
        <header className={styles.yearHead}>
          <h2 id={`${yearId(year)}-title`}>
            {year.split(/(–)/).map(part => part === '–' ? <span key={part} className={styles.yearDash}>{part}</span> : part)}
          </h2>
          <p>{milestoneYears[year]}</p>
        </header>
        <ol className={styles.entries}>
          {items.map(m => <li key={m.date + m.title} className={styles.entry} data-kind={m.kind}>
            <div className={styles.entryMeta}>
              <time dateTime={m.date}>{m.month ? `${m.month} ${m.date.slice(0, 4)}` : m.date.slice(0, 4)}</time>
              <span className={styles.kind}>{milestoneKinds[m.kind]}</span>
            </div>
            <div className={styles.entryCopy}>
              <h3>{m.title}</h3>
              {m.detail && <p>{m.detail}</p>}
            </div>
            {m.link && <Link className={styles.entryLink} href={m.link.href} aria-label={`${m.link.label} · ${m.title}`}>
              {m.link.label} <span aria-hidden="true">↗</span>
            </Link>}
          </li>)}
        </ol>
      </section>)}
    </div>
  </section>
}
