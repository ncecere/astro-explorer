import { artifact } from './artifact.mjs'
import { devOrigin } from './test-origin.mjs'
import assert from 'node:assert/strict'
import { chromium } from 'playwright'
import { encounters } from '../score-list.js'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage()
  p.setDefaultTimeout(6000)
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    localStorage.setItem('echo-intro-port-mercy-15', 'seen')
    window.songsPlayed = []
    const connect = AudioContext.prototype.createMediaElementSource
    AudioContext.prototype.createMediaElementSource = function (audio) {
      const src = connect.call(this, audio)
      const meter = this.createAnalyser()
      src.connect(meter)
      audio.addEventListener('playing', () =>
        window.songsPlayed.push({
          audio,
          meter,
          start: audio.currentTime,
          source: audio.src,
        }),
      )
      return src
    }
  })
  const url = process.env.URL || devOrigin
  const availability = await (
    await p.request.get(url + '/local-score.json')
  ).json()
  const hasPack = availability.length === 8 && availability.every(Boolean)
  if (!process.env.URL)
    await p.route('**/audio.js*', async (route) => {
      const response = await route.fetch()
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          'update(power, sector, fighting, boss, phase) {',
          'update(power, sector, fighting, boss, phase) {if(window.flight){[sector,boss]=window.flight;phase="play";fighting=true;}',
        ),
      })
    })
  await p.goto(url)
  await p.waitForSelector('#play:enabled')
  const playing = async (index, time = 0) => {
    await p.waitForFunction(
      ([i, t]) => {
        const v = songsPlayed.at(-1)
        if (
          !v ||
          !v.audio.src.endsWith('/' + i + '.m4a') ||
          Math.abs(v.start - t) > 1
        )
          return false
        const a = new Float32Array(v.meter.fftSize)
        v.meter.getFloatTimeDomainData(a)
        return a.some((sample) => Math.abs(sample) > 0.00001)
      },
      [index, time],
    )
  }
  for (const [width, height] of [
    [320, 568],
    [644, 1296],
    [1280, 720],
  ]) {
    await p.setViewportSize({ width, height })
    await p.click('#creditsButton')
    await p.waitForSelector('#credits[open]')
    assert.equal(await p.locator('#creditTracks a').count(), 8)
    assert.equal(await p.locator('#creditBosses a').count(), 6)
    assert.ok(
      await p
        .locator('#credits')
        .evaluate((el) => el.scrollWidth <= el.clientWidth),
    )
    assert.ok((await p.locator('#creditsButton').boundingBox()).x >= 0)
    await p.screenshot({ path: artifact('credits-' + width + '.jpg') })
    await p.keyboard.press('Escape')
    assert.equal(
      await p.evaluate(() => document.activeElement.id),
      'creditsButton',
    )
  }
  if (hasPack) await playing(0)
  await p.click('#play')
  await p.keyboard.press('Enter')
  await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
  if (hasPack) await playing(1)
  await p.keyboard.press('Escape')
  await p.click('#pauseCredits')
  await p.click('#closeCredits')
  assert.ok(await p.isVisible('dialog[open]'))
  await p.click('#resume')
  await p.waitForSelector('#resumeTimer', { state: 'hidden' })
  if (hasPack && !process.env.URL) {
    for (let i = 0; i < 6; i++) {
      await p.evaluate((i) => (window.flight = [i, false]), i)
      await playing(i + 1)
      await p.evaluate((i) => (window.flight = [i, true]), i)
      await playing(7, encounters[i][2])
    }
  }
  console.log(
    'Credits verified, local pack',
    hasPack,
    await p.evaluate(() =>
      songsPlayed.map((s) => [s.source.split('/').at(-1), s.start]),
    ),
  )
  assert.deepEqual(errors, [])
} finally {
  await browser.close()
}
