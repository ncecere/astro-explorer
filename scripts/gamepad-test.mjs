import { devOrigin } from './test-origin.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on(
    'pageerror',
    (e) => console.error(e.message) || errors.push(e.message),
  )
  await page.addInitScript(() => {
    localStorage.setItem('echo-intro-port-mercy-15', 'seen')
    window.device = {
      index: 1,
      connected: true,
      mapping: 'standard',
      axes: [0.08, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
    }
    window.spare = { ...structuredClone(window.device), index: 0 }
    Object.defineProperty(navigator, 'getGamepads', {
      value: () => [window.spare, window.device],
    })
  })
  await page.route('**/main.js*', async (route) => {
    const res = await route.fetch()
    await route.fulfill({
      response: res,
      body: (await res.text()).replace(
        'composer.render()',
        'composer.render();window.refit=()=>combat.onClear(0,0,0,Array(9).fill(0));window.testFlight={pitch, yaw,shots:combat.stats.shots,roll:combat.roll,boost:speed,charge:combat.charge}',
      ),
    })
  })
  await page.goto(devOrigin)
  const input = async (held = [], axes = [0, 0]) =>
    page.evaluate(
      async ([held, axes]) => {
        window.device.axes = axes
        window.device.buttons.forEach((b, i) => (b.pressed = held.includes(i)))
        for (let i = 0; i < 3; i++) await new Promise(requestAnimationFrame)
      },
      [held, axes],
    )
  const press = async (i) => {
    await input([i])
    await input()
  }
  const focus = () => page.evaluate(() => document.activeElement.id)
  await page.waitForSelector('body.gamepad', {
    state: 'attached',
    timeout: 5000,
  })
  assert.equal(await focus(), 'play')
  await press(12)
  await press(12)
  await press(12)
  assert.equal(await focus(), 'replay')
  await press(0)
  await page.waitForSelector('#cinematic')
  await press(1)
  await page.waitForSelector('#title')
  assert.equal(await focus(), 'replay')
  await press(13)
  await press(13)
  await press(13)
  assert.equal(await focus(), 'play')
  await press(13)
  assert.equal(await focus(), 'daily')
  await press(12)
  await press(0)
  await press(0)
  await page.waitForSelector('body[data-phase=play]', { state: 'attached' })
  await input([], [0.07, 0.06])
  assert.equal(await page.evaluate(() => window.testFlight.yaw), 0)
  await input([7, 0], [0.65, -0.68])
  await page.waitForFunction(
    () =>
      testFlight.shots >= 2 &&
      testFlight.pitch > 0.025 &&
      testFlight.yaw < -0.025 &&
      testFlight.boost > 32,
  )
  await input([7])
  await page.keyboard.press('k')
  const shots = await page.evaluate(() => testFlight.shots)
  await page.waitForFunction((before) => testFlight.shots > before, shots, {
    timeout: 1800,
  })
  await input([6, 4])
  await page.waitForFunction(() => testFlight.charge < 1 && testFlight.roll < 0)
  await input()
  await press(9)
  assert.equal(await focus(), 'resume')
  await press(13)
  assert.equal(await focus(), 'return')
  await press(13)
  assert.equal(
    await page.evaluate(() => document.activeElement.tagName),
    'SUMMARY',
  )
  await press(13)
  assert.equal(
    await page.evaluate(() => document.activeElement.parentElement.id),
    'musicFiles',
  )
  await press(13)
  assert.equal(await focus(), 'pauseCredits')
  await press(13)
  assert.equal(await focus(), 'quality')
  await press(12)
  await press(12)
  await press(12)
  await press(12)
  await press(12)
  assert.equal(await focus(), 'resume')
  await press(12)
  assert.equal(await focus(), 'effects')
  await press(14)
  assert.equal(await page.inputValue('#effects'), '95')
  await press(12)
  assert.equal(await focus(), 'music')
  await press(14)
  assert.equal(await page.inputValue('#music'), '95')
  await press(12)
  assert.equal(await focus(), 'volume')
  await press(15)
  assert.equal(await page.inputValue('#volume'), '37')
  await press(12)
  assert.equal(await focus(), 'sensitivity')
  await press(15)
  assert.equal(await page.inputValue('#sensitivity'), '105')
  await press(12)
  assert.equal(await focus(), 'capture')
  await press(12)
  assert.equal(await focus(), 'steady')
  await press(12)
  assert.equal(await focus(), 'invert')
  await press(0)
  assert.ok(await page.isChecked('#invert'))
  await press(1)
  await page.waitForSelector('dialog', { state: 'hidden' })
  await input([], [0, -1])
  await page.waitForFunction(() => testFlight.pitch < -0.03)
  await input()
  await page.evaluate(() => window.refit())
  await page.waitForSelector('#choices button:focus')
  await press(15)
  assert.equal(
    await page.evaluate(
      () =>
        document.activeElement ===
        document.querySelectorAll('#choices button')[1],
    ),
    true,
  )
  await press(0)
  await page.waitForSelector('#countdown')
  await page.keyboard.press('k')
  await page.evaluate(() => {
    window.spare = null
    window.device = null
  })
  await page.waitForSelector('dialog[open]')
  assert.equal(await page.locator('body.gamepad').count(), 0)
  assert.deepEqual(errors, [])
  console.log(
    'Gamepad menus, dead zone, steering, fire, boost, roll, lock, pitch inversion and disconnect passed',
  )
} finally {
  await browser.close()
}
