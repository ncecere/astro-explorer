import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() =>
    localStorage.setItem('echo-intro-port-mercy-14', 'seen'),
  )
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(
      'composer.render()',
      `composer.render()
    window.orientationTest=[pitch,combat.roll,keys.has('Mouse'),drag?.turn ?? null]
    if(window.samples){
     // Read the rendered framebuffer before Chrome presents it. Copying
     // WebGL into a second canvas can sample an empty composited surface.
     const gl=renderer.getContext()
     const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
     const pixels=window.framePixels??=new Uint8Array(w*h*4)
     gl.readPixels(0,0,w,h,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
     // The game uses an opaque drawing buffer. Check for an invalid
     // readback separately from a genuinely dark frame.
     if(gl.getError()!==gl.NO_ERROR || pixels[3]!==255)
       throw new Error('Invalid opaque WebGL readback at roll '+combat.roll)
     let lit=0
     for(let y=0;y<27;y++)for(let x=0;x<48;x++){
       const i=4*(Math.floor((y+.5)*h/27)*w+Math.floor((x+.5)*w/48))
       if(pixels[i+2]>15&&pixels[i]<240)lit++
     }
     window.samples.push([combat.roll,lit/(48*27)])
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
  for (const first of ['left', 'right']) {
    const second = first === 'left' ? 'right' : 'left'
    await p.mouse.move(500, 320)
    await p.mouse.down({ button: first })
    await p.mouse.down({ button: second })
    await p.mouse.move(585, 320)
    await p.waitForFunction(
      () => orientationTest[2] && orientationTest[3] < -0.5,
    )
    await p.mouse.up({ button: first })
    await p.waitForFunction(
      (fire) =>
        orientationTest[2] === fire && (orientationTest[3] === null) === fire,
      second === 'left',
    )
    await p.mouse.up({ button: second })
    await p.waitForFunction(
      () => !orientationTest[2] && orientationTest[3] === null,
    )
  }
  await p.keyboard.down('ArrowDown')
  await p.waitForTimeout(330)
  assert.ok(await p.evaluate(() => window.orientationTest[0] < -0.12))
  await p.keyboard.up('ArrowDown')
  await p.evaluate(() => dispatchEvent(new Event('blur')))
  await p.waitForSelector('dialog[open]')
  await p.keyboard.press('m')
  assert.equal(await p.evaluate(() => localStorage.getItem('echo-mute')), 'yes')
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
