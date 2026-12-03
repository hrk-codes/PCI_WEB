import type { ReactNode } from 'react'
import Link from 'next/link'
import { milestones } from '@/content/milestones'
import { turnoverHistory } from '@/content/turnover'
import { reachExports } from '@/content/reach'
import catalogue from '@/content/catalogue.json'
import { Arrow, Kicker, TextLink } from './site'
import { CapabilityMotion } from './capability-motion'
import { MilestoneTimeline } from './milestone-timeline'
import styles from './milestone-story.module.css'

/**
 * Milestones: a compact navy header with PCI's figures and turnover line, then one timeline (content/milestones.ts):
 * a year rail and type filters over a spine of years, each with its milestones as cards. No photographs.
 */
const companyLinks = [
  ['About PCI', '/about-us/'],
  ['Management', '/management/'],
  ['Certifications', '/certificates/'],
  ['Clients', '/clients/'],
  ['Turnover', '/turnover/'],
]

/** Turnover as a small line: ₹ lakh per financial year, scaled into the box. */
function TurnoverLine() {
  const values = turnoverHistory.map(([, lakh]) => lakh), max = Math.max(...values)
  const points = values.map((v, i) => [i / (values.length - 1) * 300, 96 - v / max * 84] as const)
  const path = points.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')
  const [lastYear, lastLakh] = turnoverHistory[turnoverHistory.length - 1]
  const [firstYear, firstLakh] = turnoverHistory[0]
  const crore = (lakh: number) => (lakh / 100).toLocaleString('en-IN', { maximumFractionDigits: lakh < 1000 ? 1 : 0 })
  const [lx, ly] = points[points.length - 1]
  return <figure className={styles.turnover}>
    <figcaption><span>Turnover</span><Link href="/turnover/">₹ crore by year <Arrow diagonal/></Link></figcaption>
    <svg viewBox="-6 -6 312 112" role="img" aria-label={`Turnover grew from ₹${crore(firstLakh)} crore in ${firstYear} to ₹${crore(lastLakh)} crore in ${lastYear}`}>
      <defs><linearGradient id="milestone-turnover" x1="0" x2="0" y1="0" y2="1"><stop stopColor="#ff7444" stopOpacity=".34"/><stop offset="1" stopColor="#ff7444" stopOpacity="0"/></linearGradient></defs>
      <path d={`${path}L300 100L0 100Z`} fill="url(#milestone-turnover)"/>
      <path d={path} className={styles.turnoverLine} pathLength={1}/>
      <circle cx={lx} cy={ly} r="4.5" className={styles.turnoverDot}/>
    </svg>
    <div className={styles.turnoverEnds}>
      <span><b>₹{crore(firstLakh)} Cr</b>{firstYear}</span>
      <span><b>₹{crore(lastLakh)} Cr</b>{lastYear}</span>
    </div>
  </figure>
}

export function MilestoneStory({ title, intro, children }: { title: string; intro: string; children?: ReactNode }) {
  const firsts = milestones.filter(m => m.first).length
  const facts: [string | number, string][] = [
    ['2013', 'Founded in West Bengal'],
    [catalogue.length, 'Products today'],
    [reachExports.length, 'Countries exported to'],
    [firsts, 'Firsts for PCI'],
  ]
  return <div className={styles.story} data-capability>
    <CapabilityMotion/>
    <header className={styles.hero}>
      <div className={`wrap ${styles.heroLayout}`}>
        <div className={styles.heroCopy}>
          <nav className="breadcrumbs" aria-label="Breadcrumb">
            <Link href="/">Home</Link><span aria-hidden="true">/</span><span aria-current="page">Milestones</span>
          </nav>
          <Kicker>Our journey</Kicker>
          <h1>{title}</h1>
          <p>{intro}</p>
        </div>
        <TurnoverLine/>
        <dl className={styles.facts}>
          {facts.map(([value, label]) => <div key={label}><dt>{label}</dt><dd>{typeof value === 'number' ? <span data-count-to={value}>{value}</span> : value}</dd></div>)}
        </dl>
      </div>
    </header>

    <MilestoneTimeline/>

    {children && <div className="wrap"><details className={styles.additional}><summary>Additional company information</summary>{children}</details></div>}

    <section className={styles.more} aria-labelledby="milestone-more">
      <div className={`wrap ${styles.moreLayout}`}>
        <h2 id="milestone-more">The next milestone is yours.</h2>
        <div className={styles.actions}>
          <Link className="button" href="/request-quote/">Request a quote <Arrow diagonal/></Link>
          <TextLink href="/products/">Explore our products</TextLink>
        </div>
        <nav className={styles.related} aria-label="About the company">
          {companyLinks.map(([label, href]) => <Link key={href} href={href}>{label}</Link>)}
        </nav>
      </div>
    </section>
  </div>
}
