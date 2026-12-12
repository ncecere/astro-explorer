import { artifact } from './artifact.mjs'
import { chromium } from 'playwright'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
const p = await b.newPage({ viewport: { width: 1200, height: 760 } })
p.on('pageerror', console.error)
p.on('console', (m) => console.log(m.text().slice(0, 800)))
await p.goto('http://127.0.0.1:5173')
await p.click('#play')
await p.waitForTimeout(1200)
await p.screenshot({ path: artifact('post.jpg') })
await p.keyboard.down('r')
await p.keyboard.down('Space')
await p.waitForFunction(
  () => document.getElementById('stage').textContent.includes('WARDEN'),
  null,
  { timeout: 85000 },
)
await p.waitForTimeout(1400)
await p.screenshot({ path: artifact('warden.jpg') })
await b.close()
