import { album, encounters } from './score-list.js'

// Stream the private recordings through the same gain and warning ducking
// as the built-in score. Decoding the whole boss mix would exceed 1 GB.
export function localScore() {
  const toggle = document.getElementById('localPack')
  const status = document.getElementById('scoreCreditState')
  let available = []
  let stream
  let files = []
  const failed = new Set()
  toggle.checked = localStorage.getItem('echo-pack') !== 'off'
  function describe() {
    const count = album.filter(
      (_, i) => (files[i] || available[i]) && !failed.has(i),
    ).length
    document.getElementById('localPackOption').hidden = !count && !failed.size
    status.textContent =
      count && toggle.checked
        ? count +
          ' of ' +
          album.length +
          ' recordings available on this device. Imported tracks take priority.'
        : 'Optional recordings listed below. The original score plays when local music is unavailable or disabled.'
  }
  toggle.onchange = () => {
    localStorage.setItem('echo-pack', toggle.checked ? 'on' : 'off')
    describe()
  }
  describe()
  fetch('/local-score.json')
    .then((r) => r.json())
    .then((list) => {
      if (Array.isArray(list)) available = list
      describe()
    })
    .catch(() => {})
  function setFiles(list) {
    files = list
    failed.clear()
    describe()
  }
  function enable(on) {
    toggle.checked = on
    toggle.onchange()
  }
  function fadeOut(item) {
    const { ctx, gain, audio } = item
    gain.gain.cancelScheduledValues(ctx.currentTime)
    gain.gain.setTargetAtTime(0, ctx.currentTime, 0.32)
    setTimeout(() => {
      audio.pause()
      if (item.file) URL.revokeObjectURL(audio.src)
      audio.removeAttribute('src')
      audio.load()
      gain.disconnect()
    }, 1800)
  }
  function update(ctx, bus, index, sector) {
    const file = files[index]
    const id =
      (file || available[index]) && !failed.has(index) && toggle.checked
        ? index === 7
          ? 'boss-' + sector
          : album[index][0]
        : ''
    if (stream?.id !== id || stream?.file !== file) {
      if (stream) fadeOut(stream)
      stream = null
      if (!id) return false
      const audio = new Audio()
      const gain = ctx.createGain()
      gain.gain.value = 0
      ctx.createMediaElementSource(audio).connect(gain).connect(bus)
      const item = (stream = { id, audio, gain, ctx, file })
      const fail = (error) => {
        if (error?.name === 'AbortError' && audio.paused) return
        if (stream !== item) return
        failed.add(index)
        describe()
      }
      audio.loop = true
      audio.onerror = fail
      audio.src = file
        ? URL.createObjectURL(file)
        : '/local-score/' + index + '.m4a'
      if (index === 7) audio.currentTime = encounters[sector][2]
      audio.onplaying = () => {
        if (stream !== item) return
        item.ready = true
        gain.gain.setTargetAtTime(0.56, ctx.currentTime, 0.55)
      }
      audio.play().catch(fail)
    }
    return !!stream?.ready
  }
  function pause(on) {
    const item = stream
    if (!item) return
    if (on) item.audio.pause()
    else item.audio.play().catch((error) => item.audio.onerror(error))
  }
  return { update, pause, setFiles, enable }
}
