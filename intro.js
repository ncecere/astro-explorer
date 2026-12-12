import filmUrl from './media/port-mercy.mp4?url'

// Watch state belongs to this cut. Old installations used a generic flag.
export const filmKey = 'echo-intro-port-mercy-14'
// The movie has its own stereo score. Keep the game bus silent during playback.
export function opening(audio, done) {
  const panel = document.querySelector('#cinematic')
  const video = panel.querySelector('video')
  let timeout,
    generation = 0
  const sync = () => {
    video.volume = Number(document.querySelector('#volume').value) / 100
    video.muted =
      document.querySelector('#sound').getAttribute('aria-pressed') !== 'true'
  }
  function finish(skipped = false) {
    if (panel.hidden) return
    generation++
    clearTimeout(timeout)
    panel.hidden = true
    if (skipped === true || video.currentTime > 0 || video.ended)
      localStorage.setItem(filmKey, 'seen')
    video.pause()
    video.removeAttribute('src')
    video.load()
    audio.pause(false)
    done()
  }
  panel.onclick = () => finish(true)
  video.onended = finish
  video.onerror = finish
  // Only time out stalled playback. Slow connections can take more than 43s.
  function watchdog() {
    clearTimeout(timeout)
    if (!panel.hidden) timeout = setTimeout(finish, 8000)
  }
  video.ontimeupdate = watchdog
  addEventListener(
    'keydown',
    (e) => {
      if (panel.hidden) return
      e.stopImmediatePropagation()
      e.preventDefault()
      if (e.repeat) return
      if (e.code === 'KeyM') {
        audio.toggle()
        sync()
      }
      if (['Escape', 'Enter', 'Space'].includes(e.code)) finish(true)
    },
    true,
  )
  return () => {
    const id = ++generation
    panel.hidden = false
    audio.pause(true)
    sync()
    video.src = filmUrl
    watchdog()
    video.play().catch(async (error) => {
      if (id !== generation) return
      // Controller presses may not grant browser permission for audible video.
      if (error.name === 'NotAllowedError' && !video.muted) {
        video.muted = true
        try {
          await video.play()
          return
        } catch {
          if (id !== generation) return
        }
      }
      finish()
    })
  }
}
