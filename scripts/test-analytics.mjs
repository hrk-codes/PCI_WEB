// Isolated browser test. Neither the Google script nor an analytics request leaves the machine.
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { chromium } from 'playwright-core'
assert.equal(process.env.PCI_BROWSER_URL,'http://127.0.0.1:3100')
// Next normalises the loopback request origin to localhost for same-origin validation.
const base = 'http://localhost:3100'
assert.match(process.env.SQLITE_URL,/^file:\.data\/qa-[a-f0-9]+\.sqlite$/)
const db = new DatabaseSync(process.env.SQLITE_URL.slice(5),{readOnly:true})
const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || (process.platform==='win32'?'C:/Program Files/Google/Chrome/Application/chrome.exe':undefined)})
try {
  const page = await browser.newPage({reducedMotion:'reduce'})
  page.setDefaultTimeout(12000)
  let loads = 0
  await page.route('**/*',route=>{
    const url = new URL(route.request().url())
    if(url.origin===base) return route.continue()
    if(url.hostname==='www.googletagmanager.com') {
      loads++
      return route.fulfill({contentType:'application/javascript',body:'/* test receiver */'})
    }
    return route.abort()
  })
  const events = () => page.evaluate(()=>(window.dataLayer||[]).map(a=>Array.from(a)).filter(a=>a[0]==='event'))
  const control = page.locator('.analytics-preference')
  const form = page.locator('form.inquiry-form')
  async function quote(label,tracking) {
    const email = label+'@example.test'
    const find = () => db.prepare('SELECT product, source, email_status FROM inquiries WHERE email=?').all(email)
    const submit = async (status)=>{
      const result=page.waitForResponse(r=>r.url()===base+'/api/inquiries/' && r.request().method()==='POST')
      await form.locator('[type=submit]').click()
      assert.equal((await result).status(),status)
      await form.locator(status===201?'.form-result.done':'.form-result.error').waitFor()
    }
    await form.locator('[name=name]').fill('Private tester')
    await form.locator('[name=email]').fill(email)
    await form.locator('[name=phone]').fill('invalid')
    await form.locator('[name=message]').fill('Private quote request')
    await form.locator('[name=consent]').check()
    await submit(400)
    assert.equal(find().length,0)
    assert.equal((await events()).filter(e=>e[1]==='generate_lead').length,0)
    await form.locator('[name=phone]').fill('+91 1234567890')
    await submit(201)
    const records=find()
    assert.equal(records.length,1)
    assert.equal(records[0].source,new URL(page.url()).pathname)
    assert.equal(records[0].product,'acsr')
    assert.equal(records[0].email_status,'failed','simulated mail outage leaves a saved quote')
    const leads=(await events()).filter(e=>e[1]==='generate_lead')
    assert.equal(leads.length,Number(tracking))
    if(tracking) assert.equal(leads[0][2].product_slug,'acsr')
    console.log(label, '1 saved,',leads.length,'lead event(s), rejected form excluded')
  }
  await page.goto(base+'/request-quote/?product=acsr&secret=private#private')
  await control.waitFor()
  assert.equal(await form.locator('select').inputValue(),'acsr')
  await quote('before-opt-in',false)
  assert.equal(loads,0)
  await page.goto(base+'/products/acsr/?secret=private#private',{referer:'https://example.test/private?id=private'})
  await page.locator('#product-specifications').waitFor()
  const size=()=>page.locator('footer').evaluate(el=>el.offsetHeight)
  const height=await size()
  const loaded=page.waitForRequest('**/gtag/js*')
  await control.click()
  await loaded
  assert.equal(await size(),height)
  await page.evaluate(()=>{
    for(const selector of ['a[href^="tel:"]','a[href*="mail.google.com"]','a[href="/media/catalogue.pdf"]']){
      const link=document.querySelector(selector)
      link.addEventListener('click',e=>e.preventDefault(),{once:true})
      link.click()
    }
  })
  assert.deepEqual((await events()).map(e=>e[1]),['page_view','phone_click','email_click','catalogue_click'])
  assert.equal((await events())[0][2].product_slug,'acsr')
  await page.locator('a[href="/request-quote/?product=acsr"]').first().click()
  await form.waitFor()
  assert.equal(await form.locator('select').inputValue(),'acsr')
  await quote('product-opt-in',true)
  assert.deepEqual((await events()).map(e=>e[1]),['page_view','phone_click','email_click','catalogue_click','page_view','generate_lead'])
  const commands = await page.evaluate(()=>window.dataLayer.map(a=>Array.from(a)))
  assert.equal(commands.find(a=>a[0]==='config')[2].send_page_view,false)
  assert.doesNotMatch(JSON.stringify(commands),/private|example\.test\/private|@|1234567890|\?|#/i)
  await page.goto(base+'/')
  await page.waitForFunction(()=>window.dataLayer?.length>=3)
  await form.locator('select').selectOption('acsr')
  await quote('home-opt-in',true)
  const total=loads
  await Promise.all([page.waitForEvent('load'),control.click()])
  await control.waitFor()
  await form.locator('select').selectOption('acsr')
  await quote('withdrawn',false)
  assert.equal(loads,total)
  assert.deepEqual(await events(),[])
  console.log('Consent, navigation, catalogue, email, calls, quote persistence, mail outage and data exclusions passed.')
} finally {db.close();await browser.close()}
