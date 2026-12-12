import { devOrigin } from './test-origin.mjs'
import { chromium } from 'playwright'
import { readFile } from 'node:fs/promises'
import assert from 'node:assert/strict'
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    localStorage.setItem('echo-intro-port-mercy-15', 'seen')
    const start = AudioBufferSourceNode.prototype.start
    window.loops = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      if (this.loop) window.loops.push(this.buffer.duration)
      return start.apply(this, args)
    }
  })
  await p.addInitScript(() => localStorage.setItem('echo-pack', 'off'))
  await p.goto(process.env.URL || devOrigin)
  await p.click('#help')
  await p.click('#musicFiles summary')
  const names = ['L’epopée', 'Flesh', 'Turn It Up', 'Bricks', 'Deviation']
  const fixtures = ['impact', 'blast', 'swoop', 'boost', 'alarm']
  await p.setInputFiles(
    '#songs',
    await Promise.all(
      names.map(async (name, i) => ({
        name: name + '.wav',
        mimeType: 'audio/wav',
        buffer: await readFile('public/audio/' + fixtures[i] + '.wav'),
      })),
    ),
  )
  const status = await p.textContent('#songsStatus')
  for (const name of names) assert.ok(status.includes(name))
  await p.click('#resume')
  await p.waitForFunction(() => loops.includes(0.48))
  await p.reload()
  await p.waitForFunction(() =>
    document.querySelector('#songsStatus').textContent.includes('Deviation'),
  )
  await p.click('#play')
  await p.waitForFunction(() => loops.includes(1.6))
  await p.keyboard.press('Escape')
  await p.click('#musicFiles summary')
  await p.click('#clearSongs')
  await p.click('#resume')
  await p.waitForFunction(() => loops.some((d) => d > 35))
  assert.deepEqual(errors, [])
  console.log(
    'Private soundtrack identification, title, persistence, gameplay and fallback passed',
  )
} finally {
  await browser.close()
}
