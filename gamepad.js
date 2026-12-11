// Standard Gamepad layout. Use analog input in flight and edge-triggered
// buttons in menus so holding confirm never buys the next upgrade.
export function controller({
  dialog,
  phase,
  pause,
  suspend,
  launch,
  roll,
  audio,
  refreshTip,
}) {
  const $ = (id) => document.getElementById(id)
  const pad = { turn: 0, lift: 0, held: new Set(), poll }
  let current,
    previous = [],
    screen = '',
    direction = 0,
    repeatAt = 0
  const hints = [
    ...document.querySelectorAll('#keys kbd'),
    document.querySelector('#play kbd'),
    document.querySelector('#countdown small'),
    document.querySelector('#cinematic button'),
    ...dialog.querySelectorAll('article'),
    dialog.querySelector('p'),
  ]
  const keyboard = hints.map((el) => el.textContent)
  const labels = [
    'Stick',
    'RT',
    'LT',
    'LB',
    'RB',
    'A',
    'A / ×',
    'A / × to launch now',
    'Skip intro · A / ×',
    'Left stick · Steer   /   D-pad · Navigate',
    'RT / R2 · Fire    LT / L2 · Track target',
    'A / × · Boost    B / ○ · Brake',
    'LB / L1 and RB / R1 · Roll left and right',
    'A / × · Select    B / ○ · Back',
    'Y / △ · Mute    Menu / Options · Pause',
    keyboard.at(-1).replace('Hold R ', 'Hold LT / L2 '),
  ]
  function prompts(on) {
    if (document.body.classList.contains('gamepad') === on) return
    document.body.classList.toggle('gamepad', on)
    hints.forEach((el, i) => (el.textContent = (on ? labels : keyboard)[i]))
    screen = ''
    if (phase() === 'countdown') refreshTip()
    if (on) audio.start()
  }
  for (const event of ['keydown', 'pointerdown'])
    addEventListener(event, () => prompts(false))
  function reset() {
    pad.turn = pad.lift = 0
    pad.held.clear()
  }
  function disconnect() {
    if (current === undefined) return
    current = undefined
    previous = []
    reset()
    if (document.body.classList.contains('gamepad')) suspend()
    prompts(false)
  }
  addEventListener('gamepaddisconnected', (e) => {
    if (e.gamepad.index === current) disconnect()
  })
  function poll(now) {
    if (!navigator.getGamepads || document.hidden || !document.hasFocus())
      return
    let devices
    try {
      devices = navigator.getGamepads()
    } catch {
      pad.poll = () => {}
      return
    }
    if (current !== undefined && !devices[current]?.connected) disconnect()
    const device =
      devices[current] ??
      Array.from(devices).find((p) => p?.connected && p.mapping === 'standard')
    if (!device) return
    const fresh = current === undefined
    current = device.index
    const buttons = device.buttons.map((b) => b.pressed || b.value > 0.32)
    const hit = (i) => buttons[i] && !last[i]
    const last = previous
    previous = buttons
    const [x = 0, y = 0] = device.axes
    const radius = Math.hypot(x, y)
    const strength = Math.min(1, Math.max(0, (radius - 0.16) / 0.84))
    const gain = strength ** 1.35 / (radius || 1)
    if (fresh || buttons.some((_, i) => hit(i)) || strength > 0.13)
      prompts(true)
    reset()
    if (!document.body.classList.contains('gamepad')) return
    const mode = dialog.open ? 'options' : phase()
    if (mode === 'intro') {
      if (hit(0) || hit(1) || hit(9)) $('cinematic').click()
      return
    }
    if (hit(9) || (mode === 'options' && hit(1))) {
      if (dialog.open) dialog.close()
      else pause()
      screen = ''
      return
    }
    if (hit(3)) audio.toggle()
    if (mode === 'play') {
      pad.turn = -x * gain
      pad.lift = -y * gain
      if (strength > 0) pad.held.add('PadStick')
      if (buttons[7]) pad.held.add('Space')
      if (buttons[6]) pad.held.add('KeyR')
      if (buttons[0]) pad.held.add('ShiftLeft')
      if (buttons[1]) pad.held.add('KeyC')
      if (hit(4) || hit(5)) roll(hit(4) ? -1 : 1)
      screen = mode
      return
    }
    if (mode === 'countdown' && hit(0)) launch()
    const selectors = {
      title: '#play,#daily,#replay,#sound,#help',
      options: 'dialog input,dialog select,dialog button',
      upgrade: '#choices button',
      end: '#result button',
    }
    if (!selectors[mode]) {
      screen = mode
      return
    }
    const items = Array.from(document.querySelectorAll(selectors[mode])).filter(
      (el) => !el.disabled && el.getClientRects().length,
    )
    if (!items.length) return
    if (screen !== mode) {
      screen = mode
      direction = 0
      const first =
        mode === 'title'
          ? $('play')
          : mode === 'options'
            ? $('resume')
            : items[0]
      first.focus()
    }
    const active = document.activeElement
    const horizontal = buttons[15]
      ? 1
      : buttons[14]
        ? -1
        : Math.abs(x) > 0.61
          ? Math.sign(x)
          : 0
    const vertical = buttons[13]
      ? 1
      : buttons[12]
        ? -1
        : Math.abs(y) > 0.61
          ? Math.sign(y)
          : 0
    const next = vertical * 2 || horizontal
    if (next && (next !== direction || now >= repeatAt)) {
      repeatAt = now + (direction === next ? 145 : 375)
      const step = Math.sign(next)
      if (!vertical && (active === $('volume') || active === $('quality'))) {
        if (active === $('volume'))
          active.value = Number(active.value) + step * 5
        else
          active.selectedIndex = Math.max(
            0,
            Math.min(active.length - 1, active.selectedIndex + step),
          )
        active.dispatchEvent(
          new Event(active === $('volume') ? 'input' : 'change'),
        )
      } else
        items[
          (items.indexOf(active) + step + items.length) % items.length
        ].focus()
    }
    direction = next
    if (hit(0) && items.includes(document.activeElement)) {
      if (document.activeElement === $('quality')) {
        const q = $('quality')
        q.selectedIndex = (q.selectedIndex + 1) % q.length
        q.dispatchEvent(new Event('change'))
      } else document.activeElement.click()
    }
  }
  return pad
}
