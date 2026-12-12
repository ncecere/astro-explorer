import { devOrigin } from './test-origin.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() =>
    localStorage.setItem('echo-intro-port-mercy-15', 'seen'),
  )
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    // Preserve the test canvas until readback completes. Chrome can discard
    // an already presented drawing buffer under GPU load.
    const body = (await response.text())
      .replace(
        'antialias: false',
        'antialias: false, preserveDrawingBuffer: true',
      )
      .replace(
        'composer.render()',
        `composer.render()
    window.orientationTest=[pitch,combat.roll,keys.has('Mouse'),drag?.turn ?? null,yaw]
    if(window.standoffs)window.standoffs.push([camera.position.distanceTo(pilot.position),dt])
    window.squeeze=()=>{const original=combat.camera;combat.camera=(from,to)=>{to.lerp(from,.7);combat.camera=original}}
    if(window.samples){
     // Read the rendered framebuffer before Chrome presents it. Copying
     // WebGL into a second canvas can sample an empty composited surface.
     const gl=renderer.getContext()
     const w=gl.drawingBufferWidth,h=gl.drawingBufferHeight
     // Downsample on the GPU. This reads the same 48x27 grid without
     // synchronously copying a full 720p buffer on every frame.
     if(!window.probe){
       const fb=gl.createFramebuffer(), texture=gl.createTexture()
       const prev=gl.getParameter(gl.TEXTURE_BINDING_2D)
       gl.bindTexture(gl.TEXTURE_2D,texture)
       gl.texStorage2D(gl.TEXTURE_2D,1,gl.RGBA8,48,27)
       gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb)
       gl.framebufferTexture2D(gl.DRAW_FRAMEBUFFER,gl.COLOR_ATTACHMENT0,gl.TEXTURE_2D,texture,0)
       gl.bindTexture(gl.TEXTURE_2D,prev)
       window.probe={fb,pixels:new Uint8Array(48*27*4)}
     }
     const {fb,pixels}=window.probe
     gl.bindFramebuffer(gl.DRAW_FRAMEBUFFER,fb)
     gl.blitFramebuffer(0,0,w,h,0,0,48,27,gl.COLOR_BUFFER_BIT,gl.NEAREST)
     gl.bindFramebuffer(gl.READ_FRAMEBUFFER,fb)
     gl.readPixels(0,0,48,27,gl.RGBA,gl.UNSIGNED_BYTE,pixels)
     gl.bindFramebuffer(gl.FRAMEBUFFER,null)
     if(gl.getError()!==gl.NO_ERROR) throw new Error('WebGL frame sampling failed')
     let lit=0
     for(let y=0;y<27;y++)for(let x=0;x<48;x++){
       const i=4*(y*48+x)
       if(pixels[i+2]>15&&pixels[i]<240)lit++
     }
     window.samples.push([combat.roll,lit/(48*27)])
    }`,
      )
    await route.fulfill({ response, body })
  })
  await p.goto(devOrigin)
  await p.click('#play')
  await p.keyboard.press('Enter')
  await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
  for (const key of ['q', 'e']) {
    if (key === 'e') {
      await p.keyboard.down('Shift')
      await p.waitForTimeout(850)
    }
    await p.waitForSelector('#rollMeter.ready')
    await p.evaluate(() => (window.samples = []))
    await p.keyboard.press(key)
    // Avoid compositing a CDP screenshot during synchronous WebGL reads.
    await p.waitForTimeout(890)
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
  await p.keyboard.up('Shift')
  await p.mouse.click(500, 320)
  await p.waitForFunction(() => !!document.pointerLockElement, null, {
    timeout: 3000,
  })
  const before = await p.evaluate(() => orientationTest[0])
  await p.mouse.move(550, 210, { steps: 6 })
  await p.waitForFunction(
    (before) => orientationTest[0] > before + 0.04,
    before,
    { timeout: 2500 },
  )
  const tracks = await p.evaluate(() => {
    const input = document.querySelector('#sensitivity')
    return [25, 200, 100].map((value) => {
      input.value = value
      input.dispatchEvent(new Event('input'))
      const css = getComputedStyle(input)
      return [
        css.backgroundImage.includes('linear-gradient'),
        Math.round(parseFloat(css.getPropertyValue('--val'))),
      ]
    })
  })
  assert.deepEqual(tracks, [
    [true, 0],
    [true, 100],
    [true, 43],
  ])
  const [fast, slow, half] = await p.evaluate(async () => {
    const delay = (ms) => new Promise((r) => setTimeout(r, ms))
    await delay(950)
    async function swipe(steps, scale) {
      const setting = document.querySelector('#sensitivity')
      setting.value = scale
      setting.dispatchEvent(new Event('input'))
      const start = orientationTest[4]
      for (let i = 0; i < steps; i++) {
        document.dispatchEvent(
          new MouseEvent('mousemove', { movementX: 160 / steps }),
        )
        await new Promise(requestAnimationFrame)
      }
      await delay(1200)
      return start - orientationTest[4]
    }
    return [await swipe(1, 100), await swipe(20, 100), await swipe(1, 50)]
  })
  console.log(
    'Mouse angles for flick, slow sweep and half sensitivity',
    fast,
    slow,
    half,
  )
  assert.ok(
    fast > 0.58 &&
      Math.abs(fast - slow) < 0.03 &&
      Math.abs(fast - 2 * half) < 0.03,
  )
  await p.evaluate(() => document.exitPointerLock())
  await p.waitForSelector('dialog[open]')
  await p.uncheck('#capture')
  await p.click('#resume')
  await p.waitForSelector('#resumeTimer')
  await p.waitForSelector('#resumeTimer', { state: 'hidden' })
  console.log('Mouse captured, steered and released to pause')
  for (const first of ['left', 'right']) {
    const second = first === 'left' ? 'right' : 'left'
    await p.mouse.move(500, 320)
    await p.mouse.down({ button: first })
    await p.mouse.down({ button: second })
    await p.mouse.move(670, 320)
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
  const pitchStart = await p.evaluate(() => orientationTest[0])
  await p.keyboard.down('ArrowDown')
  await p.waitForTimeout(330)
  assert.ok(
    await p.evaluate(
      (initial) => window.orientationTest[0] < initial - 0.12,
      pitchStart,
    ),
  )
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
  assert.equal(await p.inputValue('#sensitivity'), '50')
  const distances = await p.evaluate(async () => {
    window.standoffs = []
    window.squeeze()
    for (let i = 0; i < 40; i++) await new Promise(requestAnimationFrame)
    return window.standoffs
  })
  const start = distances.findIndex(([d]) => d < 6)
  assert.ok(start >= 0)
  for (let i = start + 1; i < distances.length; i++)
    assert.ok(
      distances[i][0] - distances[i - 1][0] <= 20 * distances[i][1] + 0.002,
    )
  console.log(
    'Wall clearance and smooth recovery',
    distances[start][0],
    distances.at(-1)[0],
  )
  await p.keyboard.down('w')
  await p.waitForTimeout(330)
  assert.ok(await p.evaluate(() => window.orientationTest[0] < -0.12))
  assert.deepEqual(errors, [])
  console.log('Pitch, blur pause, saved settings and daily controls passed')
} finally {
  await browser.close()
}
