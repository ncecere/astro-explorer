import { devOrigin } from './test-origin.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => localStorage.setItem('echo-intro-port-mercy-14', 'seen'))
  await p.goto(process.env.URL || devOrigin)
  await p.waitForSelector('#play:enabled')
  assert.equal(
    await p.evaluate(() =>
      performance
        .getEntriesByType('resource')
        // Vite dev serves a small JS module for ?import&url before playback.
        .some(
          (x) =>
            x.name.includes('.mp4') &&
            !new URL(x.name).searchParams.has('import'),
        ),
    ),
    false,
  )
  await p.click('#play')
  await p.waitForFunction(
    () => document.querySelector('video').currentTime > 0.2,
  )
  assert.equal(
    await p.evaluate(() => document.querySelector('video').duration),
    43,
  )
  const video = p.locator('video')
  assert.equal(await video.evaluate((v) => v.muted), false)
  assert.ok(await video.evaluate((v) => v.currentSrc.includes('port-mercy')))
  await p.keyboard.press('m')
  assert.equal(await video.evaluate((v) => v.muted), true)
  await p.keyboard.press('m')
  assert.equal(await video.evaluate((v) => v.muted), false)
  if (!process.env.REALTIME) await video.evaluate((v) => (v.playbackRate = 4))
  await p.waitForFunction(
    () => document.querySelector('video').currentTime > 42,
    null,
    { timeout: 65000 },
  )
  await p.waitForSelector('#countdown')
  await p.keyboard.press('Escape')
  await p.click('#return')
  assert.ok(await p.isVisible('dialog[open]'))
  await p.click('#return')
  await p.getByRole('button', { name: 'Watch intro' }).click()
  await p.waitForSelector('#cinematic')
  await p.keyboard.press('Escape')
  await p.waitForSelector('#title')
  await p.reload()
  await p.getByRole('button', { name: 'Watch intro' }).press('Enter')
  await p.waitForFunction(() => document.querySelector('video').currentTime > 0.2)
  await video.evaluate(v => {v.currentTime = v.duration - .45})
  await p.waitForSelector('#title')
  assert.equal(await p.isVisible('#countdown'), false)
  await p.click('#play')
  await p.waitForSelector('#countdown', { timeout: 1400 })
  await p.route('**/*.mp4*', (route) =>
    new URL(route.request().url()).searchParams.has('import')
      ? route.continue()
      : route.abort(),
  )
  await p.evaluate(() => localStorage.removeItem('echo-intro-port-mercy-15'))
  await p.reload()
  await p.click('#play')
  await p.waitForSelector('#countdown', { timeout: 4000 })
  assert.deepEqual(errors, [])
  console.log(
    'First launch, full 43s film, replay, skip, repeat launch and unavailable video fallback passed',
  )
} finally {
  await browser.close()
}
