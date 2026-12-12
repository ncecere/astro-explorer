import { artifact } from './artifact.mjs'
import { devOrigin } from './test-origin.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readFileSync, readdirSync } from 'node:fs'
const fingerprint = createHash('sha256')
for (const file of readdirSync('.')
  .filter((name) => /\.(js|html|css)$/.test(name))
  .sort()) {
  fingerprint.update(file).update(readFileSync(file))
}
const retryLimit = Number(process.env.CHECKPOINT_RETRIES || 0)
assert.ok(Number.isSafeInteger(retryLimit) && retryLimit >= 0)
console.log('Campaign configuration', {
  retryLimit,
  runtimeSourceSHA256: fingerprint.digest('hex'),
  origin: process.env.URL || devOrigin,
  seed: Number(process.env.SEED || 131),
  primary: process.env.PRIMARY || 'Pulse drive',
  secondary: process.env.SECONDARY || 'Repair nanites',
  mode: process.env.URL ? 'real time' : 'accelerated 30 Hz',
})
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
        body: js
          .replace(
            'function launch(retry = false) {',
            'function launch(retry = false) { t = 0;',
          )
          .replace(
            'seededRandom(w) : Math.random',
            'seededRandom(w) : window.scenarioRoll',
          )
          .replace(
            'fly(dt)\n  sky.userData.cull',
            `window.flightTicks ??= {}
  for (let j=0; j<18; j++) {
    if (phase === 'play') {
      if (j%3 === 0) window.pilotInput?.()
      const stageId = (combat.zone + 1) + '-' + (combat.wave + 1)
      window.flightTicks[stageId] = (window.flightTicks[stageId] || 0) + 1
    }
    fly(1/30)
  }
  sky.userData.cull`,
          ),
      })
    })
  await p.addInitScript(() =>
    localStorage.setItem('echo-intro-port-mercy-15', 'seen'),
  )
  // Keep draft and formation rolls reproducible independently of frame rate
  // and incidental random numbers used for visual effects.
  if (!process.env.URL) {
    await p.addInitScript(
      (seed) => {
        window.scenarioRoll = () =>
          (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296
      },
      Number(process.env.SEED || 131),
    )
    await p.route('**/combat.js*', async (route) => {
      const response = await route.fetch()
      const source = await response.text()
      const anchor = 'if (obstruction && !target) {'
      assert.ok(source.includes(anchor), 'Missing bolt obstruction probe')
      await route.fulfill({
        response,
        body:
          'window.blockedShots = Array.from({length:6},()=>({player:0,enemy:0}));\n' +
          source
            .replace(
              anchor,
              anchor + "window.blockedShots[zone][b.ally?'player':'enemy']++;",
            )
            .replace(
              'seededRandom(wave) : Math.random',
              'seededRandom(wave) : window.scenarioRoll',
            )
            .replace(
              'seededRandom(wave + 31) : Math.random',
              'seededRandom(wave + 31) : window.scenarioRoll',
            ),
      })
    })
  }
  await p.goto(process.env.URL || devOrigin)
  await p.waitForSelector('#play:enabled')
  await p.screenshot({ path: artifact('title6.jpg') })
  await p.exposeFunction('logStage', console.log)
  const result = await p.evaluate(
    async ([passive, realtime, primary, secondary, retryLimit]) => {
      const seen = new Set(),
        powerups = new Set(),
        phases = new Set()
      const counts = [],
        losses = []
      let retrying = false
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
          const evade =
            danger && (!signal || /BANK NOW|BREAK AWAY/.test(signal))
          const gate = $('target').classList.contains('gate')
          const hint = $('remaining').textContent
          const range = Number($('range').textContent.match(/(\d+) M\b/)?.[1])
          press('KeyC', gate && hint.includes('BRAKE') && range < 36)
          press(
            'ShiftLeft',
            gate ? hint.includes('BOOST') : evade || signal.includes('DIVE ·'),
          )
          const passGate = gate && hint.includes('ROLL') && range < 36
          if (
            (passGate || signal.includes('ROLL') || evade) &&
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
                b.innerText.includes(refits % 2 ? primary : secondary),
              ) ||
              options.find((b) => b.innerText.includes('lattice')) ||
              options[0]
            choice.click()
          }
          if (mode === 'countdown') {
            if (!counts.length || retrying)
              for (const code of ['KeyR', 'Space'])
                dispatchEvent(new KeyboardEvent('keydown', { code }))
            const count = parseInt(
              document.getElementById('remaining').textContent,
            )
            if (retrying) {
              if (count !== counts.at(-1))
                throw Error('Retry changed stage count')
              retrying = false
            } else counts.push(count)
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
        if (mode === 'end') {
          if (stage !== 'SHIP LOST' || passive) break
          const key = Object.keys(window.flightTicks || {}).at(-1)
          const ticks = window.flightTicks?.[key] || 0
          losses.push({ stage: key, elapsedTicks: ticks })
          if (losses.length > retryLimit) break
          retrying = true
          document.getElementById('retry').click()
        }
      }
      return {
        counts,
        losses,
        seen: [...seen],
        powerups: [...powerups],
        phases: [...phases],
        refits,
        warps,
        rolls,
        flightTicks: window.flightTicks,
        blockedShots: window.blockedShots,
      }
    },
    [
      process.env.PASSIVE === '1',
      !!process.env.URL,
      process.env.PRIMARY || 'Pulse drive',
      process.env.SECONDARY || 'Repair nanites',
      retryLimit,
    ],
  )
  console.log(result)
  if (!process.env.URL)
    assert.equal(result.blockedShots?.length, 6, 'Cover probe did not run')
  if (result.flightTicks) {
    const ticks = Object.values(result.flightTicks)
    console.log('Simulated flight seconds by region (two waves and boss)')
    console.table(
      Array.from({ length: Math.ceil(ticks.length / 3) }, (_, i) => {
        const seconds = (j) => Math.round((ticks[3 * i + j] || 0) / 30)
        return {
          region: i + 1,
          wave1: seconds(0),
          wave2: seconds(1),
          boss: seconds(2),
        }
      }),
    )
    console.log(
      'Total flight seconds',
      Math.round(ticks.reduce((a, b) => a + b, 0) / 30),
    )
  }
  if (process.env.PASSIVE === '1') {
    assert.ok(result.seen.includes('SHIP LOST'))
    assert.ok(result.refits < 3)
  } else {
    assert.equal(errors.length, 0)
    assert.ok(result.seen.includes('VICTORY'))
    assert.deepEqual(
      result.counts,
      [12, 16, 5, 20, 24, 5, 18, 20, 7, 21, 19, 8, 20, 22, 9, 27, 24, 9],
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
