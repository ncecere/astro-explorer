import { artifact } from './artifact.mjs'
import { devOrigin } from './test-origin.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({
    viewport: { width: 1200, height: 760 },
    deviceScaleFactor: process.env.GITHUB_ACTIONS ? 0.5 : 1,
  })
  p.on('pageerror', console.error)
  await p.addInitScript(() => localStorage.setItem('echo-intro-port-mercy-15', 'seen'))
  await p.goto(process.env.URL || devOrigin)
  await p.waitForSelector('#play:enabled')
  await p.waitForTimeout(800)
  await p.screenshot({ path: artifact('echo-title.jpg') })
  await p.click('#help')
  assert.equal(await p.inputValue('#volume'), '32')
  await p.locator('#volume').fill('18')
  await p.locator('#music').fill('0')
  await p.locator('#effects').fill('65')
  await p.click('#resume')
  await p.reload()
  await p.waitForSelector('#play:enabled')
  assert.equal(await p.inputValue('#volume'), '18')
  assert.equal(await p.inputValue('#music'), '0')
  assert.equal(await p.inputValue('#effects'), '65')
  await p.keyboard.press('Enter')
  await p.waitForSelector('#countdown')
  await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
  await p.keyboard.press('Escape')
  await p.waitForSelector('dialog[open]')
  await p.click('#return')
  assert.ok(await p.isVisible('dialog[open]'))
  await p.click('#return')
  await p.waitForSelector('#title')
  console.log('Title, volume persistence, countdown, pause and return passed')
} finally {
  await browser.close()
}
