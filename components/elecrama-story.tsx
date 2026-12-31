import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { productStructure } from '@/content/product-structure'
import { VideoRow } from './blog-videos'
import { Arrow, Kicker } from './site'
import styles from './elecrama-story.module.css'

export const elecramaSlug = 'pci-have-participated-at-elecrama-2025'
export const elecramaTitle = 'PCI Cables at ELECRAMA 2025'
export const elecramaIntro = 'PCI showcased its cables, overhead conductors and earth wire at India Expo Mart in Greater Noida.'

/** Dates and times are the ones the camera printed on each photograph. */
const moments: { at: string; day: string; time: string; title: string; src: string; alt: string; text: string; products?: boolean }[] = [
  {
    at: '2025-02-22T14:54', day: '22 Feb', time: '14:54', title: 'Samples behind glass', products: true,
    src: '/media/2025-11-elecrama-3.webp', alt: 'Cutaway cable and conductor samples on the lit shelves of a glass case',
    text: 'Cables, conductors and earth wire stood in a lit case, cut open so visitors could see how each one is built.',
  },
  {
    at: '2025-02-24T16:43', day: '24 Feb', time: '16:43', title: 'Around the table',
    src: '/media/2025-11-elecrama-2.webp', alt: 'Visitors talking around a table at the PCI Cables stand',
    text: 'The team met engineers, utilities, EPC contractors and international buyers. They talked about industrial, infrastructure and transmission projects, and about supply and distribution partnerships, including export.',
  },
  {
    at: '2025-02-24T18:22', day: '24 Feb', time: '18:22', title: 'In front of the camera',
    src: '/media/2025-11-elecrama-4.webp', alt: 'Two people seated in front of a camera during an interview at the PCI stand',
    text: 'Ranjeet Kumar, AVP of Sales and Business Development, spoke with the media from the PCI stand.',
  },
]

/** The strap of an exhibition pass. It carries the pass in the opening and leads from one photograph to the next. */
function Strap({ d, box, className }: { d: string; box: string; className: string }) {
  return <svg className={`${styles.strap} ${className}`} viewBox={box} preserveAspectRatio="none" aria-hidden="true" focusable="false"><path d={d}/><path d={d}/></svg>
}

function Pass() {
  return <div className={styles.pass}>
    <Strap className={styles.loop} box="0 0 100 100" d="M22 0L50 100L78 0"/>
    <div className={styles.card}>
      <Image src="/media/brand/pci-logo-mark.svg" alt="" width={120} height={80} unoptimized/>
      <p><b>PCI Cables Industries</b>Exhibitor</p>
      <p><b>ELECRAMA 2025</b>India Expo Mart<br/>Greater Noida<br/>February 2025</p>
    </div>
  </div>
}

/** The exhibition as a short photo diary, then PCI's videos. Text entered in the staff area replaces the diary's words. */
export function ElecramaStory({ title, intro, date, image, children }: { title: string; intro: string; date: string; image: string; children?: ReactNode }) {
  const published = new Date(date.slice(0, 10)).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return <article className={styles.article} aria-labelledby="elecrama-title">
    <header className={styles.hero}>
      <div className="wrap">
        <nav className="breadcrumbs" aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/blog/">Blog</Link><span aria-hidden="true">/</span>
          <span aria-current="page">ELECRAMA 2025</span>
        </nav>
        <div className={styles.opening}>
          <div className={styles.heading}>
            <Kicker>Exhibition diary</Kicker>
            <h1 id="elecrama-title">{title}</h1>
            <p>{intro}</p>
            <p className={styles.published}>Published <time dateTime={date.slice(0, 10)}>{published}</time></p>
          </div>
          <div className={styles.stand}>
            <Pass/>
            <figure>
              <Image src={image} alt="PCI Cables exhibition stand with blue lighting and product displays" width={1100} height={620} sizes="(max-width: 820px) 92vw, 56vw" preload/>
              <figcaption>The PCI stand, <time dateTime="2025-02-25T11:26">25 Feb, 11:26</time></figcaption>
            </figure>
          </div>
        </div>
      </div>
    </header>

    <section className={styles.diary} aria-labelledby="elecrama-diary">
      <div className="wrap">
        <div className={styles.lead}>
          <h2 id="elecrama-diary">On the exhibition floor</h2>
          {children || <p>Visitors could see PCI’s samples up close and speak with the team about their power and transmission projects.</p>}
        </div>
        <ol role="list">
          {moments.map((moment, i) => <li key={moment.at}>
            {i > 0 && <Strap className={styles.trail} box="0 0 100 100" d={i % 2 ? 'M29 0C29 62 71 38 71 100' : 'M71 0C71 62 29 38 29 100'}/>}
            <div className={styles.moment}>
              <figure><Image src={moment.src} alt={moment.alt} width={1100} height={620} sizes="(max-width: 820px) 92vw, 54vw"/></figure>
              <div className={styles.words}>
                <time dateTime={moment.at}><b>{moment.day}</b> {moment.time}</time>
                <h3>{moment.title}</h3>
                {!children && <p>{moment.text}</p>}
                {moment.products && <ul role="list" aria-label="Products on display">
                  {productStructure.map(family => <li key={family.id}><Link href={`/${family.id}/`} className="text-link">{family.title} <Arrow diagonal/></Link></li>)}
                </ul>}
              </div>
            </div>
          </li>)}
        </ol>
      </div>
    </section>

    <section className={styles.screening} aria-labelledby="elecrama-videos">
      <div className="wrap">
        <div className={styles.lead}>
          <h2 id="elecrama-videos">Watch PCI on video</h2>
          <p>Two interviews with Ranjeet Kumar from ELECRAMA 2025, and a short feature by Era Fame Media Group.</p>
        </div>
        <VideoRow/>
      </div>
    </section>

    <div className={`wrap ${styles.end}`}>
      <Link href="/blog/" className="text-link"><span aria-hidden="true">←</span> All stories</Link>
      <Link href="/blog/first-order-of-eco-panther-conductor/" className="text-link">Our first ECO Panther order <Arrow/></Link>
    </div>
  </article>
}
