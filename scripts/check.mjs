import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 600 } })
  const errors = []
  p.on('pageerror', (e) => {
    errors.push(e.message)
    console.error(e)
  })
  p.on('console', (m) => {
    if (m.type() === 'error') console.error(m.text().slice(0, 500))
  })
  if (!process.env.URL)
    await p.route('**/main.js*', async (route) => {
      const response = await route.fetch()
      const js = await response.text()
      await route.fulfill({
        response,
        body: js.replace(
          'fly(dt)\n  composer.render',
          'for(let j=0;j<10;j++)fly(1/30)\n  composer.render',
        ),
      })
    })
  await p.goto(process.env.URL || 'http://127.0.0.1:5173/')
  await p.waitForSelector('#play:enabled')
  await p.screenshot({ path: '/tmp/title6.jpg' })
  await p.click('#play')
  await p.exposeFunction('logStage', console.log)
  const result = await p.evaluate(async () => {
    const seen = new Set(),
      powerups = new Set(),
      phases = new Set()
    const counts = []
    let last = '',
      rolls = 0,
      refits = 0,
      warps = 0
    const key = (code) => {
      dispatchEvent(new KeyboardEvent('keydown', { code }))
      dispatchEvent(new KeyboardEvent('keyup', { code }))
    }
    for (let i = 0; i < 20000; i++) {
      await new Promise(requestAnimationFrame)
      const mode = document.body.dataset.phase
      if (mode !== last) {
        phases.add(mode)
        last = mode
        if (mode === 'enter') warps++
        if (mode === 'upgrade') {
          refits++
          const options = [...document.querySelectorAll('#choices button')]
          const choice =
            options.find((b) =>
              b.innerText.includes(
                refits % 2 ? 'Pulse drive' : 'Repair nanites',
              ),
            ) ||
            options.find((b) => b.innerText.includes('lattice')) ||
            options[0]
          choice.click()
        }
        if (mode === 'play') {
          for (const code of ['KeyR', 'Space'])
            dispatchEvent(new KeyboardEvent('keydown', { code }))
          counts.push(
            parseInt(document.getElementById('remaining').textContent),
          )
          window.logStage(
            counts.at(-1),
            document.querySelector('#sector').textContent,
            document.querySelector('#stage').textContent,
          )
        }
      }
      const stage = document
        .querySelector('#stage')
        .textContent.split('·')[0]
        .trim()
      seen.add(stage)
      powerups.add(document.querySelector('#prize').textContent)
      if (
        document.querySelector('#warning').textContent.includes('ROLL') ||
        i % 6 === 0
      ) {
        key('KeyQ')
        rolls++
      }
      if (mode === 'end') break
    }
    return {
      counts,
      seen: [...seen],
      powerups: [...powerups],
      phases: [...phases],
      refits,
      warps,
      rolls,
    }
  })
  console.log(result)
  assert.equal(errors.length, 0)
  assert.ok(result.seen.includes('VICTORY'))
  assert.deepEqual(
    result.counts,
    [12, 16, 5, 15, 19, 5, 18, 22, 7, 21, 25, 8, 24, 28, 9, 27, 31, 9],
  )
  assert.equal(result.refits, 17)
  assert.equal(result.warps, 5)
  assert.ok(result.powerups.length >= 7)
  await p.keyboard.press('Enter')
  assert.match(await p.locator('#stage').textContent(), /WAVE 1/)
} finally {
  await browser.close()
}
