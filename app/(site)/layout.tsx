import type { Metadata } from 'next'
import { Header, Footer } from '@/components/site'
import { QuickInfo } from '@/components/quick-info'
import { FloatingScrollbar } from '@/components/floating-scrollbar'
import { company, indexable, shareImage, siteUrl } from '@/lib/content'
import './site.css'

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: { default: 'PCI Cables | Cable & Conductor Manufacturer in India', template: '%s | PCI Cables' },
  description: 'PCI Cables manufactures overhead conductors, power cables and earth wire in Dankuni, West Bengal for Indian utilities and international power projects.',
  robots: { index: indexable, follow: indexable },
  openGraph: { siteName: company, locale: 'en_IN', type: 'website', images: [shareImage] },
  twitter: { card: 'summary_large_image', images: [shareImage.url] },
  verification: { google: process.env.GOOGLE_SITE_VERIFICATION },
}
export default function Layout({ children }: { children: React.ReactNode }) {
  // Browser extensions such as Grammarly add attributes to <body> before React starts. Only attributes of this one tag are
  // excused; mismatches anywhere inside the page are still reported.
  return <html lang="en-IN" data-scroll-behavior="smooth"><body suppressHydrationWarning><a className="skip" href="#main">Skip to content</a><Header/><main id="main">{children}</main><Footer/><QuickInfo/><FloatingScrollbar/></body></html>
}
