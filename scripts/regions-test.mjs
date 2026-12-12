import { artifact } from './artifact.mjs'
import { devOrigin } from './test-origin.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() => {
    localStorage.setItem('echo-intro-port-mercy-15', 'seen')
    const start = AudioBufferSourceNode.prototype.start
    window.music = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (
        this.loop &&
        this.buffer.numberOfChannels === 2 &&
        this.buffer.duration > 35
      )
        window.music.push(this.buffer.duration)
      return start.apply(this, args)
    }
  })
  await page.route('**/audio.js*', async (r) => {
    const response = await r.fetch()
    const body = (await response.text()).replace(
      'const samples = new Map()',
      'const samples = new Map();window.resident=()=>regional.filter(n=>samples.has(n))',
    )
    await r.fulfill({ response, body })
  })
  await page.route('**/main.js*', async (r) => {
    const response = await r.fetch()
    const body = (await response.text()).replace(
      'composer.render()',
      `composer.render()
    window.goToZone=z=>{resetFlight(); region(z); combat.reset(z); notice=0}
    window.focusName=()=>combat.focus?.name`,
    )
    await r.fulfill({ response, body })
  })
  await page.addInitScript(() => localStorage.setItem('echo-pack', 'off'))
  await page.goto(devOrigin)
  await page.click('#play')
  await page.keyboard.press('Enter')
  await page.waitForSelector('body[data-phase=play]', { state: 'attached' })
  const name = await page.evaluate(() => focusName())
  await page.keyboard.press('t')
  assert.notEqual(await page.evaluate(() => focusName()), name)
  const regions = ['pursuit', 'ember', 'ice', 'jade', 'night', 'sun']
  for (let z = 0; z < 6; z++) {
    if (z) await page.evaluate((z) => goToZone(z), z)
    await page.waitForFunction((n) => window.music.length > n, z, {
      timeout: 7000,
    })
    assert.deepEqual(await page.evaluate(() => resident()), [regions[z]])
    if (z >= 2)
      await page.screenshot({ path: artifact('echo-region-' + z + '.jpg') })
  }
  assert.equal(new Set(await page.evaluate(() => window.music)).size, 6)
  assert.deepEqual(errors, [])
  console.log(
    'Target cycling and six unique stereo loops, one regional cache entry each',
    await page.evaluate(() => window.music),
  )
} finally {
  await browser.close()
}
