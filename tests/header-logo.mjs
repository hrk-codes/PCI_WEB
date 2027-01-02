// Checks the animated header logo: the prepared picture plays over the vector mark, and the vector stays when motion is
// off, when visitors save data, and without JavaScript.
import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

const base = process.env.PCI_BROWSER_URL || 'http://127.0.0.1:3000'
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe'})
const errors = []
async function open(options = {}) {
  const page = await browser.newPage({viewport:{width:1440, height:950}, ...options})
  page.on('pageerror', e => errors.push(e.message))
  await page.goto(base + '/privacy/', {waitUntil:'load'})
  return page
}
const vector = page => page.locator('.site-head .brand-mark-live>img').first()
const shown = image => image.evaluate(el => el.complete && el.naturalWidth > 0 && getComputedStyle(el).opacity === '1')
try {
  const page = await open()
  const mark = page.locator('.site-head .brand-mark-live')
  await page.locator('.site-head .brand-mark-live[data-drawing=yes]').waitFor({timeout:30000})
  // The vector fades out, so it cannot cover the drawing.
  await page.waitForFunction(() => getComputedStyle(document.querySelector('.site-head .brand-mark-live>img')).opacity === '0')
  const first = await mark.screenshot()
  let changed = false
  for (let i = 0; i < 6 && !changed; i++) { await page.waitForTimeout(500); changed = !first.equals(await mark.screenshot()) }
  assert.ok(changed, 'The cables draw the mark')
  assert.equal(await page.locator('.site-head canvas').count(), 0, 'The header runs no 3D of its own')
  const bounds = await page.locator('.site-head .brand').boundingBox()
  assert.ok(bounds.width < 250 && bounds.height <= 54, 'The mark fits within the header')
  await page.evaluate(() => { document.documentElement.dataset.pciMotion = 'paused' })
  await page.locator('.header-logo-drawing').waitFor({state:'detached'})
  await page.waitForTimeout(300)
  assert.ok(await shown(vector(page)), 'The saved motion pause shows the still mark')
  await page.evaluate(() => { delete document.documentElement.dataset.pciMotion })
  await page.locator('.site-head .brand-mark-live[data-drawing=yes]').waitFor()
  await page.close()

  const reduced = await open({reducedMotion:'reduce', viewport:{width:390, height:844}})
  await reduced.waitForTimeout(1500)
  assert.equal(await reduced.locator('.header-logo-drawing').count(), 0, 'Reduced motion never downloads the drawing')
  assert.ok(await shown(vector(reduced)))
  assert.ok(await reduced.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await reduced.close()

  const plain = await open({javaScriptEnabled:false})
  assert.ok(await shown(vector(plain)), 'The mark shows without JavaScript')
  await plain.close()
  assert.deepEqual(errors, [])
  console.log('Header logo passed: drawing plays, pause and resume, reduced motion, mobile and no-JavaScript.')
} finally { await browser.close() }
