import { devOrigin } from './test-origin.mjs'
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
      if (
        dest === this.context.destination &&
        !(this.context instanceof OfflineAudioContext)
      ) {
        const meter = this.context.createAnalyser()
        connect.call(this, meter)
        const split = this.context.createChannelSplitter(2)
        connect.call(this, split)
        const channels = [0, 1].map((i) => {
          const tap = this.context.createAnalyser()
          tap.fftSize = 32768
          split.connect(tap, i)
          return tap
        })
        window.masterPeaks = () =>
          channels.map((tap) => {
            const data = new Float32Array(tap.fftSize)
            tap.getFloatTimeDomainData(data)
            return data.reduce((peak, x) => Math.max(peak, Math.abs(x)), 0)
          })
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
          `  window.cueTest={
            signal, effect, bus:()=>combatBus, bed:()=>combatBus.gain.value,
            render(kind) {
              // Schedule synchronously, then restore the live mix before rendering.
              const live = {ctx, scoreBus, combatBus, effects, nextWarning}
              try {
                ctx = new OfflineAudioContext(1, 24000, 48000)
                scoreBus = ctx.createGain()
                combatBus = ctx.createGain()
                effects = ctx.destination
                nextWarning = Array(9).fill(0)
                signal(kind === 9 ? 'critical' : 'warning', 0, kind)
                return ctx.startRendering()
              } finally {
                ({ctx, scoreBus, combatBus, effects, nextWarning} = live)
              }
            }
          }
          function signal(event`,
        ),
      })
    })
  await p.goto(process.env.URL || devOrigin)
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
    // Render the actual warning envelopes in mono. Compare the first 150 ms
    // in 40 Hz bands so a changed rhythm alone cannot pass as a new pitch.
    const { distances, allPairs } = await p.evaluate(async () => {
      const spectra = [],
        profiles = []
      for (let k = 0; k <= 9; k++) {
        const pcm = (await window.cueTest.render(k)).getChannelData(0)
        const bins = new Float64Array(80)
        const profile = []
        for (let start = 0; start < pcm.length; start += 1200) {
          for (let b = 0; b < bins.length; b++) {
            let re = 0,
              im = 0
            for (let i = 0; i < 1200; i++) {
              const w = (2 * Math.PI * i) / 1200
              const x = pcm[start + i] * (1 - Math.cos(w))
              re += x * Math.cos(b * w)
              im += x * Math.sin(b * w)
            }
            const energy = Math.hypot(re, im)
            profile.push(energy)
            if (start < 7200) bins[b] += energy
          }
        }
        const fullNorm = Math.hypot(...profile)
        profiles.push(profile.map((x) => x / fullNorm))
        const norm = Math.hypot(...bins)
        spectra[k] = bins.map((v) => v / norm)
      }
      // Icebound, Jade Rift, Nightfall and Sunspire each have multiple
      // warnings. The critical shield cue can occur alongside every one.
      const distances = [
        [3, 8],
        // Also compare the pulse against other regions’ boss specials.
        [0, 4],
        [0, 5],
        [0, 6],
        [0, 7],
        [6, 7],
        [1, 4],
        [0, 1],
        [0, 2],
        [1, 2],
        ...Array.from({ length: 9 }, (_, kind) => [kind, 9]),
      ].map(([a, b]) => [
        a,
        b,
        1 - spectra[a].reduce((sum, x, i) => sum + x * spectra[b][i], 0),
      ])
      // Compare all ten complete signals, retaining the 25 ms time
      // windows so the order and spacing of notes contribute to distance.
      const allPairs = profiles.flatMap((a, i) =>
        profiles
          .slice(0, i)
          .map((b, j) => [
            j,
            i,
            1 - a.reduce((sum, x, n) => sum + x * b[n], 0),
          ]),
      )
      return { distances, allPairs }
    })
    assert.equal(allPairs.length, 45)
    for (const [a, b, d] of allPairs)
      assert.ok(d >= 0.5, 'Similar full warning profiles ' + a + '/' + b)
    console.log(
      '45 complete mono warning pairs, nearest',
      allPairs.sort((a, b) => a[2] - b[2])[0],
    )
    console.log('Mono warning onset cosine distances', distances)
    for (const [a, b, d] of distances)
      assert.ok(d >= 0.4, 'Similar warning spectra ' + a + '/' + b)
    const notes = await p.evaluate(async () => {
      const a = [],
        rhythm = [],
        start = OscillatorNode.prototype.start
      try {
        OscillatorNode.prototype.start = function (...args) {
          a.push(this.frequency.value)
          rhythm.push([this.type, args[0]])
          return start.apply(this, args)
        }
        for (const kind of [1, 0, 2, 3, 4, 5, 6, 7, 8, 1])
          window.cueTest.signal('warning', 0, kind)
      } finally {
        OscillatorNode.prototype.start = start
      }
      await new Promise((r) => setTimeout(r, 175))
      return [a, window.cueTest.bed(), rhythm]
    })
    assert.equal(notes[0].length, 27)
    assert.equal(
      new Set(
        [0, 3, 6, 9, 12, 15, 18, 21, 24].map((i) =>
          notes[0].slice(i, i + 3).join(','),
        ),
      ).size,
      9,
    )
    const rhythms = new Set()
    for (let i = 0; i < 27; i += 3) {
      const triplet = notes[2].slice(i, i + 3)
      rhythms.add(
        triplet
          .map(([type, t]) => type + Math.round((t - triplet[0][1]) * 1000))
          .join(','),
      )
    }
    assert.equal(rhythms.size, 9)
    console.log('Distinct warning rhythms and waveforms', rhythms.size)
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
  if (!process.env.URL) {
    const mix = await p.evaluate(async () => {
      const { signal, bus } = window.cueTest
      const bed = bus()
      const meter = bed.context.createAnalyser()
      meter.fftSize = 32768
      bed.connect(meter)
      const links = new Map(),
        paths = []
      const connect = AudioNode.prototype.connect
      const start = AudioBufferSourceNode.prototype.start
      try {
        AudioNode.prototype.connect = function (dest, ...args) {
          links.set(this, dest)
          return connect.call(this, dest, ...args)
        }
        AudioBufferSourceNode.prototype.start = function (...args) {
          const filter = links.get(this)
          const pan = links.get(links.get(filter))
          if (filter instanceof BiquadFilterNode && links.get(pan) === bed)
            paths.push([filter.type, filter.frequency.value, pan.pan.value])
          return start.apply(this, args)
        }
        signal('gravel', -0.75)
        signal('hull', 0.75)
        signal('warning', 0, 2)
      } finally {
        AudioNode.prototype.connect = connect
        AudioBufferSourceNode.prototype.start = start
      }
      await new Promise((resolve) => setTimeout(resolve, 420))
      const data = new Float32Array(meter.fftSize)
      meter.getFloatTimeDomainData(data)
      bed.disconnect(meter)
      return { paths, peak: data.reduce((a, x) => Math.max(a, Math.abs(x)), 0) }
    })
    console.log('Contact filters, pan and overlapping combat peak', mix)
    assert.deepEqual(mix.paths, [
      ['bandpass', 1200, -0.75],
      ['bandpass', 3200, 0.75],
    ])
    assert.ok(mix.peak > 0 && mix.peak < 1)
    await p.waitForFunction(() => window.cueTest.bed() > 0.99)
    const output = await p.evaluate(async () => {
      const { signal, effect, bed } = window.cueTest
      const slider = document.querySelector('#volume')
      const saved = slider.value
      try {
        slider.value = '100'
        slider.dispatchEvent(new Event('input'))
        await new Promise((r) => setTimeout(r, 250))
        const before = bed()
        signal('gravel', -0.75)
        signal('hull', 0.75)
        effect('impact', 0.48)
        signal('launch', 0.5)
        signal('precision', -0.5)
        signal('proximity')
        await new Promise((r) => setTimeout(r, 410))
        return { before, after: bed(), peaks: window.masterPeaks() }
      } finally {
        slider.value = saved
        slider.dispatchEvent(new Event('input'))
      }
    })
    console.log('Unducked stereo master output at 100%', output)
    assert.ok(output.before > 0.99 && output.after > 0.99)
    assert.ok(output.peaks.every((x) => x > 0.02 && x < 0.9))
  }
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
  if (!process.env.URL) {
    // The actual Helios pulse ducks both buses. Add a simultaneous blast
    // at full master volume and sample each channel after the compressor.
    await p.route('**/combat.js*', async (route) => {
      const response = await route.fetch()
      const body = (await response.text())
        .replace('points = bank', 'zone=5;wave=2;points=bank')
        .replace(
          'api.bossHP = bossHealth()',
          'api.bossHP = bossHealth(); enemies[0].plates=0; enemies[0].hp*=.34',
        )
      assert.ok(body.includes('enemies[0].plates=0'))
      await route.fulfill({ response, body })
    })
    await p.reload()
    await p.click('#play')
    await p.keyboard.press('Enter')
    await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
    assert.match(await p.textContent('#stage'), /HELIOS/)
    await p.evaluate(() => {
      const slider = document.querySelector('#volume')
      slider.value = '100'
      slider.dispatchEvent(new Event('input'))
    })
    await p.keyboard.down('Space')
    await p.waitForFunction(
      () =>
        document.querySelector('#warning').textContent.includes('PULSE') &&
        window.cueTest.bed() < 0.6,
      null,
      { timeout: 8000 },
    )
    const peaks = await p.evaluate(async () => {
      const starts = window.played.length
      window.cueTest.effect('blast', 0.68)
      if (window.played.length === starts) throw Error('Blast missing')
      await new Promise((r) => setTimeout(r, 410))
      return window.masterPeaks()
    })
    console.log('Helios pulse, guns and blast at 100%', peaks)
    assert.ok(peaks.every((x) => x > 0.02 && x < 0.9))
  }
} finally {
  await browser.close()
}
