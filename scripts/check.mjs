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
          'fly(dt)\n  sky.userData.cull',
          'for(let j=0;j<18;j++){if(j%3===0&&phase==="play")window.pilotInput?.();fly(1/30)}\n  sky.userData.cull',
        ),
      })
    })
  await p.addInitScript(() => localStorage.setItem('echo-intro-port-mercy', 'seen'))
  await p.goto(process.env.URL || 'http://127.0.0.1:5173/')
  await p.waitForSelector('#play:enabled')
  await p.screenshot({ path: '/tmp/title6.jpg' })
  await p.exposeFunction('logStage', console.log)
  const result = await p.evaluate(
    async ([passive, realtime]) => {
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
      if (!passive)
        window.pilotInput = () => {
          const $ = (id) => document.getElementById(id)
          const press = (code, held) =>
            dispatchEvent(
              new KeyboardEvent(held ? 'keydown' : 'keyup', { code }),
            )
          const marker = $('target').hidden ? $('arrow') : $('target')
          const x = parseFloat(marker.style.left) - 50,
            y = parseFloat(marker.style.top) - 50
          press('KeyA', x < -5)
          press('KeyD', x > 5)
          press('KeyW', y < -4)
          press('KeyS', y > 8)
          press(
            'KeyR',
            $('target').hidden && parseInt($('fuel').textContent) > 25,
          )
          const signal = $('warning').textContent
          const danger = !$('danger').hidden
          press('ShiftLeft', danger && !signal)
          if (
            (signal.includes('ROLL') || (!signal && danger)) &&
            $('rollMeter').classList.contains('ready')
          ) {
            key(x < 0 ? 'KeyQ' : 'KeyE')
            rolls++
          }
        }
      // Start only after the pilot is installed. Accelerated frames can otherwise
      // advance through the entire countdown during the Playwright round trip.
      document.getElementById('play').click()
      let nextInput = 0
      for (let i = 0; i < (realtime ? 200000 : 20000); i++) {
        await new Promise(requestAnimationFrame)
        const mode = document.body.dataset.phase
        if (realtime && mode === 'play' && performance.now() >= nextInput) {
          window.pilotInput?.()
          nextInput = performance.now() + 96
        }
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
          if (mode === 'countdown') {
            if (!counts.length)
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
        if (passive && i % 3 === 0) {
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
    },
    [process.env.PASSIVE === '1', !!process.env.URL],
  )
  console.log(result)
  if (process.env.PASSIVE === '1') {
    assert.ok(result.seen.includes('SHIP LOST'))
    assert.ok(result.refits < 3)
  } else {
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
  }
} finally {
  await browser.close()
}
