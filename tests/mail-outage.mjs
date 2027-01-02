// Preload only in the loopback QA server. Simulate an unavailable notification service.
import assert from 'node:assert/strict'
assert.match(process.env.SQLITE_URL,/^file:\.data\/qa-[a-f0-9]+\.sqlite$/)
assert.equal(process.env.RESEND_API_KEY,'local-offline-test')
const original = globalThis.fetch
globalThis.fetch = (input, options) => {
  if (String(input.url ?? input).startsWith('https://api.resend.com/')) {
    const { subject, to } = JSON.parse(options.body)
    console.log('Local mail simulation', subject, to)
    return Promise.resolve(new Response('Simulated outage',{status:503}))
  }
  return original(input,options)
}
