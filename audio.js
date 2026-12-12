import { localScore } from './local-score.js'
const regional = ['pursuit', 'ember', 'ice', 'jade', 'night', 'sun']
const scores = import.meta.glob('./media/*.mp3', {
  eager: true,
  query: '?url',
  import: 'default',
})
import bossUrl from './media/overload.mp3?url'
import shotUrl from './media/shot.wav?url'
import { playlist } from './playlist.js'
// One transport for the score, engine and signal returns.
export function soundtrack(button) {
  const pack = localScore()
  const local = playlist(pack)
  const media = { overload: bossUrl, shot: shotUrl }
  let scoreBus,
    effects,
    combatBus,
    ctx,
    mix,
    drive,
    motor,
    air,
    cutoff,
    next,
    step = 0,
    chapter = 0,
    action = false
  const slider = document.getElementById('volume')
  slider.value = localStorage.getItem('echo-volume') ?? '32'
  let paused = false
  let volume = Number(slider.value) / 100
  function setLevel(input, output) {
    output.value = input.value + '%'
    input.style.setProperty('--val', output.value)
  }
  const display = () => setLevel(slider, document.getElementById('level'))
  display()
  slider.oninput = () => {
    volume = Number(slider.value) / 100
    localStorage.setItem('echo-volume', slider.value)
    display()
    if (muted && volume) toggle()
    if (ctx)
      mix.gain.setTargetAtTime(paused ? 0 : volume, ctx.currentTime, 0.06)
  }
  function channel(id) {
    const input = document.getElementById(id)
    const output = document.getElementById(id + 'Level')
    input.value = localStorage.getItem('echo-' + id) ?? '100'
    setLevel(input, output)
    input.oninput = () => {
      localStorage.setItem('echo-' + id, input.value)
      setLevel(input, output)
      if (ctx)
        bus.gain.setTargetAtTime(input.value / 100, ctx.currentTime, 0.04)
    }
    let bus
    return () => {
      bus = ctx.createGain()
      bus.gain.value = input.value / 100
      bus.connect(mix)
      return bus
    }
  }
  const musicChannel = channel('music'),
    effectsChannel = channel('effects')
  let muted = localStorage.getItem('echo-mute') === 'yes'
  const paint = () => {
    document.getElementById('mute').style.display = muted ? '' : 'none'
    button.setAttribute('aria-pressed', String(!muted))
    button.title = muted
      ? 'Enable music and sound (M)'
      : 'Mute music and sound (M)'
  }
  paint()
  function note(
    hz,
    length,
    level = 0.1,
    at = ctx?.currentTime,
    attack = 0.022,
    type = 'sine',
    pan = 0,
    destination = scoreBus,
  ) {
    if (!ctx || muted) return
    const voice = ctx.createOscillator(),
      env = ctx.createGain(),
      p = ctx.createStereoPanner()
    voice.type = type
    voice.frequency.value = hz
    p.pan.value = pan
    voice.connect(env).connect(p).connect(destination)
    env.gain.setValueAtTime(0, at)
    env.gain.linearRampToValueAtTime(level, at + attack)
    env.gain.exponentialRampToValueAtTime(0.0001, at + length)
    voice.start(at)
    voice.stop(at + length)
  }
  const chords = [
    [0, 7, 14, 15, 22],
    [-4, 3, 10, 15, 19],
    [-9, -2, 7, 12, 15],
    [-2, 5, 12, 14, 21],
    [-5, 2, 7, 10, 14],
    [-4, 3, 10, 15, 22],
    [0, 7, 14, 19, 22],
    [-2, 5, 10, 14, 17],
  ]
  function compose() {
    if (action || muted || ctx.state !== 'running') return
    next = Math.max(ctx.currentTime, next)
    while (next < ctx.currentTime + 0.32) {
      const bar = Math.floor(step / 8),
        beat = step % 8,
        tones = chords[(bar + chapter * 2) % 8]
      const hz = (n) => 110 * 2 ** ((n + [0, 5, -2][chapter]) / 12)
      if (!beat) {
        tones.forEach((n, i) => {
          note(hz(n), 8, 0.079 - i * 0.009, next, 0.85, 'sine', (i - 2) * 0.28)
          note(hz(n) * 1.003, 7, 0.025, next, 1.6, 'triangle', (2 - i) * 0.32)
        })
        note(hz(tones[0]) / 2, 5, 0.12, next, 0.16)
      }
      const motif = [
        [2, -1, 4, 3, -1, 1, -1, 2],
        [3, 2, -1, 1, 4, -1, 3, -1],
        [4, -1, 2, 3, 1, 2, -1, -1],
      ][(bar + chapter) % 3][beat]
      if (motif >= 0) {
        const f = hz(tones[motif] + 12)
        note(f, 3.8, 0.071, next, 0.032, 'sine', -0.32)
        note(f * 2.006, 1.3, 0.016, next)
        note(f, 3, 0.025, next + 0.56, 0.06, 'sine', 0.56)
      }
      step++
      next += 0.47
    }
  }
  const samples = new Map()
  const files = [
    'shot',
    'blast',
    'impact',
    'boost',
    'swoop',
    'alarm',
    'overload',
  ]
  let current = '',
    music,
    boosting = false
  function effect(name, volume = 0.3, rate = 1, pan = 0) {
    if (!ctx || muted || !samples.has(name)) return
    const src = ctx.createBufferSource(),
      amp = ctx.createGain(),
      stereo = ctx.createStereoPanner()
    src.buffer = samples.get(name)
    src.playbackRate.value = rate
    amp.gain.value = volume
    stereo.pan.value = pan
    src.connect(amp).connect(stereo).connect(combatBus)
    src.start()
  }
  // Reuse the engine noise buffer for brief, spatialized contact sounds.
  function scrape(stone, pan) {
    const source = ctx.createBufferSource()
    source.buffer = air.buffer
    const filter = ctx.createBiquadFilter()
    filter.type = 'bandpass'
    filter.frequency.value = stone ? 1200 : 3200
    filter.Q.value = stone ? 0.65 : 2.5
    const env = ctx.createGain(),
      stereo = ctx.createStereoPanner()
    stereo.pan.value = pan
    const now = ctx.currentTime
    env.gain.setValueAtTime(0, now)
    env.gain.linearRampToValueAtTime(stone ? 0.11 : 0.08, now + 0.005)
    env.gain.exponentialRampToValueAtTime(0.0001, now + (stone ? 0.34 : 0.14))
    source.connect(filter).connect(env).connect(stereo).connect(combatBus)
    source.start(now, now % 2)
    source.stop(now + 0.36)
  }
  // Keep cues short and leave space for threat information during rapid fire.
  let nextLaunch = 0,
    nextApproach = 0,
    nextWarning = Array(9).fill(0),
    nextHit = 0,
    nextPass = 0
  function signal(event, pan = 0, kind = 0) {
    if (!ctx || muted || paused) return
    const now = ctx.currentTime
    const ping = (frequency, duration, level, delay = 0, type = 'sine') =>
      note(frequency, duration, level, now + delay, 0.004, type, pan, effects)
    if (event === 'hit' || event === 'precision') {
      if (now < nextHit) return
      nextHit = now + 0.105
      ping(810, 0.057, 0.047, 0, 'triangle')
      if (event === 'precision') ping(1620, 0.085, 0.047, 0.016)
    } else if (event === 'launch') {
      if (now < nextLaunch) return
      nextLaunch = now + 0.8
      ping(260, 0.1, 0.052, 0, 'triangle')
      ping(156, 0.14, 0.047, 0.038, 'triangle')
    } else if (event === 'proximity') {
      if (now < nextApproach) return
      nextApproach = now + 1.5
      ping(710, 0.12, 0.11)
      ping(710, 0.12, 0.11, 0.136)
    } else if (event === 'gravel') {
      scrape(true, pan)
      for (let i = 0; i < 6; i++)
        ping(
          [92, 167, 74, 211, 125, 63][i],
          0.135,
          0.078,
          i * 0.048,
          'triangle',
        )
    } else if (event === 'hull') {
      scrape(false, pan)
      for (const f of [118, 251, 413, 655]) ping(f, 0.62, 0.108)
    } else if (event === 'pass') {
      if (now < nextPass) return
      nextPass = now + 0.32
      effect('swoop', 0.14, 2.2, pan)
    } else if (event === 'pickup') {
      const motifs = [
        [440, 660, 880, 1320],
        [523, 659, 784],
        [988, 740, 494],
        [659, 988, 659, 988],
        [880, 659, 440, 330],
        [784, 988, 1175, 1568],
      ]
      motifs[kind].forEach((n, i) =>
        ping(
          n,
          0.24,
          0.08,
          i * (kind === 4 ? 0.09 : 0.053),
          kind === 0 || kind === 3 ? 'triangle' : 'sine',
        ),
      )
    } else if (event === 'repair') {
      ping(330, 0.14, 0.05)
      ping(495, 0.16, 0.04, 0.09)
    } else if (event === 'blink') {
      ping(1175, 0.08, 0.038, 0, 'triangle')
      ping(294, 0.18, 0.05, 0.04)
    } else if (event === 'warning' || event === 'critical') {
      if (event === 'warning' && now < nextWarning[kind]) return
      if (event === 'warning')
        nextWarning[kind] = now + (kind === 1 ? 1.5 : 0.48)
      const gain = scoreBus.gain
      gain.cancelScheduledValues(now)
      gain.setTargetAtTime(0.49, now, 0.028)
      gain.setTargetAtTime(1, now + 0.64, 0.21)
      // Thin the engine and sample bed during tells, independently of the effects slider.
      const bed = combatBus.gain
      bed.cancelScheduledValues(now)
      bed.setTargetAtTime(0.42, now, 0.018)
      bed.setTargetAtTime(1, now + 0.52, 0.14)
      const tones =
        event === 'critical'
          ? [554, 415, 277]
          : [
              [440, 554, 659],
              [880, 587, 880],
              [392, 784, 1175],
              [932, 311, 622],
              [330, 831, 415],
              [698, 523, 784], // Queen spiral
              [370, 740, 370], // Twins crossfire
              [247, 392, 622], // surviving Twin
              [1175, 880, 587], // icefall
            ][kind]
      // Distinguish hazards by rhythm as well as pitch, even on mono speakers.
      const [offsets, duration, wave] =
        event === 'critical'
          ? [[0, 0.16, 0.32], 0.22, 'triangle']
          : [
              [[0, 0.137, 0.274], 0.21, 'triangle'],
              [[0, 0.075, 0.27], 0.13, 'triangle'],
              [[0, 0.22, 0.27], 0.2, 'sine'],
              [[0, 0.09, 0.2], 0.18, 'sine'],
              [[0, 0.18, 0.25], 0.14, 'triangle'],
              [[0, 0.16, 0.24], 0.19, 'sine'],
              [[0, 0.15, 0.21], 0.14, 'sine'],
              [[0, 0.21, 0.3], 0.2, 'triangle'],
              [[0, 0.12, 0.18], 0.15, 'triangle'],
            ][kind]
      tones.forEach((n, i) => ping(n, duration, 0.128, offsets[i], wave))
    } else if (event === 'plate') {
      ;[523, 784, 1046].forEach((n, i) => ping(n, 0.24, 0.105, i * 0.075))
    } else if (event === 'clear') {
      ;[330, 494, 659, 740, 988].forEach((n, i) =>
        ping(n, 0.55, 0.095, i * 0.068, 'triangle'),
      )
    }
  }
  // Keep only one decoded local track, even during a long campaign.
  let selected = '',
    decoded = null
  function localCue(track) {
    if (!ctx || !track) return ''
    if (selected !== track.id) {
      selected = track.id
      decoded = null
      track.file
        .arrayBuffer()
        .then((data) => ctx.decodeAudioData(data))
        .then((buffer) => {
          if (selected === track.id) decoded = buffer
        })
        .catch(() => {
          if (selected === track.id)
            document.getElementById('songsStatus').textContent =
              'Unable to play ' + track.file.name + ' · Using original score'
        })
    }
    return decoded ? selected : ''
  }
  // Retain one region alongside the shared boss score. A fading source
  // holds its own buffer until the end of its crossfade.
  let wanted = ''
  async function requestRegion(name) {
    if (!ctx || muted || wanted === name) return
    wanted = name
    for (const key of regional) if (key !== name) samples.delete(key)
    try {
      const response = await fetch(scores['./media/' + name + '.mp3'])
      if (!response.ok) throw new Error(response.statusText)
      const buffer = await ctx.decodeAudioData(await response.arrayBuffer())
      if (wanted === name) samples.set(name, buffer)
    } catch (error) {
      if (wanted === name) {
        console.warn('Regional score unavailable', name, error)
        setTimeout(() => {
          if (wanted === name) wanted = ''
        }, 10000)
      }
    }
  }
  function cue(name) {
    if (name === current || !ctx) return
    const buffer = name === selected ? decoded : samples.get(name)
    if (name && !buffer) return
    if (music) {
      music.gain.gain.cancelScheduledValues(ctx.currentTime)
      music.gain.gain.setValueAtTime(music.gain.gain.value, ctx.currentTime)
      music.gain.gain.linearRampToValueAtTime(0, ctx.currentTime + 2.5)
      music.src.stop(ctx.currentTime + 2.6)
      music = null
    }
    current = name
    if (!name) return
    const src = ctx.createBufferSource(),
      gain = ctx.createGain()
    src.buffer = buffer
    src.loop = true
    src.connect(gain).connect(scoreBus)
    gain.gain.value = 0
    gain.gain.setValueAtTime(0, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(
      name === selected ? 0.38 : 0.68,
      ctx.currentTime + 2.5,
    )
    src.start()
    music = { gain, src }
  }
  function start() {
    if (muted) return
    if (!ctx) {
      ctx = new AudioContext()
      files.forEach(async (name) => {
        try {
          const response = await fetch(
            media[name] || './audio/' + name + '.wav',
          )
          samples.set(
            name,
            await ctx.decodeAudioData(await response.arrayBuffer()),
          )
        } catch (err) {
          console.warn('Audio load failed', name, err)
        }
      })
      mix = ctx.createGain()
      mix.gain.value = paused ? 0 : volume
      const output = ctx.createGain()
      output.gain.value = 0.8
      mix
        .connect(ctx.createDynamicsCompressor())
        .connect(output)
        .connect(ctx.destination)
      scoreBus = ctx.createGain()
      scoreBus.connect(musicChannel())
      effects = effectsChannel()
      drive = ctx.createGain()
      drive.gain.value = 0.025
      combatBus = ctx.createGain()
      combatBus.connect(effects)
      drive.connect(combatBus)
      motor = ctx.createOscillator()
      motor.type = 'triangle'
      motor.frequency.value = 52
      motor.connect(drive)
      motor.start()
      air = ctx.createBufferSource()
      air.buffer = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
      const noiseSamples = air.buffer.getChannelData(0)
      for (let i = 0; i < noiseSamples.length; i++)
        noiseSamples[i] = Math.random() * 2 - 1
      cutoff = ctx.createBiquadFilter()
      cutoff.frequency.value = 230
      air.loop = true
      air.connect(cutoff).connect(drive)
      air.start()
      next = ctx.currentTime
      setInterval(compose, 110)
    }
    if (ctx.state !== 'running') ctx.resume().then(compose)
    else compose()
  }
  function toggle() {
    muted = !muted
    localStorage.setItem('echo-mute', muted ? 'yes' : 'no')
    paint()
    start()
    if (ctx)
      mix.gain.setTargetAtTime(
        muted || paused ? 0 : volume,
        ctx.currentTime,
        0.035,
      )
    effectNote(392, 1.7)
  }
  function effectNote(hz, length, level) {
    note(hz, length, level, ctx?.currentTime, 0.022, 'sine', 0, effects)
  }
  button.onclick = toggle
  window.addEventListener('pointerdown', (e) => {
    if (!button.contains(e.target)) start()
  })
  window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyM') start()
  })
  return {
    start,
    signal,
    note: effectNote,
    toggle,
    pause(on) {
      paused = on
      pack.pause(on)
      if (ctx)
        mix.gain.setTargetAtTime(
          muted || paused ? 0 : volume,
          ctx.currentTime,
          0.018,
        )
    },
    effect,
    update(power, sector, fighting, boss, phase) {
      // Keep the regional loop through the brief pre-flight idle state.
      const track =
        phase === 'title'
          ? local(true, sector)
          : (fighting || phase === 'play') && !boss
            ? local(false, sector)
            : null
      if (!track) {
        selected = ''
        decoded = null
      }
      const custom = localCue(track)
      const region = regional[sector]
      const index =
        phase === 'title'
          ? 0
          : fighting || phase === 'play'
            ? boss
              ? 7
              : sector + 1
            : -1
      const streaming =
        ctx &&
        !paused &&
        pack.update(ctx, scoreBus, custom || muted ? -1 : index, sector)
      if (fighting && !boss && !custom && !streaming) requestRegion(region)
      cue(
        streaming
          ? ''
          : custom || (fighting ? (boss ? 'overload' : region) : ''),
      )
      action = fighting || !!custom || !!streaming
      if (power > 0.55 && !boosting) effect('boost', 0.37)
      boosting = power > 0.55
      chapter = sector % 3
      if (!ctx || muted) return
      drive.gain.setTargetAtTime(0.018 + 0.125 * power, ctx.currentTime, 0.12)
      cutoff.frequency.setTargetAtTime(
        210 + power * 2200,
        ctx.currentTime,
        0.19,
      )
      motor.frequency.setTargetAtTime(48 + power * 62, ctx.currentTime, 0.16)
    },
  }
}
