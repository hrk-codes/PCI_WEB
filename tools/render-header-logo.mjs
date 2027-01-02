// Renders the header's animated PCI mark from the /header-logo/ stage: the cables draw the logo, a glint runs across,
// it rests, un-draws and starts again. Saved as one looping picture, so no page has to run 3D for its logo.
// Needs the site running (pnpm dev) at PCI_BROWSER_URL, default http://127.0.0.1:3000.
import sharp from 'sharp'
import { chromium } from 'playwright-core'

const url = (process.env.PCI_BROWSER_URL || 'http://127.0.0.1:3000').replace(/\/$/, '')
const out = 'public/media/brand/pci-logo-drawing-v1.webp'
const INTRO = 4.7, REWIND = .65, STEP = 1 / 25
const clamp = n => Math.max(0, Math.min(1, n)), ease = n => { const t = clamp(n); return t * t * (3 - 2 * t) }
const frames = []
const glint = (t, from, to) => clamp((t - from) / (to - from))
for (let t = 0; t < INTRO; t += STEP) frames.push([t, glint(t, 3.3, INTRO), 40])
frames.push([INTRO, 0, 300])
for (let t = STEP; t < .8; t += STEP) frames.push([INTRO, t / .8, 40])
frames.push([INTRO, 0, 500])
for (let t = STEP; t < REWIND; t += STEP) frames.push([INTRO * (1 - ease(t / REWIND)), 0, 40])

const browser = await chromium.launch({executablePath:process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', args:['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11']})
try {
  const page = await browser.newPage({viewport:{width:400, height:300}})
  await page.goto(`${url}/header-logo/`)
  await page.waitForFunction(() => window.__pciLogoFrame, undefined, {timeout:60000})
  const shots = await page.evaluate(list => list.map(([t, g]) => window.__pciLogoFrame(t, g)), frames)
  // Three times the 56 × 52 px it is shown at: enough for the sharpest phone screens. The header plate behind it is white.
  const pictures = await Promise.all(shots.map(data => sharp(Buffer.from(data.split(',')[1], 'base64')).flatten({background:'#fff'}).resize(168, 156, {kernel:'lanczos3'}).png().toBuffer()))
  const info = await sharp(pictures, {join:{animated:true}})
    .webp({quality:72, effort:5, smartSubsample:true, loop:0, delay:frames.map(f => f[2])}).toFile(out)
  console.log(`${out}: ${frames.length} frames, ${info.width}×${info.pageHeight ?? info.height}, ${(info.size / 1024).toFixed(0)} KB`)
} finally { await browser.close() }
