import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage()
  await p.addInitScript(() => {
    localStorage.setItem('echo-intro-port-mercy-15', 'seen')
    localStorage.setItem('echo-pack', 'off')
  })
  await p.goto(process.env.URL || 'http://127.0.0.1:5173')
  await p.click('#play')
  await p.keyboard.press('Enter')
  await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
  for (const [width, height] of [
    [1280, 720],
    [960, 600],
    [390, 844],
    [320, 568],
    [844, 390],
  ]) {
    await p.setViewportSize({ width, height })
    const bad = await p.evaluate(() => {
      const el = (id) => document.getElementById(id)
      el('kill').textContent = 'PERFECT ROLL  +350'
      el('kill').style.opacity = 1
      el('warning').textContent = 'DIVE · BANK OR BOOST'
      el('proximity').hidden = el('danger').hidden = false
      el('danger').style.transform = 'translate(-50%, -50%) rotate(180deg)'
      const ids = ['kill', 'warning', 'danger', 'proximity'].filter(
        (id) => getComputedStyle(el(id)).visibility !== 'hidden',
      )
      const errors = []
      for (const [i, id] of ids.entries())
        for (const other of ids.slice(i + 1)) {
          const a = el(id).getBoundingClientRect(),
            b = el(other).getBoundingClientRect()
          if (
            a.bottom > b.top &&
            a.top < b.bottom &&
            a.left < b.right &&
            a.right > b.left
          )
            errors.push([id, other, a.top, a.bottom, b.top, b.bottom])
        }
      return errors
    })
    console.log(width, height, bad)
    assert.deepEqual(bad, [])
  }
} finally {
  await b.close()
}
