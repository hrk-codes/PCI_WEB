import type { Metadata } from 'next'
import { Kicker, SalesPhoneLinks, TextLink } from '@/components/site'
import { FactoryAlbum } from '@/components/factory-album'
import { HeroFilm } from '@/components/hero'
import { ClientShowcase } from '@/components/client-showcase'
import { Inquiry } from '@/components/inquiry'
import { Updates } from '@/components/catalogue'
import { ConductorLine } from '@/components/conductor-line'
import { Ambient } from '@/components/ambient'
import { AboutCable } from '@/components/about-cable'
import { Reach } from '@/components/reach'
import { ProductFilm } from '@/components/product-film'
import { catalogue, company, edited, shareImage, siteUrl, structured } from '@/lib/content'

// Prerendered and served ready-made; CMS edits refresh it at once (site-content hook in payload.config.ts).
export const revalidate = 3600
export const metadata: Metadata = { alternates: { canonical: '/' }, openGraph: { url: '/', siteName: company, locale: 'en_IN', type: 'website', images: [shareImage] } }

export default async function Home() {
  const homeCopy = await edited('home')
  const organization = {
    '@type': 'Organization', '@id': siteUrl + '/#organization', name: company, alternateName: 'PCI Cables',
    url: siteUrl + '/', logo: siteUrl + '/media/brand/pci-logo-512.png', image: siteUrl + shareImage.url,
    foundingDate: '2013', email: 'info@pcicablesindustries.com', telephone: '+919990301351',
    contactPoint: ['+919990301351', '+919062207003'].map(telephone => ({
      '@type': 'ContactPoint', contactType: 'sales', telephone, email: 'info@pcicablesindustries.com',
    })),
    address: {
      '@type': 'PostalAddress', streetAddress: 'Om Complex, Monber Sastitala, Benaras Road, P.O. Mrigola',
      addressLocality: 'Dankuni', addressRegion: 'West Bengal', postalCode: '712311', addressCountry: 'IN',
    },
  }
  return <>
    <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: structured(organization) }}/>
    <HeroFilm copy={homeCopy}/>
    <AboutCable/>
    <section className="section soft ambient-host"><Ambient/><div className="wrap"><div className="section-top"><div><Kicker>Product spotlight</Kicker><h2>Featured products.</h2></div><TextLink href="/products/">Full catalogue</TextLink></div><ConductorLine/></div></section>
    <Reach/>
    <ProductFilm productCount={catalogue.length}/>
    <section className="section soft ambient-host"><Ambient/><div className="wrap center"><Kicker>PCI at a glance</Kicker><h2>Built on steady progress.</h2><div className="stats">{[['2013','Our journey began'],[catalogue.length,'Products in the catalogue'],[3,'Core product families'],[2,'First export milestones in 2022']].map(([n,label])=><div key={label}><strong>{n}</strong><span>{label}</span></div>)}</div></div></section>
    <section className="section wrap center" aria-labelledby="home-clients-heading"><Kicker>Where our work connects</Kicker><h2 id="home-clients-heading">Our clients and partners.</h2><ClientShowcase/><div className="action"><TextLink href="/clients/">Explore our clients</TextLink></div></section>
    <section className="section reach" id="inside-pci" aria-labelledby="inside-pci-heading">
      <div className="wrap split">
        <div>
          <Kicker>Inside PCI</Kicker>
          <h2 id="inside-pci-heading">See the work behind every connection.</h2>
          <p>Take a look inside our facilities and see our team at work.</p>
          <TextLink href="/gallery/">Explore the gallery</TextLink>
        </div>
        <FactoryAlbum/>
      </div>
    </section>
    <section className="section wrap"><div className="section-top"><div><Kicker>Latest updates</Kicker><h2>News from PCI.</h2></div><TextLink href="/blog/">All updates</TextLink></div><Updates/></section>
    <section className="quote-band" id="quote"><div className="wrap split"><div><Kicker>Start a conversation</Kicker><h2>Have a cable or conductor requirement?</h2><p>Tell us what you need and our sales team will follow up.</p><a href="mailto:info@pcicablesindustries.com">info@pcicablesindustries.com</a><SalesPhoneLinks/></div><Inquiry/></div></section>
  </>
}
