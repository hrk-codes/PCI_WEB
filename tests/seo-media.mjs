// Optional local rehearsal. Keep media and animation checks separate from the reduced-motion reference captures.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'
const base=process.env.PCI_BROWSER_URL
assert.equal(base,'http://127.0.0.1:3100')
for (const name of ['landscape','portrait']) {
  for (const ext of ['.mp4','.webm','-start.webp']) {
    const res=await fetch(base+'/media/pci-hero-film-'+name+'-v8'+ext,{method:'HEAD'})
    assert.equal(res.status,200)
    assert.match(res.headers.get('cache-control'),/immutable/)
  }
}
const browser=await chromium.launch({args:['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'], executablePath:process.env.CHROME_PATH || (process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined)})
try {
  const page=await browser.newPage({viewport:{width:1366,height:768}})
  page.setDefaultTimeout(20000)
  await page.goto(base)
  await page.waitForFunction(()=>document.querySelector('.hero-film-video').currentTime>0)
  await page.locator('.brand-mark-live[data-drawing=yes]').first().waitFor()
  async function changes(selector){
    const target=page.locator(selector).first()
    await target.waitFor()
    const initial=await target.screenshot()
    await page.waitForTimeout(1200)
    assert.ok(!initial.equals(await target.screenshot()),selector+' should animate')
  }
  await changes('.brand-mark-live')
  await page.locator('.about-cable').evaluate(el=>window.scrollTo({top:el.offsetTop-105+(el.offsetHeight-innerHeight)*.55,behavior:'instant'}))
  // Live once scrolling has rested; the current then runs through the cables.
  await page.locator('.cable-webgl canvas[data-pulse=running]').first().waitFor()
  await changes('.cable-webgl')
  await page.goto(base+'/products/acsr/')
  await page.getByRole('button',{name:'Rotate product right'}).click()
  await page.getByRole('group',{name:/3D construction/}).press('Home')
  await page.goto(base+'/gallery/')
  await page.getByRole('group',{name:'Filter photos'}).getByText(/Production/).first().click()
  await page.locator('a[href*="drum-winding.webp"]').first().click()
  await page.locator('dialog[open]').waitFor()
  await page.keyboard.press('Escape')
  await page.close()
  console.log('Versioned film cache, playback, animated logo, changing cable frames, 3D controls and gallery passed.')
  const mobile=await browser.newPage({viewport:{width:390,height:844},isMobile:true,reducedMotion:'reduce'})
  const session=await mobile.context().newCDPSession(mobile)
  await session.send('Network.enable')
  await session.send('Network.emulateNetworkConditions',{offline:false,latency:100,downloadThroughput:500000,uploadThroughput:125000})
  for(const visit of ['cold','repeat']){
    await mobile.goto(base,{waitUntil:'domcontentloaded',timeout:60000})
    await mobile.locator('.hero-film-poster').evaluate(el=>el.decode())
    const stats=await mobile.evaluate(()=>{
      const img=document.querySelector('.hero-film-poster')
      const entry=performance.getEntriesByName(img.currentSrc)[0]
      return {posterMs:Math.round(entry.responseEnd),posterBytes:entry.transferSize,width:img.naturalWidth,overflow:document.documentElement.scrollWidth>innerWidth}
    })
    assert.ok(stats.width>0 && !stats.overflow)
    console.log(visit,stats)
    await mobile.waitForTimeout(1200)
  }
} finally {await browser.close()}
