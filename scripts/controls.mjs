import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => localStorage.setItem('echo-intro-port-mercy', 'seen'))
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(
      'composer.render()',
      `composer.render()
    window.orientationTest=[pitch,combat.roll]
    if(window.samples){
     const canvas=document.createElement('canvas')
     canvas.width=48;canvas.height=27
     const ctx=canvas.getContext('2d')
     ctx.drawImage(renderer.domElement,0,0,48,27)
     const pixels=ctx.getImageData(0,0,48,27).data
     let lit=0
     for(let i=0;i<pixels.length;i+=4)if(pixels[i+2]>15&&pixels[i]<240)lit++
     window.samples.push([combat.roll,lit/pixels.length*4])
    }`,
    )
    await route.fulfill({ response, body })
  })
  await p.goto('http://127.0.0.1:5173')
  await p.click('#play')
  await p.keyboard.press('Enter')
  await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
  for (const key of ['q', 'e']) {
    await p.waitForSelector('#rollMeter.ready')
    await p.evaluate(() => (window.samples = []))
    await p.keyboard.press(key)
    await p.waitForTimeout(240)
    await p.screenshot({ path: '/tmp/echo-' + key + '.jpg' })
    await p.waitForTimeout(650)
    const rows = await p.evaluate(() => {
      const a = window.samples
      window.samples = null
      return a
    })
    const sign = key === 'q' ? -1 : 1
    const active = rows.filter(([angle]) => sign * angle > 0.01)
    assert.ok(active.length >= 6)
    const min = Math.min(...rows.map((r) => r[1]))
    console.log(
      key,
      active.length,
      'roll frames, minimum share of visible scene',
      min,
    )
    assert.ok(min > 0.25)
    assert.equal(Math.abs(rows.at(-1)[0]), 0)
  }
  await p.keyboard.down('ArrowDown')
  await p.waitForTimeout(330)
  assert.ok(await p.evaluate(() => window.orientationTest[0] < -0.12))
  await p.keyboard.up('ArrowDown')
  await p.evaluate(() => dispatchEvent(new Event('blur')))
  await p.waitForSelector('dialog[open]')
  await p.check('#invert')
  await p.selectOption('#quality', 'low')
  await p.reload()
  await p.waitForSelector('#play:enabled')
  assert.equal(await p.isChecked('#invert'), true)
  assert.equal(await p.inputValue('#quality'), 'low')
  await p.click('#daily')
  await p.keyboard.press('Enter')
  await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
  assert.ok(await p.isHidden('#lockKey'))
  await p.keyboard.down('w')
  await p.waitForTimeout(330)
  assert.ok(await p.evaluate(() => window.orientationTest[0] < -0.12))
  assert.deepEqual(errors, [])
  console.log('Pitch, blur pause, saved settings and daily controls passed')
} finally {
  await browser.close()
}
