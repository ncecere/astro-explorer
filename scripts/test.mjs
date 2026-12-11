import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 1200, height: 760 } })
  p.on('pageerror', console.error)
  await p.addInitScript(() => localStorage.setItem('echo-intro-port-mercy', 'seen'))
  await p.goto(process.env.URL || 'http://127.0.0.1:5173')
  await p.waitForSelector('#play:enabled')
  await p.waitForTimeout(800)
  await p.screenshot({ path: '/tmp/echo-title.jpg' })
  await p.click('#help')
  assert.equal(await p.inputValue('#volume'), '32')
  await p.locator('#volume').fill('18')
  await p.click('#resume')
  await p.reload()
  await p.waitForSelector('#play:enabled')
  assert.equal(await p.inputValue('#volume'), '18')
  await p.keyboard.press('Enter')
  await p.waitForSelector('#countdown')
  await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
  await p.keyboard.press('Escape')
  await p.waitForSelector('dialog[open]')
  await p.click('#return')
  await p.waitForSelector('#title')
  console.log('Title, volume persistence, countdown, pause and return passed')
} finally {
  await browser.close()
}
