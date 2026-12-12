import { devOrigin } from './test-origin.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const cue of ['ROLL NOW', 'PULSE CHARGING']) {
    const p = await browser.newPage()
    await p.addInitScript(() => localStorage.setItem('echo-intro-port-mercy-15', 'seen'))
    await p.route('**/combat.js*', async (route) => {
      const response = await route.fetch()
      const body = (await response.text()).replace(
        'points = bank',
        'wave=2;points = bank',
      )
      await route.fulfill({ response, body })
    })
    await p.goto(devOrigin)
    await p.click('#play')
    await p.keyboard.press('Enter')
    await p.waitForFunction(
      (cue) => document.getElementById('warning').textContent.includes(cue),
      cue,
    )
    await p.keyboard.press('q')
    await p.waitForFunction(
      () => !document.getElementById('warning').textContent,
    )
    const shield = parseInt(await p.textContent('#shieldValue'))
    const absorbed = (await p.textContent('#prize')).includes('Pulse absorbed')
    console.log(cue, { absorbed, shield })
    assert.equal(absorbed, cue === 'ROLL NOW')
    if (!absorbed) assert.ok(shield <= 84)
    await p.close()
  }
} finally {
  await browser.close()
}
