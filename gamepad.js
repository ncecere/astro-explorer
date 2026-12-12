// Standard Gamepad layout. Use analog input in flight and edge-triggered
// buttons in menus so holding confirm never buys the next upgrade.
export function controller({
  dialog,
  phase,
  pause,
  suspend,
  launch,
  roll,
  cycle,
  skipGate,
  audio,
  refreshTip,
  manualOnly,
}) {
  const $ = (id) => document.getElementById(id)
  const pad = { turn: 0, lift: 0, held: new Set(), poll }
  const states = new Map()
  let current,
    used = false,
    screen = '',
    direction = 0,
    repeatAt = 0
  const hints = [
    ...document.querySelectorAll('#keys span:not(.extraKey) kbd'),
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
    'A / × · Boost    B / ○ · Brake    X / □ · Next target    R3 · Skip gate',
    'LB / L1 and RB / R1 · Roll left and right',
    'A / × · Select    B / ○ · Back',
    'Y / △ · Mute    Menu / Options · Pause',
    keyboard.at(-1).replace('Hold R ', 'Hold LT / L2 '),
  ]
  function refreshHelp() {
    const on = document.body.classList.contains('gamepad')
    const rows = dialog.querySelectorAll('article')
    rows[1].textContent = manualOnly()
      ? on
        ? 'RT / R2 · Fire    Manual aim'
        : 'Space or click · Fire    Manual aim'
      : (on ? labels : keyboard)[10]
    $('brakeKey').textContent = on ? 'B' : 'C'
    $('cycleKey').textContent = on ? 'X' : 'T'
    $('bindings').textContent = on ? 'Controller' : 'Keyboard & mouse'
    rows.forEach((row, index) => {
      const text =
        index === 1 ? row.textContent : (on ? labels : keyboard)[index + 9]
      row.replaceChildren()
      for (const item of text
        .trim()
        .replace(/·\s+/g, '· ')
        .split(/\s{2,}(?:\/\s+)?/)) {
        const [key, action] = item.split(' · ')
        if (action) {
          const cap = document.createElement('kbd')
          cap.textContent = key
          row.append(cap)
        }
        const label = document.createElement('span')
        label.textContent = action || key
        row.append(label)
      }
    })
    dialog.querySelector('p').textContent = manualOnly()
      ? 'Daily challenge · Manual aim only. Gold brackets earn 35% more damage and 50% more elimination points. Watch the red arc for incoming shots.'
      : (on ? labels : keyboard).at(-1)
  }
  pad.refreshHelp = refreshHelp
  function prompts(on) {
    if (document.body.classList.contains('gamepad') === on) return
    document.body.classList.toggle('gamepad', on)
    hints.forEach((el, i) => (el.textContent = (on ? labels : keyboard)[i]))
    refreshHelp()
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
    states.delete(current)
    current = undefined
    reset()
    if (used) suspend()
    used = false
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
    // A second controller can take over with a new press or stick movement.
    // Compare each pad to its own previous frame, not the other player's.
    let chosen, first, activePad
    for (const device of devices) {
      if (!device?.connected || device.mapping !== 'standard') continue
      const prev = states.get(device.index)
      const buttons = device.buttons.map((b) => b.pressed || b.value > 0.32)
      const tilted = Math.hypot(device.axes[0] || 0, device.axes[1] || 0) > 0.36
      const hit = (i) => buttons[i] && !prev?.buttons[i]
      const intent = buttons.some((_, i) => hit(i)) || (tilted && !prev?.tilted)
      states.set(device.index, { buttons, tilted })
      const sample = { device, buttons, hit }
      first ??= sample
      if (device.index === current) activePad = sample
      if (intent) chosen = sample
    }
    if (!first) return
    const { device, buttons, hit } = chosen ?? activePad ?? first
    const fresh = current === undefined
    current = device.index
    if (chosen) used = true
    const [x = 0, y = 0] = device.axes
    const radius = Math.hypot(x, y)
    const strength = Math.min(1, Math.max(0, (radius - 0.16) / 0.84))
    const gain = strength ** 1.35 / (radius || 1)
    if (fresh || chosen || strength > 0.13) prompts(true)
    reset()
    if (
      !document.body.classList.contains('gamepad') &&
      !buttons.some(Boolean) &&
      !strength
    )
      return
    const mode = $('credits').open
      ? 'credits'
      : dialog.open
        ? 'options'
        : phase()
    if (mode === 'intro') {
      if (hit(0) || hit(1) || hit(9)) $('cinematic').click()
      return
    }
    if (mode === 'credits' && (hit(1) || hit(9))) {
      $('credits').close()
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
      if (hit(2)) cycle()
      if (hit(11)) skipGate()
      if (hit(4) || hit(5)) roll(hit(4) ? -1 : 1)
      screen = mode
      return
    }
    if (mode === 'countdown' && hit(0)) launch()
    const selectors = {
      title: '#play,#daily,#replay,#sound,#help,#creditsButton',
      credits: '#credits button,#credits summary,#credits a',
      options: 'dialog:not(#credits) :is(input,select,button,summary)',
      upgrade: '#choices button',
      end: '#result button',
    }
    if (!selectors[mode]) {
      screen = mode
      return
    }
    const items = Array.from(document.querySelectorAll(selectors[mode])).filter(
      (el) =>
        !el.disabled &&
        el.getClientRects().length &&
        (el.tagName === 'SUMMARY' || !el.closest('details:not([open])')),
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
      if (!vertical && (active?.type === 'range' || active === $('quality'))) {
        if (active?.type === 'range')
          active.value = Number(active.value) + step * 5
        else
          active.selectedIndex = Math.max(
            0,
            Math.min(active.length - 1, active.selectedIndex + step),
          )
        active.dispatchEvent(
          new Event(active?.type === 'range' ? 'input' : 'change'),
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
