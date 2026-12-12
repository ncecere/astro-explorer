import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const browser = await chromium.launch({
  channel: 'chrome',
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const p = await browser.newPage()
  await p.addInitScript(() => {
    // A stuck title sequencer repeats the first chord every half second.
    const voice = OscillatorNode.prototype.start
    window.bassNotes = []
    OscillatorNode.prototype.start = function (...args) {
      if (this.type === 'sine' && this.frequency.value < 70)
        window.bassNotes.push(this.frequency.value)
      return voice.apply(this, args)
    }
    const start = AudioBufferSourceNode.prototype.start
    window.played = []
    AudioBufferSourceNode.prototype.start = function (...args) {
      window.played.push([this.buffer.duration, this.buffer.numberOfChannels])
      return start.apply(this, args)
    }
    const connect = AudioNode.prototype.connect
    AudioNode.prototype.connect = function (dest, ...args) {
      if (dest === this.context.destination) {
        const meter = this.context.createAnalyser()
        connect.call(this, meter)
        window.peak = () => {
          const a = new Float32Array(meter.fftSize)
          meter.getFloatTimeDomainData(a)
          return Math.max(...a.map(Math.abs))
        }
      }
      return connect.call(this, dest, ...args)
    }
  })
  await p.addInitScript(() =>
    localStorage.setItem('echo-intro-port-mercy-14', 'seen'),
  )
  await p.addInitScript(() => localStorage.setItem('echo-pack', 'off'))
  await p.goto(process.env.URL || 'http://127.0.0.1:5173/')
  await p.waitForSelector('#play:enabled')
  await p.keyboard.press('k')
  await p.waitForFunction(() => new Set(window.bassNotes).size >= 2, null, {
    timeout: 8000,
  })
  await p.click('#play')
  await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
  await p.waitForFunction(() => window.peak?.() > 0.01)
  await p.waitForFunction(() =>
    window.played.some(
      ([duration, channels]) => duration > 35 && channels === 2,
    ),
  )
  await p.keyboard.down('Space')
  await p.waitForFunction(() =>
    window.played.some(([duration]) => duration < 0.4),
  )
  console.log(
    'Score and firing sound',
    await p.evaluate(() => window.played.slice(0, 5)),
  )
  console.log('Audible on steering', await p.evaluate(() => window.peak()))
  await p.keyboard.press('m')
  await p.waitForTimeout(650)
  assert.ok(await p.evaluate(() => window.peak() < 0.001))
  await p.keyboard.press('m')
  await p.waitForFunction(() => window.peak() > 0.01)
  await p.keyboard.press('Escape')
  await p.waitForTimeout(240)
  assert.ok(await p.evaluate(() => window.peak() < 0.001))
  await p.click('#resume')
  await p.waitForFunction(() => window.peak() > 0.01)
  console.log('Mute, pause and resume passed')
} finally {
  await browser.close()
}
