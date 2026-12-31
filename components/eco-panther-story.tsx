import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { Arrow, Kicker } from './site'
import styles from './eco-panther-story.module.css'

export const ecoPantherSlug = 'first-order-of-eco-panther-conductor'
export const ecoPantherTitle = 'First order for ECO Panther conductor'
export const ecoPantherIntro = 'PCI Cables received its first order for ECO Panther conductor, for a renewable energy project in Madhya Pradesh.'

// The order: content/news-brief.ts and content/milestones.ts.
const order = [
  ['Order received', 'March 2024'],
  ['Project', 'Wind power, Madhya Pradesh'],
  ['Conductor', 'ECO Panther, 353\u00a0mm²'],
  ['Order completed', 'June 2024'],
]

const layers = [
  { id: 'core', name: 'Round core', detail: '7 AL-59 wires, one in the centre and six around it' },
  { id: 'inner', name: 'Inner layer', detail: '8 trapezoidal AL-59 wires' },
  { id: 'outer', name: 'Outer layer', detail: '12 trapezoidal AL-59 wires' },
] as const

// PCI's published advantages of the ECO series over conventional conductors.
const gains = [
  { figure: '95 °C', title: 'Higher operating temperature', detail: 'ACSR is limited to 75 °C. The extra margin lets the line transfer more power.' },
  { figure: '30%', lead: 'Up to', title: 'Lower resistive losses', detail: 'Less energy is lost as heat than in a conventional conductor of the same size.' },
  { figure: '5–10 °C', title: 'Cooler at the same output', detail: 'Carrying the same power, the conductor runs at a lower temperature.' },
]
const handling = [
  { title: 'Damps its own vibration', detail: 'The shaped wires absorb wind-induced vibration, which improves fatigue life.' },
  { title: 'Strings like other conductors', detail: 'Stringing and installation follow the methods crews already use.' },
  { title: 'No special hardware', detail: 'It needs no special tools or fittings.' },
]

// ECO Panther rows of the ECO series datasheet (public/media/eco.pdf).
const specifications = [
  ['System voltage', 'kV', '≤ 132', '≤ 132'],
  ['Equivalent ACSR', '', 'Panther', 'Panther'],
  ['Conductor diameter', 'mm', '21.2', '22'],
  ['Weight', 'kg/km', '855', '973'],
  ['Ultimate tensile strength', 'kN', '64.8', '81.95'],
  ['DC resistance at 20 °C', 'Ω/km', '0.0987', '0.08'],
  ['Current capacity at maximum operating temperature', 'A', '641', '698'],
  ['Power transfer at 33 kV, 0.95 power factor', 'MW per circuit', '34', '37'],
]

const round = (n: number) => Number(n.toFixed(2))
const at = (radius: number, angle: number) => `${round(Math.cos(angle) * radius)} ${round(Math.sin(angle) * radius)}`
/** Shaped wires of one layer: equal sectors between two radii, with a hairline gap. */
const shaped = (count: number, inner: number, outer: number) => Array.from({ length: count }, (_, i) => {
  const from = (i / count) * Math.PI * 2 - Math.PI / 2, to = from + Math.PI * 2 / count, gap = 1.5
  return `M${at(inner, from + gap / inner)}L${at(outer, from + gap / outer)}A${outer} ${outer} 0 0 1 ${at(outer, to - gap / outer)}L${at(inner, to - gap / inner)}A${inner} ${inner} 0 0 0 ${at(inner, from + gap / inner)}Z`
})

function CrossSection() {
  return <svg className={styles.section} viewBox="-104 -104 208 208" role="img" aria-label="Cross section of ECO Panther conductor: seven round wires in the centre, then two layers of trapezoidal wires, 8 and 12, fitted closely together.">
    <g className={styles.outer}>{shaped(12, 70, 99).map(d => <path key={d} d={d}/>)}</g>
    <g className={styles.inner}>{shaped(8, 37, 66).map(d => <path key={d} d={d}/>)}</g>
    <g className={styles.core}>
      <circle r="10.6"/>
      {Array.from({ length: 6 }, (_, i) => <circle key={i} cx={round(Math.cos(i * Math.PI / 3) * 22.2)} cy={round(Math.sin(i * Math.PI / 3) * 22.2)} r="10.6"/>)}
    </g>
  </svg>
}

export function EcoPantherStory({ title, intro, date, children }: { title: string; intro: string; date: string; children?: ReactNode }) {
  const published = new Date(date.slice(0, 10)).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return <article className={styles.article} aria-labelledby="eco-title">
    <header className={styles.hero}>
      <div className="wrap">
        <nav className={`breadcrumbs ${styles.breadcrumbs}`} aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/blog/">Blog</Link><span aria-hidden="true">/</span>
          <span aria-current="page">ECO Panther</span>
        </nav>
        <div className={styles.heroLayout}>
          <div className={styles.heroCopy}>
            <Kicker>Project order</Kicker>
            <h1 id="eco-title">{title}</h1>
            <p>{intro}</p>
            <p className={styles.published}>Published <time dateTime={date.slice(0, 10)}>{published}</time></p>
          </div>
          <Image className={styles.heroImage} src="/media/conductors/eco-panther.webp" alt="ECO Panther conductor cut back to show its round core and two layers of trapezoidal wires" width={2400} height={1358} sizes="(max-width: 820px) 92vw, 50vw" preload/>
        </div>
        <dl className={styles.order}>
          {order.map(([term, value]) => <div key={term}><dt>{term}</dt><dd>{value}</dd></div>)}
        </dl>
      </div>
    </header>

    <section className={`wrap ${styles.build}`} aria-labelledby="eco-build">
      <div className={styles.copy}>
        <h2 id="eco-build">What is ECO Panther?</h2>
        {children || <>
          <p>ECO Panther is an overhead conductor made from AL-59, an aluminium alloy containing magnesium, silicon and copper. It is PCI’s ECO series equivalent of the ACSR Panther conductor.</p>
          <p>Its outer wires are trapezoidal instead of round, so they fit together with very little space between them. The conductor reaches up to 96% compactness, which puts more metal in the same diameter.</p>
          <p>It suits new lines and the re-conductoring of existing ones that use ACSR or AAAC. Renewable energy projects choose it for its higher efficiency.</p>
        </>}
      </div>
      <figure className={styles.figure}>
        <CrossSection/>
        <figcaption>
          <h3>Inside the conductor</h3>
          <ul role="list">{layers.map(layer => <li key={layer.id} data-layer={layer.id}><b>{layer.name}</b><span>{layer.detail}</span></li>)}</ul>
        </figcaption>
      </figure>
    </section>

    <section className={styles.gains} aria-labelledby="eco-gains">
      <div className="wrap">
        <h2 id="eco-gains">What it changes on the line</h2>
        <ul className={styles.figures} role="list">
          {gains.map(gain => <li key={gain.title}>
            <p className={styles.number}>{gain.lead && <small>{gain.lead} </small>}{gain.figure}</p>
            <h3>{gain.title}</h3>
            <p>{gain.detail}</p>
          </li>)}
        </ul>
        <ul className={styles.handling} role="list">
          {handling.map(item => <li key={item.title}><h3>{item.title}</h3><p>{item.detail}</p></li>)}
        </ul>
      </div>
    </section>

    <section className={`wrap ${styles.data}`} aria-labelledby="eco-data">
      <div className={styles.dataTable}>
        <h2 id="eco-data">Technical data</h2>
        <table>
          <thead><tr><th scope="col">Property</th><th scope="col">310 mm²</th><th scope="col" className={styles.ordered}>353 mm² <small>This order</small></th></tr></thead>
          <tbody>{specifications.map(([name, unit, small, large]) => <tr key={name}>
            <th scope="row">{name}{unit && <small>{unit}</small>}</th><td>{small}</td><td className={styles.ordered}>{large}</td>
          </tr>)}</tbody>
        </table>
        <p className={styles.basis}>Capacity is calculated for 45 °C ambient temperature, 0.56 m/s wind, 1045 W/m² solar radiation and 0 m elevation, with a solar absorption coefficient of 0.8 and an emissivity of 0.45.</p>
      </div>
      <aside className={styles.next} aria-labelledby="eco-next">
        <h2 id="eco-next">Planning a line?</h2>
        <p>Send the size, length and applicable standard. PCI’s sales team will confirm the specification.</p>
        <Link className="button" href="/request-quote/?product=eco-panther">Request a quote <Arrow diagonal/></Link>
        <ul role="list">
          <li><Link href="/products/eco-panther/">ECO Panther product page <Arrow diagonal/></Link></li>
          <li><a href="/media/eco.pdf">ECO series datasheet (PDF) <Arrow diagonal/></a></li>
        </ul>
      </aside>
    </section>
    <div className={`wrap ${styles.back}`}><Link href="/blog/" className="text-link"><span aria-hidden="true">←</span> All stories</Link></div>
  </article>
}
