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
    localStorage.setItem('echo-intro-port-mercy-15', 'seen'),
  )
  await p.addInitScript(() => localStorage.setItem('echo-pack', 'off'))
  if (!process.env.URL)
    await p.route('**/audio.js*', async (route) => {
      const response = await route.fetch()
      await route.fulfill({
        response,
        body: (await response.text()).replace(
          '  function signal(event',
          '  window.cueTest={signal,bed:()=>combatBus.gain.value}; function signal(event',
        ),
      })
    })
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
  if (!process.env.URL) {
    const notes = await p.evaluate(async () => {
      const a = [],
        start = OscillatorNode.prototype.start
      try {
        OscillatorNode.prototype.start = function (...args) {
          a.push(this.frequency.value)
          return start.apply(this, args)
        }
        for (const kind of [1, 0, 2, 3, 4, 1])
          window.cueTest.signal('warning', 0, kind)
      } finally {
        OscillatorNode.prototype.start = start
      }
      await new Promise((r) => setTimeout(r, 175))
      return [a, window.cueTest.bed()]
    })
    assert.equal(notes[0].length, 15)
    assert.equal(
      new Set([0, 3, 6, 9, 12].map((i) => notes[0].slice(i, i + 3).join(',')))
        .size,
      5,
    )
    assert.ok(notes[1] < 0.5)
    await p.waitForFunction(() => window.cueTest.bed() > 0.95)
    const peaks = await p.evaluate(async () => {
      async function measure(event) {
        const start = OscillatorNode.prototype.start
        let meter
        try {
          OscillatorNode.prototype.start = function (...args) {
            if (!meter) {
              meter = this.context.createAnalyser()
              meter.fftSize = 4096
              meter.smoothingTimeConstant = 0
              this.connect(meter)
            }
            return start.apply(this, args)
          }
          window.cueTest.signal(event, 0, 3)
        } finally {
          OscillatorNode.prototype.start = start
        }
        await new Promise((r) => setTimeout(r, 105))
        const spectrum = new Float32Array(meter.frequencyBinCount)
        meter.getFloatFrequencyData(spectrum)
        const peak = Math.max(...spectrum)
        return Math.round(
          (spectrum.indexOf(peak) * meter.context.sampleRate) / meter.fftSize,
        )
      }
      return [await measure('warning'), await measure('critical')]
    })
    console.log('Dive and shield opening peaks (Hz)', peaks)
    assert.ok(Math.abs(peaks[0] - peaks[1]) > 300)
    console.log('Distinct warning cues, rate limit and combat ducking passed')
  }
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
