// Capture the isolated production test server, never a live customer inbox.
import { mkdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { chromium } from 'playwright-core'
import { load } from 'cheerio'
import assert from 'node:assert/strict'

const out = process.env.PCI_SEO_CAPTURE
const base = process.env.PCI_BROWSER_URL
assert.equal(base, 'http://127.0.0.1:3100')
await mkdir(out, {recursive:true})
const save = (name, data) => writeFile(join(out,name+'.json'), JSON.stringify(data,null,2))
const xml = await (await fetch(base+'/sitemap.xml')).text()
const pages = []
for (const [,url] of xml.matchAll(/<loc>(.*?)<\/loc>/g)) {
  const path = new URL(url).pathname
  const res = await fetch(base+path,{redirect:'manual'})
  const $ = load(await res.text())
  const schema = $('script[type="application/ld+json"]').toArray().map(el=>JSON.parse($(el).text()))
  pages.push({path,status:res.status,title:$('title').text(),description:$('meta[name=description]').attr('content'),
    heading:$('h1').text(),canonical:$('link[rel=canonical]').attr('href'),robots:$('meta[name=robots]').attr('content'),
    header:res.headers.get('x-robots-tag'),schema:schema.map(s=>s['@type']),phone:schema.find(s=>s['@type']==='Organization')?.telephone})
}
await save('pages',pages)
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || (process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined)})
const results = []
try {
  for (const [width,height] of [[390,844],[1366,768],[1920,1080]]) {
    const page = await browser.newPage({viewport:{width,height}, reducedMotion:'reduce'})
    page.setDefaultTimeout(12000)
    await page.addInitScript(()=>{
      window.lastPaint = 0
      window.layoutShift = 0
      new PerformanceObserver(list=>{for (const entry of list.getEntries()) window.lastPaint=entry.startTime}).observe({type:'largest-contentful-paint', buffered:true})
      new PerformanceObserver(list=>{for (const entry of list.getEntries()) if(!entry.hadRecentInput) window.layoutShift+=entry.value}).observe({type:'layout-shift', buffered:true})
    })
    for (const [name,path] of Object.entries({home:'/',products:'/products/',acsr:'/products/acsr/',gallery:'/gallery/',quote:'/request-quote/?product=acsr',reach:'/'})) {
      await page.goto(base+path,{waitUntil:'load',timeout:45000})
      if (name==='reach') await page.locator('section.reach').first().evaluate(el=>el.scrollIntoView({behavior:'instant',block:'center'}))
      await page.waitForTimeout(1000)
      await page.evaluate(()=>Promise.all([...document.images].filter(el=>el.getBoundingClientRect().top<innerHeight && el.getBoundingClientRect().bottom>0).map(el=>el.decode().catch(()=>{}))))
      await page.screenshot({path:join(out,name+'-'+width+'.png'),animations:'disabled'})
      const stats = await page.evaluate(()=>({
        overflow:document.documentElement.scrollWidth>innerWidth,
        paint:Math.round(window.lastPaint),shift:+window.layoutShift.toFixed(4),
        boxes:[...document.querySelectorAll('header.site-head,main h1,main section,main form')].map(el=>{const {x,y,width,height}=el.getBoundingClientRect();return [x,y,width,height].map(Math.round)}),
        bytes:performance.getEntriesByType('resource').reduce((sum,r)=>sum+r.transferSize,0)
      }))
      results.push({name,width,...stats})
    }
    await page.close()
    console.log('Captured',width)
  }
  await save('screens',results)
} finally {await browser.close()}
