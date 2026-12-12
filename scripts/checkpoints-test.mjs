import { devOrigin } from './test-origin.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage()
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() =>
    localStorage.setItem('echo-intro-port-mercy-15', 'seen'),
  )
  // Stage a clear and a lethal incoming shot without bypassing the actual
  // refit, loss, retry, score restoration or countdown code paths.
  await page.route('**/combat.js*', async (route) => {
    const response = await route.fetch()
    const body = (await response.text()).replace(
      '  return api\n}',
      `
    window.finishWave=()=>{
      withdraw()
      reserves=0
      points+=2350
      delay=.001
    }
    window.loseFlight=()=>{
      hp=1
      points+=500
      immune=cloak=precision=0
      bolt(pilot.position,new V(0,0,-90),false)
    }
    window.flightState=()=>({zone,wave,points,build:[...build],retries:api.retries})
    return api
    }`,
    )
    await route.fulfill({ response, body })
  })
  await page.goto(devOrigin)
  await page.click('#play')
  const fly = async () => {
    await page.waitForSelector('#countdown')
    await page.keyboard.press('Enter')
    await page.waitForSelector('body[data-phase=play]', { state: 'attached' })
  }
  await fly()
  for (const [zone, wave] of [
    [0, 1],
    [0, 2],
    [1, 0],
  ]) {
    await page.evaluate(() => window.finishWave())
    await page.locator('#choices button').first().click()
    await fly()
    const saved = await page.evaluate(() => window.flightState())
    assert.equal(saved.zone, zone)
    assert.equal(saved.wave, wave)
    await page.evaluate(() => window.loseFlight())
    await page.waitForSelector('#result')
    assert.match(await page.textContent('#ending'), /SHIP LOST/)
    await page.click('#retry')
    await fly()
    assert.deepEqual(await page.evaluate(() => window.flightState()), {
      ...saved,
      retries: saved.retries + 1,
    })
    console.log('Retry preserved wave, score and build', zone + 1, wave + 1)
  }
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
