// Renders the home hero loop (apps/strategy-lab/public/media/hero*.{webm,mp4}, hero-poster*.webp) from scene.html:
// a three.js scene drawn frame by frame in headless Chrome (GPU), then encoded with ffmpeg. Every motion in the scene
// is a whole number of cycles per loop, so the video loops without a seam.
//
//   cd scripts/hero-video && npm i --no-save three@0.170.0 playwright-core
//   node render.mjs            # 300 frames at 2160 px into ./frames (about 650 MB, 30 s on an M-series GPU)
//   ./encode.sh                # 1080 and 720 WebM/MP4 and the poster into apps/strategy-lab/public/media
//
// Env: W, H (frame size), N (frames per loop), ONLY=0,75 (render some frames only), OUT (folder).
import { chromium } from 'playwright-core'
import { mkdir, writeFile } from 'node:fs/promises'
await import('./server.mjs')
const W = Number(process.env.W ?? 2160), H = Number(process.env.H ?? 2160)
const N = Number(process.env.N ?? 300)
const only = process.env.ONLY ? process.env.ONLY.split(',').map(Number) : null
const out = process.env.OUT ?? 'frames'
await mkdir(out, { recursive: true })
const browser = await chromium.launch({
  args: ['--use-angle=metal', '--enable-gpu', '--ignore-gpu-blocklist'],
  executablePath: process.env.CHROME ?? '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
})
const page = await browser.newPage({ viewport: { height: Math.min(H, 1600), width: Math.min(W, 1600) } })
page.on('pageerror', (error) => console.log('pageerror:', error.message))
await page.goto(`http://127.0.0.1:4599/scene.html?w=${W}&h=${H}`)
await page.waitForFunction(() => window.ready === true, null, { timeout: 60000 })
const list = only ?? Array.from({ length: N }, (_, index) => index)
for (const index of list) {
  const url = await page.evaluate((u) => window.frame(u), index / N)
  await writeFile(`${out}/f${String(index).padStart(4, '0')}.png`, Buffer.from(url.split(',')[1], 'base64'))
}
console.log('frames', list.length)
await browser.close()
process.exit(0)
