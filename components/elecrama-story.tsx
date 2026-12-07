import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { productStructure } from '@/content/product-structure'
import { Arrow, Kicker } from './site'
import styles from './elecrama-story.module.css'

export const elecramaSlug = 'pci-have-participated-at-elecrama-2025'
export const elecramaTitle = 'PCI Cables at ELECRAMA 2025'
export const elecramaIntro = 'PCI showcased its cables, overhead conductors and earth wire at India Expo Mart in Greater Noida.'

const photos = [
  { src: '/media/2025-11-elecrama-2.webp', alt: 'Visitors gathered around a table at the PCI Cables stand', caption: 'Meeting visitors at the stand' },
  { src: '/media/2025-11-elecrama-3.webp', alt: 'Cutaway cable samples displayed in a glass case', caption: 'Cable and conductor samples' },
  { src: '/media/2025-11-elecrama-4.webp', alt: 'Two people seated in front of a camera during an interview at the PCI stand', caption: 'An interview from the exhibition floor' },
]

export function ElecramaStory({ title, intro, date, image, children }: { title: string; intro: string; date: string; image: string; children?: ReactNode }) {
  const published = new Date(date.slice(0, 10)).toLocaleDateString('en-IN', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' })
  return <article className={styles.article} aria-labelledby="elecrama-title">
    <header className={styles.hero}>
      <div className="wrap">
        <nav className={`breadcrumbs ${styles.breadcrumbs}`} aria-label="Breadcrumb">
          <Link href="/">Home</Link><span aria-hidden="true">/</span>
          <Link href="/blog/">Blog</Link><span aria-hidden="true">/</span>
          <span aria-current="page">ELECRAMA 2025</span>
        </nav>
        <div className={styles.heroLayout}>
          <div className={styles.heroCopy}>
            <Kicker>Exhibition</Kicker>
            <h1 id="elecrama-title">{title}</h1>
            <p>{intro}</p>
            <p className={styles.published}>Published <time dateTime={date.slice(0, 10)}>{published}</time></p>
          </div>
          <figure className={styles.heroPhoto}>
            <Image src={image} alt="PCI Cables exhibition stand with blue lighting and product displays" width={1100} height={620} sizes="(max-width: 820px) 92vw, 54vw" preload/>
            <figcaption>PCI Cables’ stand at India Expo Mart</figcaption>
          </figure>
        </div>
      </div>
    </header>

    <div className={`wrap ${styles.storyLayout}`}>
      <section className={styles.storyCopy} aria-labelledby="elecrama-story">
        <h2 id="elecrama-story">On the exhibition floor</h2>
        {children || <>
          <p>Visitors could see cable and conductor samples up close and speak with the PCI team about industrial power and transmission projects.</p>
          <p>The team met engineers, utilities, EPC contractors and international buyers to discuss product requirements and potential partnerships.</p>
        </>}
      </section>
      <aside className={styles.exhibited} aria-labelledby="elecrama-products">
        <h2 id="elecrama-products">Products on display</h2>
        <ul role="list">
          {productStructure.map(family => <li key={family.id}><Link href={`/${family.id}/`}>{family.title} <Arrow diagonal/></Link></li>)}
        </ul>
      </aside>
    </div>

    <section className={styles.gallery} aria-labelledby="elecrama-photos">
      <div className="wrap">
        <h2 id="elecrama-photos">Inside the PCI stand</h2>
        <div className={styles.photoGrid}>
          {photos.map(photo => <figure key={photo.src}>
            <Image src={photo.src} alt={photo.alt} width={1100} height={620} sizes="(max-width: 620px) 92vw, 31vw"/>
            <figcaption>{photo.caption}</figcaption>
          </figure>)}
        </div>
        <div className={styles.galleryNotes}>
          <div>
            <h3>Project and supply discussions</h3>
            <p>PCI presented its manufacturing capabilities for industrial, infrastructure and power transmission projects. The team also explored supply and distribution partnerships, including opportunities in export markets.</p>
          </div>
          <div>
            <h3>The ELECRAMA interview</h3>
            <p>Ranjeet Kumar, AVP of Sales and Business Development, spoke with the media from the PCI stand.</p>
            <Link href="/blog/#blog-videos" className="text-link">Watch the interview <Arrow diagonal/></Link>
          </div>
        </div>
        <div className={styles.storyLinks}>
          <Link href="/blog/" className="text-link"><span aria-hidden="true">←</span> All stories</Link>
        </div>
      </div>
    </section>
  </article>
}
