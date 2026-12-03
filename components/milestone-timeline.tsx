'use client'
import { useEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import Link from 'next/link'
import { milestoneChapter, milestoneKinds, milestoneYears, milestones, type MilestoneKind } from '@/content/milestones'
import styles from './milestone-story.module.css'

type Filter = 'all' | 'first' | MilestoneKind

const years = [...new Set(milestones.map(m => milestoneChapter(m.date)))]
const slug = (year: string) => year.replace('–', '-')
const filters: [Filter, string][] = [['all', 'All'], ['first', 'Firsts'], ['Order', 'Orders'], ['Delivered', 'Deliveries'], ['Export', 'Exports'], ['Event', 'Events'], ['Company', 'Company']]

/**
 * The timeline: a sticky bar with the year rail (jump to a year; the year in view is highlighted) and type filters,
 * then a spine of years, each with its milestones as cards. Without JavaScript every milestone is shown.
 */
export function MilestoneTimeline() {
  const [filter, setFilter] = useState<Filter>('all')
  const [current, setCurrent] = useState(years[0])
  const root = useRef<HTMLDivElement>(null)
  const matches = useMemo(() => (kind: MilestoneKind, first?: boolean) => filter === 'all' || (filter === 'first' ? !!first : kind === filter), [filter])

  useEffect(() => {
    const rows = [...(root.current?.querySelectorAll<HTMLElement>('[data-year]') ?? [])]
    const seen = new IntersectionObserver(entries => {
      const visible = entries.filter(e => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
      if (visible) setCurrent((visible.target as HTMLElement).dataset.year!)
    }, { rootMargin: '-35% 0px -55% 0px' })
    rows.forEach(row => seen.observe(row))
    return () => seen.disconnect()
  }, [filter])

  const shown = milestones.filter(m => matches(m.kind, m.first)).length
  return <div ref={root} className={styles.timeline}>
    <div className={styles.bar}>
      <div className={`wrap ${styles.barInner}`}>
        <nav className={styles.rail} aria-label="Jump to a year">
          {years.map(year => {
            const count = milestones.filter(m => milestoneChapter(m.date) === year && matches(m.kind, m.first)).length
            return <a key={year} href={`#year-${slug(year)}`} aria-current={current === year ? 'true' : undefined} aria-disabled={!count || undefined}>{year}<small>{count}</small></a>
          })}
        </nav>
        <div className={styles.filters} role="group" aria-label="Show milestones by type">
          {filters.map(([value, label]) => <button key={value} type="button" data-kind={value} aria-pressed={filter === value} onClick={() => setFilter(value)}>{label}</button>)}
        </div>
      </div>
    </div>
    <p className={styles.status} aria-live="polite">{filter === 'all' ? `${milestones.length} milestones since 2013` : `Showing ${shown} of ${milestones.length} milestones`}</p>

    <div className={`wrap ${styles.spine}`}>
      {years.map((year, y) => {
        const items = milestones.filter(m => milestoneChapter(m.date) === year && matches(m.kind, m.first))
        if (!items.length) return null
        return <section key={year} id={`year-${slug(year)}`} data-year={year} className={styles.year} aria-labelledby={`year-${slug(year)}-title`}>
          <header className={styles.yearHead} data-reveal style={{ '--d': 0 } as CSSProperties}>
            <h2 id={`year-${slug(year)}-title`}>{year}</h2>
            <p>{milestoneYears[year]}</p>
            <small>{items.length} {items.length === 1 ? 'milestone' : 'milestones'}</small>
          </header>
          <ol className={styles.cards}>
            {items.map((m, i) => <li key={m.date + m.title} className={styles.card} data-kind={m.kind} data-reveal style={{ '--d': i + 1 } as CSSProperties}>
              <div className={styles.cardTop}>
                <time dateTime={m.date}>{m.month ? `${m.month} ${m.date.slice(0, 4)}` : m.date.slice(0, 4)}</time>
                <span className={styles.kind}>{milestoneKinds[m.kind]}</span>
              </div>
              <h3>{m.title}</h3>
              <p>{m.detail}</p>
              {(m.first || m.link) && <div className={styles.cardFoot}>
                {m.first && <span className={styles.first}>First for PCI</span>}
                {m.link && <Link href={m.link.href}>{m.link.label} <span aria-hidden="true">→</span></Link>}
              </div>}
            </li>)}
          </ol>
          {y < years.length - 1 && <span className={styles.joint} aria-hidden="true"/>}
        </section>
      })}
    </div>
  </div>
}
