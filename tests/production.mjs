import { spawn } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { once } from 'node:events'
import { mkdir, rm } from 'node:fs/promises'
import { setTimeout } from 'node:timers/promises'
const base = 'http://127.0.0.1:3100'
const release = process.env.PCI_TEST_PUBLIC_BUILD === '1'
const origin = release ? 'https://pcicablesindustries.com' : base
await mkdir('.data', { recursive:true })
const env = { ...process.env, NODE_ENV:'development', DATABASE_URL:'', RESEND_API_KEY:'', SITE_INDEXABLE:String(release), BLOCK_PUBLIC_ADMIN_SETUP:'false',
  PAYLOAD_SECRET:randomBytes(48).toString('hex'), SQLITE_URL:'file:.data/qa-'+randomBytes(6).toString('hex')+'.sqlite',
  NEXT_PUBLIC_SITE_URL:origin, PCI_SMOKE_URL:base, PCI_SMOKE_WRITE:'1', PCI_BROWSER_URL:base }
function run(script, args = [], overrides = {}, nodeArgs = []) {
  return spawn(process.execPath, [...nodeArgs, script, ...args], { env:{ ...env, ...overrides }, stdio:'inherit', windowsHide:true })
}
const wait = (child) => new Promise((resolve,reject) => {
  child.on('error',reject)
  child.on('exit',(code)=>code===0?resolve():reject(new Error('Command exited with '+code)))
})
await wait(run('scripts/seed.mjs'))
const offline = process.env.PCI_TEST_ANALYTICS === '1'
const mail = offline ? {
  RESEND_API_KEY:'local-offline-test', MAIL_FROM:'test@example.test', SALES_EMAIL:'sales@example.test',
  PROCUREMENT_EMAIL:'purchasing@example.test', HR_EMAIL:'hr@example.test',
} : {}
const server = run('node_modules/next/dist/bin/next',['start','-H','127.0.0.1','-p','3100'],
  { NODE_ENV:'production', ...mail }, offline ? ['--import','./tests/mail-outage.mjs'] : [])
try {
  let ready = false
  for (let i=0;i<45;i++) {
    try { ready = (await fetch(base, { signal:AbortSignal.timeout(3000) })).ok } catch {}
    if (ready) break
    if (server.exitCode!==null) break
    await setTimeout(650)
  }
  if (!ready) throw new Error('Production server did not become ready.')
  if (process.env.PCI_SEO_CAPTURE) await wait(run('tests/seo-snapshot.mjs'))
  await wait(run('tests/seo.mjs', release ? [base,'--production'] : [base]))
  if (offline) await wait(run('tests/analytics.mjs'))
  await wait(run('tests/smoke.mjs'))
  if (process.env.PCI_TEST_MEDIA === '1') await wait(run('tests/seo-media.mjs'))
  if (process.env.PCI_SKIP_BROWSER !== '1') {
    await wait(run('tests/browser.mjs'))
    await wait(run('tests/earth.mjs'))
  }
} finally {
  // The test inbox is disposable; leave nothing behind.
  if (server.exitCode === null) { server.kill(); await once(server, 'exit') }
  const inbox = env.SQLITE_URL.slice('file:'.length)
  for (const end of ['', '-wal', '-shm', '-journal']) await rm(inbox + end, { force:true, maxRetries:5, retryDelay:200 })
}
