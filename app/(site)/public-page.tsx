import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { PhotoGallery } from '@/components/photo-gallery'
import { Arrow, Kicker, PageHead, Picture, TextLink } from '@/components/site'
import { ProductGrid, articleImages, productImage } from '@/components/catalogue'
import { Inquiry } from '@/components/inquiry'
import { ClientDirectory } from '@/components/client-directory'
import { MilestoneStory } from '@/components/milestone-story'
import { Turnover } from '@/components/turnover'
import { turnoverFirstYear, turnoverLatestYear, withTurnoverYears } from '@/content/turnover'
import { ProductDetail } from '@/components/product-detail'
import { AboutPage, aboutHeadline } from '@/components/about-page'
import { CertificatesPage, TestingPage } from '@/components/capabilities'
import { ManagementPage } from '@/components/management-page'
import { ProductRange } from '@/components/product-range'
import { BlogPage } from '@/components/blog-page'
import { PressCoverage } from '@/components/press-coverage'
import { ElecramaStory, elecramaIntro, elecramaSlug, elecramaTitle } from '@/components/elecrama-story'
import { EcoPantherStory, ecoPantherIntro, ecoPantherSlug, ecoPantherTitle } from '@/components/eco-panther-story'
import pageCopy from '@/content/page-copy.json'
import { productSearch } from '@/content/product-search'
import { address, articles, catalogue, cleanHtml, company, edited, families, metaDescription, publicDocs, shareImage, siteUrl, structured, videoSchema } from '@/lib/content'

/**
 * Every public page except the homepage. The route files around it decide how each is served: most are prerendered
 * and refreshed when the CMS changes (see app/(site)/[...segments]/page.tsx); the two pages that read the address
 * query (client filters, a pre-selected quote product) render per request.
 */
export type Filters = Record<string, string | string[] | undefined>
const intros: Record<string, [string,string]> = {
  products: ['Explore the product range.', 'Conductors, cables and earth wire, from conventional and HTLS overhead conductors to power, control and covered cables.'],
  cables: ['Cables', 'Aerial bunched, power, control and service cables, and medium voltage covered conductor (MVCC) up to 36 kV.'],
  conductors: ['Overhead conductors', 'Conventional, high ampacity and HTLS aluminium conductors up to 800 kV, and stranded copper conductor.'],
  'earth-wire': ['Earth wire', 'Buried earth conductor (BEC) and galvanised steel earth wire for power and railway networks.'],
  'request-quote': ['Request a quote', 'Tell us which product or application you have in mind. PCI’s sales team can confirm specifications and availability.'],
  'contact-us': ['Contact PCI Cables', 'Reach our sales, purchasing and HR teams or visit our registered office and works in Dankuni.'],
  'vendor-registration': ['Vendor registration', 'Introduce your company and the products or services you supply to PCI’s procurement team.'],
  career: ['Careers at PCI Cables', 'Tell us about your area of interest and how you’d like to contribute.'],
  privacy: ['Privacy notice', 'How PCI uses details submitted through this website.'],
  blog: ['Stories and updates', 'Events, project news and manufacturing updates from PCI Cables.'],
  gallery: ['Photo gallery', 'Inside our Dankuni works, from the stranding machines to the cable drums ready for dispatch.'],
  turnover: ['Company turnover', `PCI Cables’ published financial year turnover from ${turnoverFirstYear} through ${turnoverLatestYear}.`],
  clients: ['Clients', 'Explore the organisations PCI Cables has supplied across utilities, rail and public sector, international markets, and renewable energy.'],
  testing: ['Testing facilities', 'Our Dankuni laboratory checks conductor strength, cable insulation and fire performance.'],
  certificates: ['Certifications', 'ISO 9001, 14001 and 45001 management systems and eight BIS product licences stand behind every PCI cable, conductor and earth wire we make.'],
  management: ['Management', 'Meet the board and senior management guiding PCI Cables’ manufacturing, sales and business development from our works in Dankuni, West Bengal.'],
  achievements: ['Built connection by connection.', 'From our founding in Dankuni in 2013 to new conductors, rail projects and first exports.'],
}
/** Search-result descriptions (120–160 characters) where the page's visible intro is too long or too short for a
 *  snippet. They only change the meta description; the page text and its CMS copy stay as written. */
const searchDescriptions: Record<string, string> = {
  'about-us': 'PCI Cables Industries, Dankuni, West Bengal: makers of power and control cables, aerial bunched cables, covered conductors, overhead conductors and earth wire.',
  products: 'AAC, AAAC, ACSR, AL-59, ECO and HTLS conductors, copper conductor, power, control and aerial bunched cables, covered conductors and earth wire from PCI Cables.',
  cables: 'Power, control, service and aerial bunched cables, plus medium voltage covered conductors, made by PCI Cables Industries in Dankuni, West Bengal.',
  'earth-wire': 'Buried earth conductor (BEC) and galvanised steel earth, stay and guy wire for power and railway networks, made by PCI Cables in Dankuni, West Bengal.',
  gallery: 'Explore PCI Cables’ factory in Dankuni, West Bengal, through photographs of the production lines, cable drums, packaging and dispatch yard.',
  blog: 'Stories from PCI Cables: exhibitions, project orders and manufacturing updates from our cable and conductor works in Dankuni, West Bengal.',
  privacy: 'How PCI Cables Industries uses the details you send through this website’s inquiry, career and vendor forms, and how to contact us about them.',
  career: 'Careers at PCI Cables Industries in Dankuni, West Bengal: tell us about your skills and the role you would like in cable and conductor manufacturing.',
  'request-quote': 'Send cable, conductor or earth wire requirements directly to PCI sales in Dankuni, India. Include product type, sizes and quantities for a quotation.',
  'contact-us': 'Contact PCI Cables Industries in Dankuni, Hooghly, West Bengal for sales, purchasing and HR enquiries. Find our works address, phone numbers and directions.',
  'press-releases': 'Read interviews and press coverage of PCI Cables Industries, its manufacturing activities and developments in the Indian power sector.',
  clients: 'Explore PCI’s customers in Indian utilities, railways and renewable energy, alongside international clients in Asia and Africa.',
  conductors: 'Compare AAC, AAAC, ACSR and HTLS conductors for overhead transmission in India. Explore steel, alloy and composite core options and stranded copper.',
  testing: 'Explore how PCI’s Dankuni laboratory tests conductor strength, insulation, electrical properties and fire performance for cables and overhead conductors.',
  achievements: 'Follow PCI’s manufacturing milestones from its start in Dankuni in 2013 through railway orders, exports and high temperature conductors.',
  'vendor-registration': 'Introduce your company to the PCI Cables procurement team in Dankuni. Share the materials, equipment or services you can supply.',
  management: 'Meet the directors and senior management overseeing manufacturing, sales and business development at PCI Cables Industries in West Bengal.',
  turnover: `Review PCI Cables Industries’ turnover by financial year from ${turnoverFirstYear} through ${turnoverLatestYear} and compare annual figures.`,
  certificates: 'View PCI’s ISO 9001, ISO 14001 and ISO 45001 certificates and BIS product licences for cable and conductor manufacturing in Dankuni, India.',
  // Blog posts: the imported WordPress summaries are cut off mid-sentence.
  'article:pci-have-participated-at-elecrama-2025': 'PCI Cables Industries at ELECRAMA 2025, the electrical and allied-equipment exhibition at India Expo Mart, showcasing our cables, conductors and earth wire.',
  'article:first-order-of-eco-panther-conductor': 'PCI Cables wins its first order for ECO Panther conductor, with trapezoidal AL-59 alloy strands, for a renewable energy project in Madhya Pradesh.',
}
/** Search-result titles that say what the page offers. " | PCI Cables" is added after them, so keep each within 53
 *  characters. Like the descriptions above, they leave the visible heading and its CMS copy as written. */
const searchTitles: Record<string, string> = {
  products: 'Cables, Conductors & Earth Wire Manufacturer',
  cables: 'Power, Control & Aerial Bunched Cable Manufacturer',
  conductors: 'ACSR, AAC, AAAC & HTLS Conductor Manufacturer',
  'earth-wire': 'GI Earth Wire & Buried Earth Conductor (BEC)',
  'about-us': 'About Us: Cable Manufacturer in Dankuni',
  'contact-us': 'Contact Sales, Purchase & HR in Dankuni',
  'request-quote': 'Request a Cable or Conductor Quote',
  'vendor-registration': 'Vendor & Supplier Registration',
  career: 'Careers in Cable & Conductor Manufacturing',
  clients: 'Clients in Power, Rail & Renewable Energy',
  testing: 'Cable & Conductor Testing Laboratory',
  certificates: 'ISO Certificates & BIS Licences',
  management: 'Board & Senior Management',
  achievements: 'Company Milestones Since 2013',
  turnover: 'Company Turnover by Financial Year',
  gallery: 'Dankuni Factory Photo Gallery',
  blog: 'News, Projects & Events',
  'press-releases': 'Press Releases & Interviews',
  'article:first-order-of-eco-panther-conductor': 'First ECO Panther Order for Madhya Pradesh',
  'article:pci-have-participated-at-elecrama-2025': 'ELECRAMA 2025 Exhibition Highlights',
}
/** Blog posts with their own layout, and the heading each shows until staff write another. */
const designedStories: Record<string, { title: string; intro: string }> = {
  [elecramaSlug]: { title: elecramaTitle, intro: elecramaIntro },
  [ecoPantherSlug]: { title: ecoPantherTitle, intro: ecoPantherIntro },
}
const pages = new Map(publicDocs.map(d=>[d.slug,d]))
/** Pages that read the address query, so they render per request in their own route folders. */
export const queryPages = ['clients', 'request-quote']
/** Every catch-all path, for prerendering. */
export const publicPaths = () => [...new Set([...Object.keys(intros), ...publicDocs.map(d=>d.slug)])].filter(slug=>!queryPages.includes(slug)).map(slug=>[slug])
  .concat(catalogue.map(p=>['products', p.slug]), articles.map(a=>['blog', a.slug]))
const pagePhotos: Record<string,string> = {
  'about-us':'factory.webp', products:'hero-range.webp', cables:'hero-cables.webp', conductors:'2025-12-conductors-2.webp',
  'earth-wire':'2025-12-earth-wire-1.webp', testing:'testing.webp', career:'factory.webp', news:'event.webp',
}

async function resolve(segments: string[]) {
  const [first, second] = segments
  if (segments.length === 2 && first === 'products') {
    const product = catalogue.find(p=>p.slug===second)
    if (!product) notFound()
    const revision = await edited('product:'+second)
    return { slug: first, product, title: revision?.title || product.name, summary: revision?.summary || product.summary, html: revision?.html || '', article: undefined }
  }
  if (segments.length === 2 && first === 'blog') {
    const article = articles.find(a=>a.slug===second)
    if (!article) notFound()
    const revision = await edited(second)
    const designed = designedStories[second]
    if (designed) {
      const title = revision?.title.trim()
      const summary = revision?.summary.trim()
      const html = revision?.html.trim()
      return {
        slug: first,
        article,
        title: title && title !== article.title ? title : designed.title,
        summary: summary && summary !== article.summary && summary !== (pageCopy as Record<string, { summary?: string }>)[second]?.summary ? summary : designed.intro,
        html: html && html !== cleanHtml(article.html).trim() ? html : '',
        product: undefined,
      }
    }
    return { slug: first, article, title: revision?.title || article.title, summary: revision?.summary || article.summary, html: revision?.html || article.html, product: undefined }
  }
  if (segments.length !== 1 || (!intros[first] && !pages.has(first))) notFound()
  const doc = pages.get(first)
  const revision = await edited(first)
  if (first === 'about-us') {
    // The designed page carries the story; CMS edits to the title, summary or body still take effect.
    const title = revision?.title.trim()
    const html = revision?.html.trim()
    return {
      slug: first,
      title: title && !['about us', doc?.title.trim().toLowerCase()].includes(title.toLowerCase()) ? title : aboutHeadline,
      summary: revision?.summary.trim() || doc!.summary,
      html: html && html !== cleanHtml(doc?.html || '').trim() ? html : '',
      product: undefined,
      article: undefined,
    }
  }
  // Designed pages: the code carries the default copy; a CMS edit that differs from the imported text still wins.
  if (first === 'clients' || first === 'achievements' || first === 'testing' || first === 'certificates' || first === 'management' || first === 'gallery') {
    const title = revision?.title.trim()
    const summary = revision?.summary.trim()
    const html = revision?.html.trim()
    const legacySummary = (first === 'achievements' || first === 'testing' || first === 'gallery') && summary === pageCopy[first].summary
    return {
      slug: first,
      title: title && title !== doc?.title.trim() ? title : intros[first][0],
      summary: summary && summary !== doc?.summary.trim() && !legacySummary ? summary : intros[first][1],
      html: html && html !== cleanHtml(doc?.html || '').trim() ? html : '',
      product: undefined,
      article: undefined,
    }
  }
  // A CMS record still holding the unedited WordPress excerpt gives way to the written intro; staff edits still win.
  const imported = Boolean(intros[first]) && revision?.summary.trim() === doc?.summary.trim()
  const summary = (!imported && revision?.summary) || intros[first]?.[1] || doc!.summary
  return { slug:first, title:revision?.title || intros[first]?.[0] || doc!.title, summary:first === 'turnover' ? withTurnoverYears(summary) : summary, html:revision?.html || doc?.html || '', product:undefined, article:undefined }
}

export async function publicMetadata(segments: string[]): Promise<Metadata> {
  const d = await resolve(segments)
  const url = '/'+segments.join('/')+'/'
  const key = d.article ? 'article:' + d.article.slug : d.slug
  const listing = d.product && productSearch[d.product.slug]
  const title = d.product ? listing?.[0] ?? d.title : searchTitles[key] ?? d.title
  const images = d.product ? [productImage(d.product)] : d.article ? ['/media/'+articleImages[d.article.slug]] : d.slug === 'achievements' ? ['/media/plant.webp'] : [shareImage]
  const description = metaDescription(d.product ? listing?.[1] ?? d.summary : searchDescriptions[key] ?? d.summary)
  const preview = { title, description, url, images, siteName: company, locale: 'en_IN' }
  return {
    title, description, alternates: { canonical: url },
    openGraph: d.article ? { ...preview, type: 'article', publishedTime: d.article.date + '+05:30' } : { ...preview, type: 'website' },
    twitter: { card: 'summary_large_image', title, description, images },
  }
}

function Rich({ html }: { html: string }) { return <div className="rich" dangerouslySetInnerHTML={{ __html: html }}/> }
function ContactDetails() {
  return <div className="contact-info"><Kicker>Registered office & works</Kicker><h2>Find us in Dankuni.</h2><p>{address}</p><dl>
    <dt>Sales & marketing</dt><dd><a href="tel:+919990301351">+91 99903 01351</a><br/><a href="tel:+919062207003">+91 90622 07003</a></dd>
    <dt>Purchase</dt><dd><a href="tel:+919062207005">+91 90622 07005</a></dd>
    <dt>HR</dt><dd><a href="tel:+919062207010">+91 90622 07010</a></dd>
    <dt>Email</dt><dd><a href="mailto:info@pcicablesindustries.com">info@pcicablesindustries.com</a></dd>
  </dl><a className="text-link" href={'https://www.google.com/maps/search/?api=1&query='+encodeURIComponent(company+' '+address)}>View directions <Arrow diagonal/></a></div>
}
function Privacy() {
  return <div className="rich"><h2>Information you send us</h2><p>When you send an inquiry or application, PCI receives the information you enter, such as your name, email address, phone number, company and message. Our website also applies limited technical checks to help prevent abuse.</p><h2>How we use it</h2><p>We use your details to review and respond to your request and to follow up about your submission. Authorized PCI staff and service providers that run the site and deliver notifications may process this information.</p><h2>Website analytics</h2><p>Google Analytics is off by default. You can turn it on or off in the footer when available. With your permission, we measure page visits, approximate country, product views, catalogue clicks, phone and email clicks and successful quote requests. We exclude contact details and message text from analytics. Your choice does not affect your enquiry.</p><h2>Questions about your details</h2><p>Contact <a href="mailto:info@pcicablesindustries.com">info@pcicablesindustries.com</a> with questions or requests about your information. Please avoid including passwords, identity numbers or sensitive documents in these forms.</p></div>
}

export async function PublicPage({ segments, filters = {} }: { segments: string[]; filters?: Filters }) {
  const selected = typeof filters.product === 'string' ? filters.product : undefined
  const d = await resolve(segments)
  const url = siteUrl+'/'+segments.join('/')+'/'
  const breadcrumbs = { '@type':'BreadcrumbList', itemListElement:[
    {'@type':'ListItem',position:1,name:'Home',item:siteUrl+'/'},
    ...(d.product ? [{'@type':'ListItem',position:2,name:'Products',item:siteUrl+'/products/'}] : d.article ? [{'@type':'ListItem',position:2,name:'Blog',item:siteUrl+'/blog/'}] : []),
    ...(d.product ? [{'@type':'ListItem', position:3, name:families[d.product.family], item:siteUrl+'/'+d.product.family+'/'}] : []),
    {'@type':'ListItem',position:d.product?4:d.article?3:2,name:d.slug === 'achievements' ? 'Milestones' : d.slug === 'about-us' ? 'About us' : d.title,item:url},
  ] }
  if (d.slug === 'achievements') {
    return <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured(breadcrumbs) }} />
      <MilestoneStory title={d.title} intro={d.summary}>{d.html ? <Rich html={d.html} /> : null}</MilestoneStory>
    </>
  }
  if (d.slug === 'testing' || d.slug === 'certificates') {
    const Capability = d.slug === 'testing' ? TestingPage : CertificatesPage
    return <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured(breadcrumbs) }} />
      <Capability title={d.title} intro={d.summary}>{d.html ? <Rich html={d.html} /> : null}</Capability>
    </>
  }
  if (d.slug === 'gallery') {
    return <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured(breadcrumbs) }} />
      <PhotoGallery title={d.title} intro={d.summary}/>
      {d.html && <div className="wrap reading spaced"><Rich html={d.html}/></div>}
    </>
  }
  if (d.slug === 'management') {
    return <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured(breadcrumbs) }} />
      {/* The leadership comes from content/management.ts; the imported WordPress layout is not shown under it. */}
      <ManagementPage title={d.title} intro={d.summary}/>
    </>
  }
  if (d.slug === 'about-us') {
    return <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured(breadcrumbs) }} />
      <AboutPage title={d.title} intro={d.summary}>{d.html ? <Rich html={d.html} /> : null}</AboutPage>
    </>
  }
  const pci = { '@type': 'Organization', '@id': siteUrl + '/#organization', name: company, url: siteUrl + '/' }
  const schema = d.product ? {
    '@type': 'Product', '@id': url + '#product', name: d.title, description: d.summary,
    image: siteUrl + productImage(d.product), url, category: families[d.product.family],
    brand: { '@type': 'Brand', name: 'PCI Cables' }, manufacturer: pci,
  } : d.article ? {
    '@type': 'Article', headline: d.title, description: searchDescriptions['article:' + d.article.slug] ?? d.summary,
    datePublished: d.article.date + '+05:30', image: siteUrl + '/media/' + articleImages[d.article.slug],
    mainEntityOfPage: url, author: pci, publisher: pci, inLanguage: 'en-IN',
  } : null
  if (d.article?.slug === elecramaSlug) {
    return <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured(breadcrumbs) }}/>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured(schema!) }}/>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: videoSchema() }}/>
      <ElecramaStory title={d.title} intro={d.summary} date={d.article.date} image={'/media/' + articleImages[elecramaSlug]}>
        {d.html ? <Rich html={d.html}/> : null}
      </ElecramaStory>
    </>
  }
  if (d.article?.slug === ecoPantherSlug) {
    return <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured(breadcrumbs) }}/>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured(schema!) }}/>
      <EcoPantherStory title={d.title} intro={d.summary} date={d.article.date}>{d.html ? <Rich html={d.html}/> : null}</EcoPantherStory>
    </>
  }
  let body: React.ReactNode
  if (d.product) {
    return <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured(breadcrumbs) }} />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured(schema!) }} />
      <ProductDetail product={d.product} title={d.title} summary={d.summary}>{d.html ? <Rich html={d.html} /> : null}</ProductDetail>
    </>
  } else if (d.article) {
    body = <article className="reading"><div className="article-hero"><Picture src={'/media/'+articleImages[d.article.slug]} alt="" priority/></div><Rich html={d.html}/><TextLink href="/blog/">All stories</TextLink></article>
  } else if (d.slug==='products' || families[d.slug]) {
    // The range carries its own navigation (families, sets and the catalogue PDF).
    body = <ProductRange current={d.slug==='products' ? undefined : d.slug}/>
  } else if (['request-quote','contact-us','career','vendor-registration'].includes(d.slug)) {
    const kind = d.slug==='request-quote'?'quote':d.slug==='contact-us'?'contact':d.slug==='career'?'career':'vendor'
    body = <div className="split form-page">{kind==='contact' ? <ContactDetails/> : <div><Kicker>{kind==='quote'?'Sales':kind==='career'?'Human resources':'Procurement'}</Kicker><h2>{kind==='quote'?'Tell us about your requirement.':kind==='career'?'Introduce yourself.':'Tell us about your company.'}</h2><p>{d.summary}</p>{kind==='career' && <p>Send your résumé separately to <a href="mailto:hr@pcicablesindustries.com">hr@pcicablesindustries.com</a>.</p>}</div>}<Inquiry kind={kind} product={catalogue.some(p=>p.slug===selected)?selected:undefined}/></div>
  } else if (d.slug==='press-releases') {
    // The interviews come from components/press-coverage.tsx; the imported WordPress layout is not shown.
    body = <PressCoverage/>
  } else if (d.slug==='privacy') {
    body = <Privacy/>
  } else if (d.slug==='turnover') {
    body = <Turnover/>
  } else if (d.slug==='clients') {
    body = <ClientDirectory filters={filters}>{d.html ? <Rich html={d.html} /> : null}</ClientDirectory>
  } else if (d.slug==='blog') {
    body = <><script type="application/ld+json" dangerouslySetInnerHTML={{ __html: videoSchema() }}/><BlogPage/></>
  } else {
    body = <div className="reading"><Rich html={d.html}/></div>
  }
  const image = !d.product && !d.article && pagePhotos[d.slug]
  return <><script type="application/ld+json" dangerouslySetInnerHTML={{__html:structured(breadcrumbs)}}/>{schema && <script type="application/ld+json" dangerouslySetInnerHTML={{__html:structured(schema)}}/>}<PageHead label={d.product?'Products':d.article?'Updates':d.title} title={d.title} intro={d.summary} image={image ? '/media/'+image : undefined}/><div className={d.slug === 'clients' || d.slug === 'products' || families[d.slug] ? 'wrap' : 'section wrap'}>{body}</div></>
}
