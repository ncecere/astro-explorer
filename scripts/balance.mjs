// Exercise real input bindings. Accelerate the clock between renders only.
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 960, height: 600 } })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    localStorage.setItem('echo-intro-port-mercy-15', 'seen')
    localStorage.setItem('echo-mute', 'yes')
  })
  await p.route('**/main.js*', async (route) => {
    const response = await route.fetch()
    const js = await response.text()
    const body = js.replace(
      '  fly(dt)\n  sky.userData.cull',
      `  for(let step=0;step<60;step++){
    if(phase==='play'&&window.testPilot)window.testPilot()
    fly(1/30)
    if(['end','upgrade'].includes(phase))break
  }
  sky.userData.cull`,
    )
    assert.notEqual(js, body)
    await route.fulfill({ response, body })
  })
  await p.goto('http://127.0.0.1:5173')
  await p.waitForSelector('#play:enabled')
  const results = await p.evaluate(
    async ([daily, rhythm, zigzag]) => {
      const outcomes = []
      const press = (code, down = true) =>
        dispatchEvent(new KeyboardEvent(down ? 'keydown' : 'keyup', { code }))
      const tap = (code) => {
        press(code)
        press(code, false)
      }
      const $ = (id) => document.getElementById(id)
      for (let n = 0; n < (daily ? 1 : 10); n++) {
        let rollPrompt = 0,
          ticks = 0,
          refits = 0
        $(daily ? 'daily' : 'play').click()
        press('Space')
        if (!daily) press('KeyR')
        window.testPilot = () => {
          ticks++
          if (!daily) {
            if (zigzag) {
              press('KeyA', ticks % 10 < 5)
              press('KeyD', ticks % 10 >= 5)
              press('KeyR', ticks % 150 < 75)
            } else if (rhythm) press('KeyR', ticks % 150 < 87)
            if (ticks % (rhythm || zigzag ? 60 : 10) === 0) tap('KeyQ')
            return
          }
          if (ticks % 3 !== 0) return
          const marker = $('target').hidden ? $('arrow') : $('target')
          const x = parseFloat(marker.style.left) - 50,
            y = parseFloat(marker.style.top) - 50
          press('KeyA', x < -5)
          press('KeyD', x > 5)
          press('KeyS', y > 8)
          press('KeyW', y < -4)
          const signal = $('warning').textContent
          const threatened = !$('danger').hidden
          press('ShiftLeft', threatened && !signal)
          rollPrompt = signal.includes('ROLL') ? rollPrompt + 1 : 0
          if (rollPrompt >= 3 || (!signal && threatened))
            tap(x < 0 ? 'KeyQ' : 'KeyE')
        }
        for (let i = 0; i < 360; i++) {
          await new Promise(requestAnimationFrame)
          if (document.body.dataset.phase === 'upgrade') {
            refits++
            const draft = [...document.querySelectorAll('#choices button')]
            const repair = draft.find((b) =>
              b.textContent.includes('Repair nanites'),
            )
            ;(repair || draft[0]).click()
          }
          if (document.body.dataset.phase === 'end') break
        }
        outcomes.push([
          refits,
          Math.round(ticks / 30),
          $('stage').textContent,
          $('summary').textContent.slice(0, 65),
        ])
        if (document.body.dataset.phase !== 'end') break
        $('home').click()
      }
      return outcomes
    },
    [
      process.env.DAILY === '1',
      process.env.RHYTHM === '1',
      process.env.ZIGZAG === '1',
    ],
  )
  console.table(results)
  assert.deepEqual(errors, [])
  if (!process.env.DAILY) {
    assert.equal(results.length, 10)
    assert.ok(
      results.filter(([count, , end]) => count < 2 && end.includes('SHIP LOST'))
        .length >= 9,
    )
  } else assert.ok(results[0][2].includes('VICTORY'))
} finally {
  await browser.close()
}
