import { artifact } from './artifact.mjs'
import { chromium } from 'playwright'
const b = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const boss = process.env.BOSS === '1'
  const viewport = boss
    ? { width: 1920, height: 1080 }
    : { width: 1280, height: 800 }
  const p = await b.newPage({
    viewport,
    deviceScaleFactor: Number(process.env.DPR || 1),
  })
  if (boss) {
    // Extra shield keeps the stationary benchmark pilot alive under escort fire.
    console.log('Instrumented Helios at 54% hull, pilot shield 500')
    await p.route('**/main.js*', async (route) => {
      const response = await route.fetch()
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          /region\(retry \? combat.zone[^\n]+/,
          'region(5)',
        ),
      })
    })
    await p.route('**/combat.js*', async (route) => {
      const response = await route.fetch()
      await route.fulfill({
        response,
        body: (await response.text())
          .replace('points = bank', 'wave=2; points = bank')
          .replace(
            'api.bossHP = bossHealth()',
            'api.bossHP = bossHealth(); if(zone===5){hp=500;enemies[0].hp*=0.54;enemies[0].plates=1}',
          ),
      })
    })
  }

  p.on('pageerror', console.error)
  await p.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype
    let count = 0,
      tris = 0
    for (const name of [
      'drawArrays',
      'drawElements',
      'drawArraysInstanced',
      'drawElementsInstanced',
    ]) {
      const orig = gl[name]
      gl[name] = function (...args) {
        count++
        if (args[0] === 4)
          tris +=
            (args[name.includes('Arrays') ? 2 : 1] *
              (name.includes('Instanced') ? args.at(-1) : 1)) /
            3
        return orig.apply(this, args)
      }
    }
    window.read = () => {
      const row = [count, tris]
      count = tris = 0
      return row
    }
  })
  await p.addInitScript(() =>
    localStorage.setItem('echo-intro-port-mercy-15', 'seen'),
  )
  await p.goto(process.env.URL || 'http://127.0.0.1:5173/')
  await p.waitForSelector('#play:enabled')
  console.log(
    await p.evaluate(() => {
      const gl = document.querySelector('canvas').getContext('webgl2')
      return [
        gl.getParameter(
          gl.getExtension('WEBGL_debug_renderer_info').UNMASKED_RENDERER_WEBGL,
        ),
        Math.round(performance.now()),
      ]
    }),
  )
  console.log(
    'Title draws, triangles and bytes',
    await p.evaluate(async () => {
      const frame = () => new Promise(requestAnimationFrame)
      await frame()
      window.read()
      await frame()
      return [
        ...window.read(),
        performance
          .getEntriesByType('resource')
          .reduce((n, x) => n + x.transferSize, 0),
      ]
    }),
  )
  await p.click('#play')
  await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
  if (boss)
    await p.waitForFunction(
      () => document.querySelector('#stage').textContent.includes('HELIOS'),
      null,
      { timeout: 3000 },
    )
  if (boss) await p.waitForTimeout(2600)
  await p.keyboard.down('r')
  await p.keyboard.down('Space')
  console.log(
    await p.evaluate(async () => {
      const frame = () => new Promise(requestAnimationFrame)
      let prev = await frame()
      window.read()
      const rows = []
      for (let i = 0; i < 480; i++) {
        const now = await frame()
        if (
          document.body.dataset.phase !== 'play' ||
          document.querySelector('#stage').textContent.includes('SHIP LOST')
        )
          throw Error('Combat ended during benchmark at frame ' + i)
        rows.push([now - prev, ...window.read()])
        prev = now
      }
      return ['frame ms', 'draws', 'triangles'].map((name, k) => {
        const vals = rows.map((r) => r[k]).sort((a, b) => a - b)
        return {
          name,
          p50: Math.round(vals[240] * 10) / 10,
          p95: Math.round(vals[456] * 10) / 10,
          p99: Math.round(vals[475] * 10) / 10,
          max: Math.round(vals.at(-1) * 10) / 10,
        }
      })
    }),
  )
  await p.screenshot({
    path: boss ? artifact('boss-perf.jpg') : artifact('early-perf.jpg'),
  })
} finally {
  await b.close()
}
