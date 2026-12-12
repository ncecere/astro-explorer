import { devOrigin } from './test-origin.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  page.setDefaultTimeout(7000)
  const errors = []
  page.on('pageerror', (err) => errors.push(err.message))
  await page.addInitScript(() =>
    localStorage.setItem('echo-intro-port-mercy-15', 'seen'),
  )
  await page.route('**/combat.js*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(
      '  return api\n}',
      `
  window.form=()=>{
    enemies[0].guard=true
    enemies[0].group.position.copy(pilot.position).add(new V(0,0,-140))
    enemies[1].group.position.copy(pilot.position).add(new V(0,0,140))
    api.focus=enemies[0]
  }
  window.which=()=>enemies.indexOf(api.focus)
  window.powers=()=>{for(let i=0;i<6;i++)drop(pilot.position.clone().add(new V((i-2.5)*15,6,-80)),i)}
  return api
}`,
    )
    await route.fulfill({ response, body })
  })
  await page.goto(devOrigin)
  await page.waitForSelector('#play:enabled')
  await page.evaluate(() => document.fonts.ready)
  for (const [width, height] of [
    [644, 1296],
    [390, 844],
    [1280, 720],
    [800, 450],
    [1920, 1080],
  ]) {
    await page.setViewportSize({ width, height })
    const rect = await page.locator('.record svg').boundingBox()
    assert.equal(rect.width, 20)
    assert.ok(rect.y + rect.height <= height)
    for (const selector of ['#title h1', '#play', '#daily', '#replay']) {
      const r = await page.locator(selector).boundingBox()
      assert.ok(
        r.x >= 0 &&
          r.y >= 0 &&
          r.x + r.width <= width &&
          r.y + r.height <= height,
        selector + ' outside ' + width,
      )
    }
    await page.click('#help')
    assert.equal(
      await page
        .locator('dialog[open]')
        .evaluate((d) => d.scrollWidth <= d.clientWidth + 1),
      true,
    )
    await page.click('#resume')
  }
  await page.setViewportSize({ width: 1280, height: 720 })
  await page.click('#play')
  await page.keyboard.press('Enter')
  await page.waitForSelector('body[data-phase=play]', { state: 'attached' })
  await page.evaluate(() => form())
  for (let i = 1; i <= 3; i++) {
    await page.keyboard.press('t')
    await page.waitForTimeout(180)
    assert.equal(await page.evaluate(() => which()), i)
  }
  await page.evaluate(() => powers())
  await page.waitForSelector('#buff div:visible')
  await page.waitForFunction(
    () => document.querySelectorAll('#buff div:not([hidden])').length === 5,
  )
  const meters = await page.locator('#buff div:visible').allTextContents()
  assert.ok(meters.every((t) => /\d+s$/.test(t)))
  assert.deepEqual(errors, [])
  console.log(
    'Title bounds, trophy size, settings, manual cycling past guard and all pickup timers passed',
    meters,
  )
} finally {
  await browser.close()
}
