import type { ReactNode } from 'react'
import Link from 'next/link'
import { CutConductors, MorningScene, NightScene, Thermometers } from './eco-panther-scenes'
import { Arrow, Kicker } from './site'
import styles from './eco-panther-story.module.css'

export const ecoPantherSlug = 'first-order-of-eco-panther-conductor'
export const ecoPantherTitle = 'The story of our first ECO Panther order'
export const ecoPantherIntro = 'A wind power project in Madhya Pradesh needed a conductor we had never supplied before.'

// The dates and the project come from content/milestones.ts and content/news-brief.ts, the gains from PCI's published
// ECO series advantages, and the figures from its datasheet (public/media/eco.pdf).
// The datasheet shortens the 353 mm² resistance to 0.08. It is 0.0846: the value that gives the printed 698 A.
const order = [['Conductor', 'ECO Panther'], ['Size', '353 mm²'], ['For', 'A wind power project'], ['Where', 'Madhya Pradesh'], ['Received', 'March 2024']]
const specifications = [
  ['System voltage', 'kV', '≤ 132', '≤ 132'],
  ['Equivalent ACSR', '', 'Panther', 'Panther'],
  ['Conductor diameter', 'mm', '21.2', '22'],
  ['Weight', 'kg/km', '855', '973'],
  ['Ultimate tensile strength', 'kN', '64.8', '81.95'],
  ['DC resistance at 20 °C', 'Ω/km', '0.0987', '0.0846'],
  ['Current capacity at maximum operating temperature', 'A', '641', '698'],
  ['Power transfer at 33 kV, 0.95 power factor', 'MW per circuit', '34', '37'],
]

/** A blog post told by PCI as one illustrated story. Text entered in the staff area replaces the chapters. */
export function EcoPantherStory({ title, intro, date, children }: { title: string; intro: string; date: string; children?: ReactNode }) {
  const published = new Date(date.slice(0, 10)).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return <article className={styles.article} aria-labelledby="eco-title">
    <header className={styles.hero}>
      <NightScene/>
      <div className={`wrap ${styles.heroCopy}`}>
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/blog/">Blog</Link><span aria-hidden="true">/</span>
          <span aria-current="page">ECO Panther</span>
        </nav>
        <div className={styles.heading}>
          <Kicker>A PCI story</Kicker>
          <h1 id="eco-title">{title}</h1>
          <p>{intro}</p>
          <p className={styles.published}>First published <time dateTime={date.slice(0, 10)}>{published}</time></p>
        </div>
      </div>
    </header>

    {children ? <div className={styles.column}>{children}</div> : <>
      <div className={styles.beside}>
        <div className={styles.copy}>
          <p className={styles.opening}>Every maker remembers the first time someone asked for something new. For us, it was March 2024.</p>
          <p>The request came from a wind power project in Madhya Pradesh. It needed ECO Panther conductor, and we had never had an order for one.</p>
          <p>We were not starting from nothing. We had been making overhead conductors since 2019. In July 2023 we completed our first conductor in <span className={styles.whole}>AL-59</span>, an aluminium alloy with magnesium, silicon and copper. ECO Panther is made from the same alloy.</p>
          <p>So we knew the metal. What was new was the shape of the wire.</p>
        </div>
        <aside className={styles.note} aria-labelledby="eco-order">
          <h2 id="eco-order">Our first order</h2>
          <dl>{order.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}</dl>
        </aside>
      </div>

      <div className={`${styles.column} ${styles.copy} ${styles.lead}`}>
        <h2>A wire that is not round</h2>
        <p>Cut across most overhead conductors and you see circles packed together. However tightly we wind them, round wires leave gaps.</p>
        <p>ECO Panther closes those gaps. Its outer wires are trapezoidal, each one shaped to sit against the next, and the finished conductor is up to 96% compact. There is room for more metal in the same diameter.</p>
      </div>

      <CutConductors/>

      <div className={styles.beside}>
        <div className={styles.copy}>
          <h2>Why a wind farm wants it</h2>
          <p>More metal means less resistance. Our figures for the ECO series put resistive losses up to 30% below those of a conventional conductor of the same size, so more of what the turbines make reaches the grid.</p>
          <p>It can also work hotter. ACSR is limited to 75 °C. ECO Panther goes up to 95 °C, and the line can transfer more power. At the same output it runs 5 to 10 °C cooler.</p>
          <p>Then there is the wind itself. It makes overhead lines vibrate, and that wears metal over time. Shaped wires damp some of the movement themselves, which helps the conductor resist fatigue.</p>
          <p>For the crew on the towers, little changes. ECO Panther is strung like a conventional conductor and needs no special tools or hardware.</p>
        </div>
        <Thermometers/>
      </div>

      <p className={styles.pull}><strong>698 A</strong><span>is what the 353 mm² conductor can carry at its maximum operating temperature.</span></p>

      <div className={`${styles.column} ${styles.copy} ${styles.last}`}>
        <h2>Three months later</h2>
        <p>In June 2024, we completed the order.</p>
        <p>What had been new to us in March was now something we could make for the next customer too: for a new line, or for an old one where ACSR or AAAC is due to be replaced.</p>
        <p>That is how our first ECO Panther order went from a request to a finished conductor.</p>
      </div>
      <MorningScene/>
    </>}

    <div className={`${styles.column} ${styles.end}`}>
      <details className={styles.data}>
        <summary>The conductor in figures</summary>
        <table>
          <thead><tr><th scope="col">ECO Panther</th><th scope="col">310 mm²</th><th scope="col">353 mm²</th></tr></thead>
          <tbody>{specifications.map(([name, unit, small, large]) => <tr key={name}>
            <th scope="row">{name}{unit && <small>{unit}</small>}</th><td>{small}</td><td>{large}</td>
          </tr>)}</tbody>
        </table>
        <p>Capacity is calculated for 45 °C ambient temperature, 0.56 m/s wind, 1045 W/m² solar radiation and 0 m elevation, with a solar absorption coefficient of 0.8 and an emissivity of 0.45.</p>
      </details>
      <p className={styles.links}>
        <Link className="text-link" href="/products/eco-panther/">See ECO Panther <Arrow diagonal/></Link>
        <a className="text-link" href="/media/eco.pdf">Datasheet (PDF) <Arrow diagonal/></a>
        <Link className="text-link" href="/blog/">All stories <Arrow diagonal/></Link>
      </p>
    </div>
  </article>
}
