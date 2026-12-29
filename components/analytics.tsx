'use client'

import { useEffect, useState } from 'react'
import Script from 'next/script'
import { usePathname } from 'next/navigation'

type AnalyticsWindow = Window & { dataLayer?: unknown[]; gtag?: (...args: unknown[]) => void }
const key = 'pci-analytics-choice'

function stopAnalytics(id: string) {
  // Stop the active tag before the reload clears its listeners and queued commands.
  Object.assign(window, { ['ga-disable-' + id]: true })
  window.location.reload()
}

// Send only public paths, never the query string, form fields or link destinations.
function publicPage() {
  const path = location.pathname
  if (!document.querySelector('link[rel="canonical"]')) return
  if (!/^\/(?:[a-z0-9-]+\/){0,2}$/.test(path)) return
  const product = path.match(/^\/products\/([a-z0-9-]+)\/$/)?.[1]
  return {
    page_location: location.origin + path, page_path: path,
    page_referrer: document.referrer && /^https?:/.test(document.referrer) ? new URL(document.referrer).origin + '/' : '',
    ...(product ? { product_slug: product } : {}),
  }
}

export function AnalyticsPreference({ id }: { id: string }) {
  const pathname = usePathname()
  const [enabled, setEnabled] = useState(false)
  useEffect(() => {
    try { setEnabled(localStorage.getItem(key) === 'yes') } catch { /* No stored consent. */ }
    const sync = (e: StorageEvent) => {
      if (e.key !== key && e.key !== null) return
      if (e.newValue === 'yes') setEnabled(true)
      else if ((window as AnalyticsWindow).gtag) stopAnalytics(id)
      else setEnabled(false)
    }
    window.addEventListener('storage', sync)
    return () => window.removeEventListener('storage', sync)
  }, [id])

  useEffect(() => {
    if (!enabled) return
    const page = publicPage()
    if (!page) return
    const w = window as AnalyticsWindow
    if (!w.gtag) {
      w.dataLayer = w.dataLayer || []
      w.gtag = function () { w.dataLayer!.push(arguments) }
      w.gtag('js', new Date())
      w.gtag('config', id, {
        send_page_view: false, page_location: page.page_location, page_referrer: page.page_referrer,
        allow_google_signals: false, allow_ad_personalization_signals: false,
      })
    }
    // Page views include product_slug on product routes and double as product views.
    w.gtag('event', 'page_view', page)
    const onLink = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest('a') : null
      if (!link) return
      if (link.protocol === 'tel:') w.gtag?.('event', 'phone_click', page)
      else if (link.protocol === 'mailto:' || link.hostname === 'mail.google.com') w.gtag?.('event', 'email_click', page)
      else if (link.origin === location.origin && link.pathname === '/media/catalogue.pdf') {
        w.gtag?.('event', 'catalogue_click', page)
      }
    }
    const onQuote = (event: Event) => {
      const product = (event as CustomEvent<string | undefined>).detail
      w.gtag?.('event', 'generate_lead', { ...page, ...(product ? { product_slug: product } : {}) })
    }
    document.addEventListener('click', onLink, true)
    window.addEventListener('pci:quote-saved', onQuote)
    return () => {
      document.removeEventListener('click', onLink, true)
      window.removeEventListener('pci:quote-saved', onQuote)
    }
  }, [pathname, enabled, id])

  function toggle() {
    const next = !enabled
    try { localStorage.setItem(key, next ? 'yes' : 'no') } catch { /* Allow a session-only choice. */ }
    setEnabled(next)
    if (!next) stopAnalytics(id)
  }

  return <>
    <button type="button" className="analytics-preference" aria-pressed={enabled} onClick={toggle}>Analytics {enabled?'on':'off'}</button>
    {enabled && <Script src={'https://www.googletagmanager.com/gtag/js?id='+id} strategy="afterInteractive"/>}
  </>
}
