import shotUrl from './media/shot.wav?url'
import { playlist } from './playlist.js'
// One transport for the score, engine and signal returns.
export function soundtrack(button) {
  const local = playlist()
  let ctx,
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
  const display = () =>
    (document.getElementById('level').textContent = slider.value + '%')
  display()
  slider.oninput = () => {
    volume = Number(slider.value) / 100
    localStorage.setItem('echo-volume', slider.value)
    display()
    if (muted && volume) toggle()
    if (ctx)
      mix.gain.setTargetAtTime(paused ? 0 : volume, ctx.currentTime, 0.06)
  }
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
  ) {
    if (!ctx || muted) return
    const voice = ctx.createOscillator(),
      env = ctx.createGain(),
      p = ctx.createStereoPanner()
    voice.type = type
    voice.frequency.value = hz
    p.pan.value = pan
    voice.connect(env).connect(p).connect(mix)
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
    'pursuit',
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
    src.connect(amp).connect(stereo).connect(mix)
    src.start()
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
    src.connect(gain).connect(mix)
    gain.gain.value = 0
    gain.gain.setValueAtTime(0, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(
      name === selected ? 0.38 : 0.58,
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
          const type = ['pursuit', 'overload'].includes(name) ? 'mp3' : 'wav'
          const response = await fetch(
            name === 'shot' ? shotUrl : './audio/' + name + '.' + type,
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
      mix.connect(ctx.createDynamicsCompressor()).connect(ctx.destination)
      drive = ctx.createGain()
      drive.gain.value = 0.025
      drive.connect(mix)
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
    note(392, 1.7)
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
    note,
    toggle,
    pause(on) {
      paused = on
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
      cue(custom || (fighting ? (boss ? 'overload' : 'pursuit') : ''))
      action = fighting || !!custom
      if (power > 0.55 && !boosting) effect('boost', 0.37)
      boosting = power > 0.55
      chapter = sector % 3
      if (!ctx || muted) return
      drive.gain.setTargetAtTime(0.021 + 0.18 * power, ctx.currentTime, 0.12)
      cutoff.frequency.setTargetAtTime(
        210 + power * 2200,
        ctx.currentTime,
        0.19,
      )
      motor.frequency.setTargetAtTime(48 + power * 62, ctx.currentTime, 0.16)
    },
  }
}
