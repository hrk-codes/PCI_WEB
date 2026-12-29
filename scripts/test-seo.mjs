// SEO readiness check for every public page. Run it on your local copy, a production build or the live site:
//   node scripts/test-seo.mjs [base URL] [--production]
//   pnpm test:seo -- https://pcicablesindustries.com --production
// --production also requires that search engines are allowed in (robots.txt, no noindex) and that every URL in the
// sitemap uses HTTPS on the site's own domain. Without it, a site that hides itself (the local default) passes
// with a note instead. Exits with code 1 if any check fails.
import { readFile } from 'node:fs/promises'
import { load } from 'cheerio'
import sharp from 'sharp'

const args = process.argv.slice(2)
const production = args.includes('--production')
const base = (args.find(a => /^https?:\/\//.test(a)) || process.env.PCI_SMOKE_URL || 'http://127.0.0.1:3000').replace(/\/$/, '')
// A release rehearsal checks the real public URLs but only requests the isolated server.
const rehearsal = base === 'http://127.0.0.1:3100' && process.env.PCI_TEST_PUBLIC_BUILD === '1'
const origin = rehearsal ? 'https://pcicablesindustries.com' : base
const fetchPath = (path, options = {}) => {
  const target = new URL(path, base)
  const url = new URL(base)
  url.pathname = target.pathname
  url.search = target.search
  return fetch(url, { signal: AbortSignal.timeout(35000), redirect: 'manual', ...options })
}
const products = JSON.parse(await readFile('content/catalogue.json','utf8'))
const productPaths = new Set(products.map(p=>'/products/'+p.slug+'/'))
const docs = JSON.parse(await readFile('content/wordpress.json','utf8'))
const expected = new Set(['/', '/privacy/', '/request-quote/',
  ...products.map(p=>'/products/'+p.slug+'/'),
  ...docs.filter(d=>!['news','epc'].includes(d.slug)).map(d=>(d.kind==='article'?'/blog/':'/')+d.slug+'/')])
const results = []
const notes = []
function check(name, ok, detail = '') { results.push({ name, ok: Boolean(ok), detail }) }

// robots.txt and sitemap
const robotsResponse = await fetchPath('/robots.txt')
const robots = await robotsResponse.text()
check('robots.txt is served',robotsResponse.ok && /User-agent:\s*\*/i.test(robots))
const blocked = /Disallow:\s*\/\s*$/m.test(robots) && !/Allow:\s*\/\s*$/m.test(robots)
if (production) check('robots.txt lets search engines in', !blocked, blocked ? 'robots.txt says "Disallow: /" (set SITE_INDEXABLE=true)' : '')
else if (blocked) notes.push('Search engines are blocked (robots.txt "Disallow: /", pages noindex). That is right for a local or staging copy; production must set SITE_INDEXABLE=true.')
if (!blocked) {
  check('robots.txt points to the sitemap', production ? robots.includes('Sitemap: '+origin+'/sitemap.xml') : /Sitemap:\s*\S+\/sitemap\.xml/i.test(robots))
  check('robots.txt keeps /admin/ and /api/ out', /Disallow:\s*\/admin\//.test(robots) && /Disallow:\s*\/api\//.test(robots))
}
const sitemapResponse = await fetchPath('/sitemap.xml')
const sitemap = await sitemapResponse.text()
check('sitemap.xml is served', sitemapResponse.status === 200)
const entries = [...sitemap.matchAll(/<url>([\s\S]*?)<\/url>/g)].map(m => ({ loc: m[1].match(/<loc>(.*?)<\/loc>/)?.[1] ?? '', lastmod: m[1].match(/<lastmod>(.*?)<\/lastmod>/)?.[1] }))
check('sitemap lists pages', entries.length > 0, `${entries.length} URLs`)
check('optional sitemap dates are valid and not in the future', entries.every(e => e.lastmod === undefined || Date.parse(e.lastmod) <= Date.now()))
const paths = entries.map(e=>new URL(e.loc).pathname)
check('sitemap matches all public pages exactly once',new Set(paths).size===expected.size && entries.length===expected.size && paths.every(p=>expected.has(p)))
if (production) {
  check('all sitemap URLs match the public HTTPS domain',origin.startsWith('https://') && entries.every((e,i)=>e.loc===origin+paths[i]))
}
if (base === 'http://127.0.0.1:3100') check('build matches the expected indexing mode',blocked===!production)

// Every page
const titles = new Map(), descriptions = new Map(), images = new Set()
let organisationLogo = null
for (const { loc } of entries) {
  const path = new URL(loc).pathname
  const response = await fetchPath(path)
  const label = path
  if (response.status !== 200) { check(`${label} loads`, false, `status ${response.status}`); continue }
  const $ = load(await response.text())
  const problems = []
  const title = $('title').first().text().trim()
  const description = $('meta[name="description"]').attr('content')?.trim() ?? ''
  const canonical = $('link[rel="canonical"]').attr('href') ?? ''
  const robotsMeta = $('meta[name="robots"]').attr('content') ?? ''
  if (!title) problems.push('no title'); else if (title.length > 65) problems.push(`title ${title.length} characters (keep to 65)`)
  if (description.length < 70 || description.length > 160) problems.push(`description ${description.length} characters (aim for 70–160)`)
  if (!canonical) problems.push('no canonical link')
  else if (new URL(canonical, base).pathname !== path) problems.push(`canonical points to ${canonical}`)
  else if (production && canonical !== loc) problems.push('canonical does not match sitemap')
  if ($('link[rel=canonical]').length !== 1 || $('meta[property="og:url"]').attr('content') !== canonical) problems.push('preferred or share URL mismatch')
  for (const property of ['og:title', 'og:description', 'og:image']) if (!$(`meta[property="${property}"]`).attr('content')) problems.push(`no ${property}`)
  if (!$('meta[name="twitter:card"]').attr('content')) problems.push('no twitter:card')
  const ogImage = $('meta[property="og:image"]').attr('content')
  if (ogImage) images.add(ogImage)
  if (production && ogImage && new URL(ogImage,base).origin !== origin) problems.push('unexpected share image domain')
  const h1 = $('h1').length
  if (h1 !== 1) problems.push(`${h1} h1 headings (want 1)`)
  if (!$('html').attr('lang')) problems.push('no lang attribute')
  const missingAlt = $('img:not([alt])').length
  if (missingAlt) problems.push(`${missingAlt} images without alt text`)
  const scripts = $('script[type="application/ld+json"]').toArray()
  if (!scripts.length) problems.push('no structured data')
  const types = {}
  for (const s of scripts) {
    try {
      const data = JSON.parse($(s).text())
      types[data['@type']] = data
      if (data['@type'] === 'Organization') organisationLogo = data.logo
    } catch { problems.push('structured data is not valid JSON') }
  }
  const crumbs = types.BreadcrumbList?.itemListElement
  if(path==='/') {
    const org=types.Organization
    if(org?.telephone!=='+919990301351' || org?.contactPoint?.[1]?.telephone!=='+919062207003' || org?.address?.addressLocality!=='Dankuni' || org?.url!==canonical) problems.push('business details')
    if(production && org?.logo!==origin+'/media/brand/pci-logo-512.png') problems.push('company logo URL')
  } else if(crumbs?.at(-1)?.item!==canonical || !crumbs?.every((c,i)=>c.position===i+1 && c.name && expected.has(new URL(c.item).pathname))) problems.push('breadcrumbs')
  if(productPaths.has(path)) {
    const product=products.find(p=>path==='/products/'+p.slug+'/')
    if(crumbs?.length!==4 || !crumbs[2].item.endsWith('/'+product?.family+'/') || types.Product?.url!==canonical ||
      types.Product?.manufacturer?.['@id']!==new URL('/#organization',canonical).href || types.Product?.image!==ogImage ||
      !types.Product?.category || types.Product?.brand?.name!=='PCI Cables') problems.push('product and family data')
  }
  if(path!=='/blog/' && path.startsWith('/blog/') && (types.Article?.mainEntityOfPage!==canonical || !types.Article?.publisher?.name ||
    !Date.parse(types.Article?.datePublished) || types.Article?.image!==ogImage)) problems.push('article details')
  const header = response.headers.get('x-robots-tag') || ''
  const noindex = /noindex|\bnone\b/i.test(robotsMeta+' '+header)
  if (blocked && (!/noindex/i.test(robotsMeta) || !/noindex/i.test(header))) problems.push('preview lacks HTML or header indexing block')
  if (production && noindex) problems.push('page is marked noindex')
  if (!production && !blocked && noindex) problems.push('page is marked noindex while the site allows search engines')
  ;(titles.get(title) ?? titles.set(title, []).get(title)).push(path)
  ;(descriptions.get(description) ?? descriptions.set(description, []).get(description)).push(path)
  check(`${label}`, problems.length === 0, problems.join('; '))
}
const dupTitles = [...titles].filter(([, p]) => p.length > 1), dupDescriptions = [...descriptions].filter(([, p]) => p.length > 1)
check('page titles are unique', !dupTitles.length, dupTitles.map(([t, p]) => `"${t}" on ${p.join(', ')}`).join('; '))
check('meta descriptions are unique', !dupDescriptions.length, dupDescriptions.map(([, p]) => p.join(', ')).join('; '))

// Share images and the organisation logo
for (const src of images) {
  const response = await fetchPath(src)
  const ok = response.status === 200
  let detail = ok ? '' : `status ${response.status}`
  if (ok) { const m = await sharp(Buffer.from(await response.arrayBuffer())).metadata(); if (m.width < 600) detail = `${m.width}×${m.height} is small for link previews` }
  check(`share image ${new URL(src, base).pathname} works`, ok && !detail, detail)
}
check('homepage has Organization structured data with a logo', organisationLogo)
if (organisationLogo) {
  const response = await fetchPath(organisationLogo)
  const m = response.status === 200 ? await sharp(Buffer.from(await response.arrayBuffer())).metadata() : null
  check('Organization logo is at least 112 × 112 px', m && m.width >= 112 && m.height >= 112, m ? `${m.width}×${m.height}` : `status ${response.status}`)
}

// Pages that must stay out of search, missing pages, and old addresses
for (const path of ['/hero-film/', '/animation-preview/', '/conductor-render/']) {
  const response = await fetchPath(path)
  const html = response.status === 200 ? await response.text() : ''
  check(`${path} stays out of search`, response.status !== 200 || /<meta name="robots" content="[^"]*noindex/.test(html))
}
for(const path of ['/request-quote/?product=acsr','/clients/?state=West+Bengal']) {
  const r=await fetchPath(path)
  const preferred=load(await r.text())('link[rel=canonical]').attr('href')
  check(path+' uses clean URL',r.ok && preferred && (production ? preferred===origin+path.split('?')[0] : preferred.endsWith(path.split('?')[0])))
}
for (const path of ['/api/inquiries/', '/admin/login/']) {
  const res=await fetchPath(path)
  check(path+' excluded by header', /noindex/i.test(res.headers.get('x-robots-tag')||''))
}
check('unknown pages return 404', (await fetchPath('/this-page-does-not-exist/')).status === 404)
const redirects = JSON.parse(await readFile('content/redirects.json', 'utf8'))
const legacy = Object.entries(redirects)
let redirectFailures = []
for (const [from, to] of legacy) {
  const response = await fetchPath(from)
  const destination = new URL(response.headers.get('location') ?? '', base)
  if (![301, 308].includes(response.status) || ![origin,base].includes(destination.origin) || destination.pathname !== to ||
    (await fetchPath(to,{method:'HEAD'})).status !== 200) redirectFailures.push(from)
}
check('old WordPress addresses redirect permanently', !redirectFailures.length, redirectFailures.length ? `${redirectFailures.length} failing, e.g. ${redirectFailures[0]}` : `${legacy.length} redirects`)

// Report
const failed = results.filter(r => !r.ok)
console.log(`\nSEO check · ${base}${production ? ' · production rules' : ''}\n`)
for (const r of results) console.log(`${r.ok ? '✓' : '✗'} ${r.name}${r.detail ? ` · ${r.detail}` : ''}`)
for (const n of notes) console.log(`\nNote: ${n}`)
console.log(`\n${results.length - failed.length} of ${results.length} checks passed.`)
if (failed.length) process.exit(1)
