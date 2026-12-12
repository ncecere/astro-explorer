import { credits } from './credits.js'
import { version } from './package.json'
import { controller } from './gamepad.js'
import { exhaust } from './effects.js'
import { finishFleet } from './hull.js'
import { opening, filmKey } from './intro.js'
import {
  day,
  dailyRegion,
  dailyRule,
  rules,
  seededRandom,
  recordKey,
} from './challenge.js'
import { lighting } from './lighting.js'
import { routes } from './routes.js'
import { battle } from './combat.js'
import { soundtrack } from './audio.js'
import { regions, upgrades } from './campaign.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { cosmos, glowMap, glow, V, mesh, random } from './cosmos.js'
import { tunnel } from './transit.js'
const $ = (id) => document.getElementById(id)
const renderer = new T.WebGLRenderer({
  antialias: false,
  powerPreference: 'high-performance',
})
document.body.append(renderer.domElement)
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(62, 1, 0.1, 12000)
function resize() {
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.6))
  renderer.setSize(innerWidth, innerHeight)
  camera.aspect = innerWidth / innerHeight
  camera.updateProjectionMatrix()
}
resize()
addEventListener('resize', resize)
const sky = cosmos(renderer, scene)
const sun = new T.DirectionalLight(0xffd8a0, 5.15)
sun.position.set(-5, 3.4, -3)
const fill = new T.DirectionalLight(0x9bcdff, 1.55)
fill.position.set(4, 1, 4)
scene.add(sun, fill, new T.HemisphereLight(0xb5caff, 0x554458, 0.69))
const rimLight = new T.DirectionalLight(0xffb85f, 2.65)
rimLight.position.set(-0.8, 0.15, -1)
scene.add(rimLight)
const craft = new T.Group(),
  pilot = new T.Group()
scene.add(pilot)
pilot.add(craft)
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
// Let Vite fingerprint every hull. Title and flight share the same loaded Skiff.
const modelURLs = import.meta.glob('./models/*.glb', {
  eager: true,
  query: '?url',
  import: 'default',
})
const fleet = {}
const entries = Object.entries(modelURLs)
async function loadHull([path, url]) {
  const name = path.split('/').pop().slice(0, -4)
  if (!fleet[name]) fleet[name] = (await loader.loadAsync(url)).scene
  $('ready').textContent =
    'Loading fleet · ' + Object.keys(fleet).length + '/' + entries.length
}
while (Object.keys(fleet).length < entries.length) {
  await Promise.allSettled(entries.map(loadHull))
  if (Object.keys(fleet).length === entries.length) break
  $('ready').textContent = 'Fleet offline · Retry'
  $('play').disabled = false
  await new Promise((resolve) => {
    $('play').onclick = resolve
  })
  $('play').disabled = true
  $('play').onclick = null
  $('ready').textContent = 'Reconnecting…'
}
finishFleet(fleet)
const ship = fleet.skiff
const { composer, update: lightFrame } = lighting(
  renderer,
  scene,
  camera,
  craft,
)
ship.traverse((o) => {
  if (o.material?.name === 'Plasma')
    o.material = new T.MeshBasicMaterial({
      color: new T.Color(1.05, 1.62, 1.96),
    })
})
craft.add(ship)
const jets = [-1, 1].map((s) => {
  const g = glow(craft, 0x39bbff, 1.65, s * 1.04, 0.04, 2.04, 0.58)
  const flame = mesh(
    craft,
    new T.CylinderGeometry(0.012, 0.215, 1, 32, 8, true),
    exhaust(),
    s * 1.04,
    0.04,
    2,
  )
  flame.rotation.x = Math.PI / 2
  return { g, flame }
})
const dust = new T.BufferGeometry(),
  coords = Float32Array.from({ length: 1500 }, () => random() * 160 - 80)
dust.setAttribute('position', new T.BufferAttribute(coords, 3))
const specks = new T.Points(
  dust,
  new T.PointsMaterial({
    map: glowMap,
    size: 0.085,
    color: 0xb9dfff,
    transparent: true,
    opacity: 0.67,
  }),
)
scene.add(specks)
$('buildVersion').textContent = 'v' + version
const dialog = document.querySelector('dialog'),
  keys = new Set()
const sensitivity = $('sensitivity')
sensitivity.value = localStorage.getItem('echo-sensitivity') || '100'
sensitivity.oninput = () => {
  const fraction =
    (sensitivity.valueAsNumber - sensitivity.min) /
    (sensitivity.max - sensitivity.min)
  sensitivity.style.setProperty('--val', 100 * fraction + '%')
  $('sensitivityValue').textContent = sensitivity.value + '%'
  localStorage.setItem('echo-sensitivity', sensitivity.value)
}
sensitivity.oninput()
$('capture').checked = localStorage.getItem('echo-capture') !== 'off'
$('capture').onchange = () =>
  localStorage.setItem('echo-capture', $('capture').checked ? 'on' : 'off')
$('invert').checked = localStorage.getItem('echo-invert') === 'true'
$('invert').onchange = () =>
  localStorage.setItem('echo-invert', $('invert').checked)
$('steady').checked =
  localStorage.getItem('echo-steady') === 'true' ||
  (localStorage.getItem('echo-steady') === null &&
    matchMedia('(prefers-reduced-motion: reduce)').matches)
$('steady').onchange = () => {
  document.body.classList.toggle('steady', $('steady').checked)
  localStorage.setItem('echo-steady', $('steady').checked)
}
$('steady').onchange()
const audio = soundtrack($('sound'))
let cameraReach = Infinity
let phase = 'title',
  clock = 0,
  t = 0,
  notice = 0,
  sector = 0,
  speed = 0,
  pitch = 0,
  yaw = 0,
  roll = 0,
  pitchRate = 0,
  yawRate = 0,
  drag = null,
  target,
  warp = false,
  choices = [],
  pending = 0
const flight = new V(),
  mouseDelta = new T.Vector2(),
  tunnelFrame = tunnel(scene)
// On compact HUDs the warning temporarily owns the notice area. Keep the
// latest message available until it has had time to be read.
const sharedNoticeArea = matchMedia('(max-width: 1050px), (max-height: 690px)')
function tickNotice(dt) {
  if (sharedNoticeArea.matches && $('warning').textContent) return
  notice -= dt
}
function say(msg, duration = 3) {
  $('message').innerHTML = msg
  $('message').style.opacity = 1
  notice = duration
}
let daily = false,
  previousBest = 0
const combat = battle(
  scene,
  pilot,
  craft,
  audio,
  say,
  fleet,
  sky.userData.rocks,
)
function screenMode(name) {
  releaseMouse()
  phase = name
  clock = 0
  document.body.dataset.phase = name
  if (name === 'title' || name === 'end') keys.clear()
  keys.delete('Mouse')
  drag = null
  $('title').hidden = name !== 'title'
  $('hangar').hidden = name !== 'upgrade'
  $('countdown').hidden = name !== 'countdown'
  $('result').hidden = name !== 'end'
  $('message').style.opacity = 0
}
function resetFlight() {
  cameraReach = Infinity
  speed = pitch = yaw = roll = pitchRate = yawRate = 0
  pilot.position.set(0, 0, 0)
  pilot.rotation.set(0, 0, 0)
  craft.visible = true
  for (const { flame, g } of jets) flame.visible = g.visible = true
  craft.rotation.set(0, 0, 0)
  craft.position.set(0, 0, 0)
  mouseDelta.set(0, 0)
  flight.set(0, 0, 0)
  camera.quaternion.identity()
}
function region(n) {
  sector = n
  sky.userData.region(n)
  $('lockKey').hidden = daily
  $('sector').textContent =
    regions[n][0].toUpperCase() + '  /  ' + String(n + 1).padStart(2, '0')
}
function title() {
  resetFlight()
  region(0)
  screenMode('title')
  $('dailyLabel').textContent = regions[dailyRegion][0] + ' · ' + dailyRule
  $('dailyInfo').textContent =
    rules[dailyRule] +
    ' · Manual aim · Best ' +
    Number(localStorage.getItem(recordKey(true)) || 0).toLocaleString()
  $('best').textContent = Number(
    localStorage.getItem('echo-best') || 0,
  ).toLocaleString()
  const search = new URLSearchParams(location.search)
  const other = Number(search.get('best'))
  const challengeDate = search.get('daily')
  const category =
    challengeDate === null
      ? 'Campaign'
      : challengeDate === day
        ? 'Daily today'
        : /^\d{4}-\d{2}-\d{2}$/.test(challengeDate)
          ? 'Past daily · ' + challengeDate
          : 'Other daily'
  $('friend').textContent =
    Number.isSafeInteger(other) && other > 0
      ? 'Friend · ' + category + ' · ' + other.toLocaleString()
      : ''
  combat.root.visible = false
}
function countdown() {
  combat.charge = 1
  screenMode('countdown')
  combat.root.visible = true
  $('next').textContent =
    (daily ? 'DAILY  /  ' : '') +
    (regions[sector][0] +
      '   /   ' +
      (combat.boss
        ? regions[sector][1]
        : combat.wave === 1
          ? routes[sector][0]
          : 'Wave 1'))
  $('seconds').textContent = '3'
  refreshTip()
}
function refreshTip() {
  const tip = combat.objective
    ? sector === 0
      ? combat.objective + ' · WASD steer · Space fire'
      : combat.objective
    : combat.wave === 1
      ? routes[sector][1]
      : daily && !combat.boss
        ? rules[dailyRule] +
          ' · Manual aim · ' +
          ($('invert').checked ? 'S / ↓ to climb' : 'W / ↑ to climb')
        : combat.boss
          ? regions[sector][2]
          : [
              ($('invert').checked ? 'S / ↓ to climb' : 'W / ↑ to climb') +
                '  ·  Space to fire  ·  R to track  ·  Q / E to roll',
              'Red arc? Roll just before impact for +350.',
              'Aim without R. Gold brackets mean precision damage.',
              'Boost past incoming fire. Hold C for tight turns.',
              'Time a roll through the shock ring to recover 16 shield.',
              'Chain kills within 4 seconds. Taking damage breaks the chain.',
            ][(sector * 2 + combat.wave) % 6]
  $('tip').textContent = document.body.classList.contains('gamepad')
    ? tip
        .replace('WASD steer', 'Stick to steer')
        .replace('W / ↑', 'Stick up')
        .replace('S / ↓', 'Stick down')
        .replace('Space', 'RT')
        .replace('Q / E', 'LB / RB')
        .replace(/\bR\b/g, 'LT')
        .replace('Hold C', 'Hold B')
        .replace('Brake (C)', 'Brake (B)')
    : tip
}
function launch(retry = false) {
  resetFlight()
  previousBest = Number(localStorage.getItem(recordKey(daily)) || 0)
  region(retry ? combat.zone : daily ? dailyRegion : 0)
  combat.daily = daily
  combat.reset(sector, retry)
  warp = false
  countdown()
}
combat.onClear = (z, w, points, build) => {
  warp = w === 2
  resetFlight()
  pending = z + Number(warp)
  $('clear').textContent =
    (warp ? 'Region' : 'Wave') +
    ' clear   /   ' +
    points.toLocaleString() +
    ' pts'
  $('destination').textContent = warp
    ? 'In transit to ' + regions[pending][0]
    : 'Upgrade your ship'
  $('subtitle').textContent = warp
    ? 'Regional refit · Choose one double upgrade'
    : w === 1 && combat.links
      ? combat.links +
        ' links · Boss bonus · ' +
        [
          'Phase cloak',
          'Overdrive',
          'Time bend',
          'Twin shot',
          'Phase cloak',
          'Overdrive',
        ][z]
      : 'Choose one upgrade for the rest of this run'
  const draw = daily ? seededRandom(w) : Math.random
  const limits = [5, 6, 5, 6, 5, 4, 5, 5, 5]
  const pool = upgrades
    .map((_, i) => i)
    .filter((i) => build[i] + (warp ? 2 : 1) <= limits[i])
  choices = []
  while (choices.length < 3)
    choices.push(...pool.splice(Math.floor(draw() * pool.length), 1))
  $('loadout').textContent =
    build
      .map((lv, i) => (lv ? upgrades[i][0] + ' ' + lv : ''))
      .filter(Boolean)
      .join('   ·   ') || 'Stock ship  ·  Choose a module'
  $('choices').replaceChildren()
  choices.forEach((id, i) => {
    const b = document.createElement('button')
    b.innerHTML =
      '<kbd>' +
      (i + 1) +
      '</kbd><strong>' +
      upgrades[id][0] +
      '</strong><span>' +
      upgrades[id][1](warp ? 2 : 1) +
      '</span><small>LV ' +
      build[id] +
      ' → ' +
      (build[id] + (warp ? 2 : 1)) +
      '</small>'
    const tones = [
      '#ffaa55',
      '#59eaff',
      '#ffaa55',
      '#b8a0ff',
      '#89ffbc',
      '#89ffbc',
      '#ffaa55',
      '#b8a0ff',
      '#ffaa55',
    ]
    b.style.setProperty('--tone', tones[id])
    const slots = Array.from({ length: limits[id] }, (_, n) =>
      n < build[id]
        ? '<i class="installed"></i>'
        : n < build[id] + (warp ? 2 : 1)
          ? '<i class="added"></i>'
          : '<i></i>',
    )
    b.insertAdjacentHTML(
      'beforeend',
      '<div class="slots" aria-hidden="true">' + slots.join('') + '</div>',
    )
    b.onclick = () => choose(i)
    const glyphs = [
      'M3 16L11 4V10H21L13 21V15Z',
      'M12 2L21 6V12Q20 19 12 22Q4 19 3 12V6Z',
      'M3 18L9 6M9 18L15 6M15 18L21 6',
      'M20 8A9 9 0 1 0 21 15M20 3V9H14',
      'M12 2V22M2 12H22M5 5L19 19M5 19L19 5',
      'M8 3H16V8H21V16H16V21H8V16H3V8H8Z',
      'M4 17L12 10L20 17M4 10L12 3L20 10',
      'M2 12H6L10 4L15 20L18 12H22',
      'M3 12L9 6L15 12L9 18ZM9 12L15 6L21 12L15 18Z',
    ]
    b.insertAdjacentHTML(
      'afterbegin',
      '<div class="module"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="' +
        glyphs[id] +
        '"/></svg></div>',
    )
    $('choices').append(b)
  })
  if (warp) {
    combat.root.visible = false
    audio.effect('boost', 0.23)
    screenMode('enter')
  } else screenMode('upgrade')
}
function choose(i) {
  if (phase !== 'upgrade') return
  audio.note(554, 0.55, 0.08)
  region(pending)
  combat.advance(choices[i])
  if (warp) {
    screenMode('exit')
    audio.effect('swoop', 0.25)
  } else countdown()
}
let resumeDelay = 0
let confirmUntil = 0
function menu() {
  releaseMouse()
  confirmUntil = 0
  $('return').textContent = 'End run and return to title'
  $('resumeTimer').hidden = true
  resumeDelay = 0
  keys.clear()
  drag = null
  $('resume').textContent = phase === 'title' ? 'Back' : 'Resume'
  $('return').hidden = phase === 'title'
  $('menuState').textContent =
    phase === 'title' ? 'Skiff   /   Settings' : 'Flight paused'
  pad.refreshHelp()
  dialog.showModal()
  audio.pause(true)
}
dialog.addEventListener('close', () => {
  if (phase === 'play') {
    resumeDelay = 1.5
    $('resumeTimer').hidden = false
  } else audio.pause(false)
})
$('help').onclick = menu
$('resume').onclick = () => dialog.close()
$('return').onclick = () => {
  if (performance.now() > confirmUntil) {
    confirmUntil = performance.now() + 4500
    $('return').textContent = 'Confirm end run · Progress will be lost'
    return
  }
  dialog.close()
  title()
}
$('ready').textContent = 'Start run'
credits()
for (const id of [
  'help',
  'sound',
  'replay',
  'creditsButton',
  'reportCredits',
  'pauseCredits',
])
  $(id).disabled = false
$('daily').disabled = $('play').disabled = false
let replay = false
const showIntro = opening(audio, () => {
  if (!replay) return launch()
  title()
  $('replay').focus({ preventScroll: true })
})
function intro(rewatch) {
  replay = rewatch
  screenMode('intro')
  showIntro()
}
$('replay').onclick = () => intro(true)
$('play').onclick = () => {
  daily = false
  if (!$('steady').checked && !localStorage.getItem(filmKey)) intro(false)
  else launch()
}
$('daily').onclick = () => {
  daily = true
  launch()
}
$('retry').onclick = () =>
  launch(combat.retry() !== 0 || $('stage').textContent.startsWith('SHIP LOST'))
$('home').onclick = title
$('share').onclick = async () => {
  const url = new URL(location.origin + location.pathname)
  if (daily) url.searchParams.set('daily', day)
  url.searchParams.set('best', localStorage.getItem(recordKey(daily)) || 0)
  if (
    ['localhost', '127.0.0.1'].includes(url.hostname) &&
    import.meta.env.VITE_LAN_HOST
  )
    url.hostname = import.meta.env.VITE_LAN_HOST
  try {
    await navigator.clipboard.writeText(url.href)
    $('share').textContent = 'Link copied'
  } catch {
    $('url').hidden = false
    $('url').value = url.href
    $('url').select()
  }
}
title()
addEventListener('keydown', (e) => {
  if (e.metaKey || e.ctrlKey || e.altKey) return
  if (!e.repeat && e.code === 'KeyM') audio.toggle()
  if (dialog.open || $('credits').open) return
  if (
    e.target.tagName === 'BUTTON' &&
    ['Space', 'Enter'].includes(e.code) &&
    ['title', 'end', 'upgrade'].includes(phase)
  )
    return
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  if (e.repeat) return
  if (e.code === 'Escape' || e.code === 'Slash') {
    e.preventDefault()
    menu()
    return
  }
  if (phase === 'title' && e.code === 'Enter') {
    e.preventDefault()
    $('play').click()
    return
  }
  if (phase === 'end' && e.code === 'Enter') {
    e.preventDefault()
    $('retry').click()
    return
  }
  if (phase === 'countdown' && e.code === 'Enter') {
    e.preventDefault()
    clock = 3
    return
  }
  if (phase === 'upgrade' && /^Digit[123]$/.test(e.code)) {
    choose(Number(e.code.slice(-1)) - 1)
    return
  }
  if (!['title', 'end'].includes(phase)) keys.add(e.code)
  if (resumeDelay > 0) return
  if (phase === 'play' && e.code === 'KeyT') combat.cycle()
  if (phase === 'play' && e.code === 'KeyG') combat.skipGate()
  if (phase === 'play' && ['KeyQ', 'KeyE'].includes(e.code))
    combat.spin(e.code === 'KeyQ' ? -1 : 1)
})
addEventListener('keyup', (e) => keys.delete(e.code))
const surface = renderer.domElement
function releaseMouse() {
  mouseDelta.set(0, 0)
  if (document.pointerLockElement === renderer.domElement)
    document.exitPointerLock()
}
let captured = false
document.addEventListener('pointerlockchange', () => {
  const wasCaptured = captured
  captured = document.pointerLockElement === surface
  mouseDelta.set(0, 0)
  drag = null
  if (captured && (dialog.open || phase !== 'play')) releaseMouse()
  if (!captured && wasCaptured) {
    keys.delete('Mouse')
    if (phase === 'play' && !dialog.open && !resumeDelay) menu()
  }
})
document.addEventListener('pointerlockerror', () => {
  if (phase === 'play' && !dialog.open)
    say('Mouse capture unavailable · Right-drag to steer', 2)
})
document.addEventListener('mousemove', (e) => {
  if (!captured || dialog.open || phase !== 'play' || resumeDelay > 0) return
  const gain = sensitivity.valueAsNumber / 100
  mouseDelta.x -= e.movementX * gain
  mouseDelta.y -= e.movementY * gain
})
document.addEventListener('mouseup', (e) => {
  if (e.button === 0) keys.delete('Mouse')
})
surface.oncontextmenu = (e) => e.preventDefault()
surface.onpointerdown = (e) => {
  if (dialog.open || phase !== 'play' || resumeDelay > 0) return
  if (captured) {
    if (e.buttons & 1) keys.add('Mouse')
    return
  }
  surface.setPointerCapture(e.pointerId)
  syncPointer(e)
  if (
    e.pointerType === 'mouse' &&
    e.button === 0 &&
    $('capture').checked &&
    surface.requestPointerLock
  ) {
    // Chromium returns a Promise, some browsers only fire change/error events.
    try {
      surface.requestPointerLock()?.catch(() => {})
    } catch {
      say('Right-drag to steer', 2)
    }
  }
}
// Chording another mouse button generates pointermove instead of pointerdown.
surface.onpointermove = (e) => {
  if (
    !dialog.open &&
    phase === 'play' &&
    resumeDelay <= 0 &&
    !captured &&
    surface.hasPointerCapture(e.pointerId)
  )
    syncPointer(e)
}
function syncPointer(e) {
  if (e.buttons & 1) keys.add('Mouse')
  else keys.delete('Mouse')
  if (!(e.buttons & 2) && e.pointerType !== 'touch') {
    drag = null
    return
  }
  drag ??= { x: e.clientX, y: e.clientY }
  const gain = e.pointerType === 'mouse' ? sensitivity.valueAsNumber / 100 : 1
  drag.turn = T.MathUtils.clamp((gain * (drag.x - e.clientX)) / 125, -1, 1)
  drag.lift = T.MathUtils.clamp((gain * (drag.y - e.clientY)) / 115, -1, 1)
}
surface.onlostpointercapture = () => {
  if (document.pointerLockElement === surface) return
  drag = null
  keys.delete('Mouse')
}
function suspend() {
  keys.clear()
  drag = null
  if (!dialog.open && ['play', 'countdown'].includes(phase)) menu()
}
addEventListener('blur', suspend)
document.addEventListener('visibilitychange', () => {
  if (document.hidden) suspend()
})
const pad = controller({
  dialog,
  phase: () => phase,
  manualOnly: () => daily && phase !== 'title',
  pause: menu,
  suspend,
  launch: () => (clock = 3),
  roll: (s) => resumeDelay <= 0 && combat.spin(s),
  cycle: () => resumeDelay <= 0 && combat.cycle(),
  skipGate: () => resumeDelay <= 0 && combat.skipGate(),
  audio,
  refreshTip,
})
const key = (...codes) =>
  Number(codes.some((c) => keys.has(c) || pad.held.has(c)))
function interlude(dt) {
  clock += dt
  const menu = phase === 'title'
  const transit = warp && ['enter', 'upgrade', 'exit'].includes(phase)
  const strength = transit
    ? phase === 'enter'
      ? Math.min(1, clock / 1.2)
      : phase === 'exit'
        ? Math.max(0, 1 - clock / 1.65)
        : 1
    : 0
  tunnelFrame(dt, strength)
  if (menu) {
    craft.rotation.set(
      -0.49,
      2.18 + 0.1 * Math.sin(clock * 0.37),
      0.14 + 0.07 * Math.cos(clock * 0.65),
      'YXZ',
    )
    craft.position.set(
      camera.aspect < 1.14 ? 0 : camera.aspect * 2.06,
      Math.sin(clock * 0.78) * 0.1 + (camera.aspect < 1.14 ? 1.5 : 0),
      0,
    )
    camera.position.set(
      0,
      1.5,
      Math.max(11.5, (camera.aspect < 1.14 ? 11.8 : 14.7) / camera.aspect),
    )
    camera.rotation.set(-0.23, 0, 0)
  } else {
    camera.rotation.set(0, 0, 0)
    camera.position.set(0, phase === 'upgrade' ? 3.45 : 3.1, 12 + strength * 3)
    craft.rotation.z = Math.sin(clock * 1.42) * strength * 0.09
    craft.position.y = 0.045 * Math.sin(clock * 2.4)
  }
  camera.fov = menu ? 49 : 62 + strength * 28
  camera.updateProjectionMatrix()
  sky.position.copy(camera.position)
  lightFrame(strength, dt, false, t)
  for (const { g, flame } of jets) {
    flame.material.uniforms.time.value = t
    g.scale.setScalar(1.5 + strength * 1.6)
    flame.scale.y = 0.45 + strength * 5
    flame.position.z = 1.95 + flame.scale.y / 2
  }
  audio.update(
    0,
    sector,
    !menu && phase !== 'end',
    combat.boss && ['countdown', 'play'].includes(phase),
    phase,
  )
  if (phase === 'enter' && clock > 1.25) screenMode('upgrade')
  if (phase === 'exit' && clock > 1.65) {
    warp = false
    countdown()
  }
  if (phase === 'countdown') {
    $('seconds').textContent = Math.max(1, 3 - Math.floor(clock))
    if (clock >= 3) {
      phase = 'play'
      document.body.dataset.phase = phase
      $('countdown').hidden = true
      if (combat.objective) say(combat.objective, 3)
      if (combat.boss) say(regions[sector][1] + ' · ' + regions[sector][2], 2.2)
    }
  }
}
const delta = new V(),
  screen = new V(),
  offset = new V()
function marker() {
  $('target').hidden = $('arrow').hidden = true
  const beacon = $('priority')
  const priority = combat.priority
  beacon.hidden = !priority?.hp || priority === target
  if (!beacon.hidden) {
    screen.copy(priority.group.position).project(camera)
    const sign = screen.z > 1 ? -1 : 1
    beacon.style.left =
      50 + T.MathUtils.clamp(sign * screen.x * 50, -43, 43) + '%'
    beacon.style.top =
      50 + T.MathUtils.clamp(-sign * screen.y * 50, -28, 28) + '%'
  }
  $('target').classList.toggle('gate', !!target?.gate)
  if (!target) return
  screen.copy(target.group.position).project(camera)
  const x = screen.x,
    y = -screen.y
  if (screen.z < 1 && Math.abs(x) < 0.91 && Math.abs(y) < 0.73) {
    $('target').hidden = false
    $('target').style.left = (1 + x) * 50 + '%'
    $('target').style.top = (1 + y) * 50 + '%'
    $('target').classList.toggle('locked', combat.locked)
    $('target').classList.toggle('precise', combat.precise)
    $('target').classList.toggle(
      'beside',
      (innerWidth <= 640 || Math.abs(x) * innerWidth < 340) &&
        Math.abs(y) < 0.38,
    )
    $('targetHP').style.setProperty(
      '--life',
      Math.max(0, (100 * target.hp) / target.max) + '%',
    )
    const center = ((1 + x) * innerWidth) / 2
    const side =
      innerWidth > 640 && $('target').classList.contains('beside')
        ? (x >= 0 ? 1 : -1) * T.MathUtils.clamp(innerWidth * 0.14, 158, 185)
        : 0
    const labelOffset =
      T.MathUtils.clamp(center + side, 145, innerWidth - 145) - center
    $('target').style.setProperty('--label-offset', labelOffset + 'px')
    // On compact displays place close labels below the flight line,
    // even when the tracked object itself is just above the crosshair.
    $('target').style.setProperty(
      '--flight-line',
      (-y * innerHeight) / 2 + 'px',
    )
    $('range').textContent =
      (combat.locked && !target.priority ? '◆ ' : '') +
      target.name.toUpperCase() +
      ' · ' +
      Math.round(pilot.position.distanceTo(target.group.position)) +
      ' M' +
      (target.gate && target.canSkip
        ? document.body.classList.contains('gamepad')
          ? ' · R3 SKIP'
          : ' · G SKIP'
        : '')
  } else {
    const angle =
      Math.atan2(y * innerHeight, x * innerWidth) + (screen.z > 1 ? Math.PI : 0)
    $('arrow').hidden = false
    $('arrow').style.left = 50 + 42 * Math.cos(angle) + '%'
    $('arrow').style.top = 50 + 32 * Math.sin(angle) + '%'
    $('arrow').style.transform =
      'translate(-50%,-50%) rotate(' + (angle + Math.PI / 2) + 'rad)'
  }
}
function fly(dt) {
  t += dt
  tickNotice(dt)
  if (phase !== 'play') {
    interlude(dt)
    return
  }
  if (notice <= 0) $('message').style.opacity = 0
  let turn = drag?.turn ?? key('KeyA', 'ArrowLeft') - key('KeyD', 'ArrowRight')
  let lift = drag?.lift ?? key('ArrowUp') - key('ArrowDown')
  {
    target = combat.focus
    // Relative motion is integrated over time. A small reservoir smooths
    // high-rate mouse input and drains fully when the hand stops.
    if (captured) {
      // Only remove motion actually used this frame, so a fast flick
      // turns the same angle as a slower sweep of the same distance.
      const fraction = 1 - Math.exp(-dt * 32)
      const dx = T.MathUtils.clamp(
        mouseDelta.x * fraction,
        -dt / 0.0026,
        dt / 0.0026,
      )
      const dy = T.MathUtils.clamp(
        mouseDelta.y * fraction,
        -dt / 0.0028,
        dt / 0.0028,
      )
      mouseDelta.x -= dx
      mouseDelta.y -= dy
      turn += (dx * 0.0026) / dt
      lift += (dy * 0.0028) / dt
    }
    turn = T.MathUtils.clamp(turn + pad.turn, -1, 1)
    lift += key('KeyW') - key('KeyS') + pad.lift
    lift = T.MathUtils.clamp(lift, -1, 1) * ($('invert').checked ? -1 : 1)
  }
  const held = !daily && key('KeyR')
  const track = (combat.assisted = !!target && !!held && combat.charge > 0)
  let error = 0,
    elevation = 0
  if (target) {
    delta.subVectors(target.group.position, pilot.position).normalize()
    const diff = Math.atan2(-delta.x, -delta.z) - yaw
    error = Math.atan2(Math.sin(diff), Math.cos(diff))
    elevation = Math.asin(delta.y) - pitch
  }
  if (track) combat.charge = Math.max(0, combat.charge - dt / 3)
  else if (!held && !daily && target) {
    // Reward steering into alignment. Idle stick drift and oscillation near
    // the reticle earn nothing. Accurate manual hits also restore charge.
    const closing =
      (turn * error + lift * elevation) /
      Math.max(0.25, Math.hypot(error, elevation))
    if (
      closing > 0.15 &&
      turn * yawRate + lift * pitchRate > 0.85 * (turn * turn + lift * lift)
    )
      combat.charge = Math.min(
        1,
        combat.charge + (dt * Math.min(1, closing)) / 3,
      )
  }
  const fuel =
    combat.charge === 0
      ? held
        ? 'Release'
        : 'Aim'
      : Math.ceil(100 * combat.charge) + '%'
  if ($('fuel').textContent !== fuel) $('fuel').textContent = fuel
  let assist = 1
  if (track) {
    mouseDelta.set(0, 0)
    turn = T.MathUtils.clamp(error * 2.25, -1.32, 1.32)
    lift = T.MathUtils.clamp(elevation * 2.8, -1, 1)
    assist = Math.max(0.24, Math.cos(error))
  }
  yawRate = T.MathUtils.damp(yawRate, turn * 1.58, track ? 11 : 6.6, dt)
  pitchRate = T.MathUtils.damp(pitchRate, lift * 1.32, track ? 11 : 7.5, dt)
  pitch = T.MathUtils.clamp(pitch + pitchRate * dt, -1.569, 1.569)
  yaw += yawRate * dt
  roll = T.MathUtils.damp(roll, yawRate * 0.39, 7, dt)
  pilot.rotation.set(pitch, yaw, 0, 'YXZ')
  craft.rotation.x = T.MathUtils.damp(
    craft.rotation.x,
    pitchRate * 0.065,
    8,
    dt,
  )
  craft.rotation.z = roll + combat.roll
  craft.position.y = 0.055 * Math.sin(2 * t)
  const boost = key('ShiftLeft', 'ShiftRight'),
    throttle = combat.started ? (key('KeyC') ? 0.08 : boost ? 1 : 0.42) : 0
  delta
    .set(0, 0, -throttle * (boost ? 173 : 70) * assist)
    .applyQuaternion(pilot.quaternion)
  flight.lerp(delta, 1 - Math.exp(-dt * (track ? 4.6 : throttle ? 2.45 : 1.28)))
  speed = flight.length()
  offset.copy(flight).multiplyScalar(dt)
  if (combat.slip)
    offset.add(
      delta.set(combat.slip * dt, 0, 0).applyQuaternion(pilot.quaternion),
    )
  pilot.position.add(offset)
  {
    combat.update(dt, key, offset, flight)
    if (phase !== 'play') return
    if (combat.retry() !== null) {
      $('ending').textContent = $('stage').textContent
      $('report').textContent =
        (daily ? 'DAILY · ' : '') +
        (combat.points > previousBest ? 'NEW PERSONAL BEST' : 'FLIGHT REPORT')
      const { kills, hits, shots, chain, dodges, elapsed, damage, manual } =
        combat.stats
      const grade =
        0.28 * Math.min(1, hits / Math.max(1, shots) / 0.55) +
        (0.22 * manual) / Math.max(1, hits) +
        (0.18 * chain) / 6 +
        0.17 * Math.max(0, 1 - damage / Math.max(100, kills * 5)) +
        0.15 / (1 + combat.retries)
      $('report').textContent +=
        '  ·  RANK ' +
        (grade > 0.82 ? 'S' : grade > 0.66 ? 'A' : grade > 0.45 ? 'B' : 'C')
      $('summary').innerHTML =
        [
          [kills, 'Eliminations'],
          [Math.round((100 * hits) / Math.max(1, shots)) + '%', 'Accuracy'],
          ['×' + chain, 'Best chain'],
          [dodges, 'Dodges'],
          [manual, 'Precise hits'],
          [
            Math.floor(elapsed / 60) +
              ':' +
              String(Math.floor(elapsed % 60)).padStart(2, '0'),
            'Flight time',
          ],
        ]
          .map(
            ([v, label]) =>
              '<div><strong>' +
              v +
              '</strong><small>' +
              label +
              '</small></div>',
          )
          .join('') +
        '<p>' +
        regions[sector][0] +
        ' · Wave ' +
        (combat.wave + 1) +
        ' · ' +
        damage +
        ' damage · ' +
        combat.retries +
        ' retries</p>'
      $('retry').textContent = $('stage').textContent.startsWith('VICTORY')
        ? 'Play again'
        : combat.boss
          ? 'Retry boss'
          : 'Retry wave'
      $('share').textContent = 'Share best score'
      $('url').hidden = true
      resetFlight()
      screenMode('end')
      return
    }
    target = combat.focus
  }
  for (let i = 0; i < coords.length; i += 3)
    for (let k = 0; k < 3; k++)
      coords[i + k] =
        ((coords[i + k] - offset.getComponent(k) + 240) % 160) - 80
  dust.attributes.position.needsUpdate = true
  specks.position.copy(pilot.position)
  const power = Math.abs(speed) / 173
  audio.update(power, sector, combat.started, combat.boss, phase)
  lightFrame(power, dt, combat.flash || 0, t, !!combat.roll)
  camera.fov = 62 + power ** 3 * 3
  camera.updateProjectionMatrix()
  for (const { g, flame } of jets) {
    flame.material.uniforms.time.value = t
    g.scale.setScalar(1.4 + power * 1.55 + 0.1 * Math.sin(t * 36))
    flame.scale.y = 0.38 + power * 3.4
    flame.position.z = 1.95 + flame.scale.y * 0.5
  }
  // Keep the horizon and gun line stable while the model banks independently.
  const pullback = Math.max(1, Math.min(2.3, 0.79 / camera.aspect))
  camera.position
    .set(0, 3.65, 13)
    .multiplyScalar(pullback)
    .applyQuaternion(pilot.quaternion)
    .add(pilot.position)
  camera.quaternion.copy(pilot.quaternion)
  camera.rotateX(-Math.atan((3.65 * pullback) / (115 + 13 * pullback)))
  if (combat.shake && !$('steady').checked) {
    camera.position.x += Math.sin(t * 103) * combat.shake
    camera.position.y += Math.cos(t * 87) * combat.shake
  }
  combat.camera(pilot.position, camera.position)
  // Retract immediately for safety, ease back to chase distance after cover.
  const limit = camera.position.distanceTo(pilot.position)
  cameraReach = Math.min(limit, cameraReach + dt * 20)
  if (cameraReach < limit)
    camera.position.lerp(pilot.position, 1 - cameraReach / limit)
  const standoff = cameraReach
  for (const { flame, g } of jets) {
    flame.visible = standoff > 6
    g.visible = standoff > 4.5
  }
  craft.visible = standoff > 4
  camera.updateMatrixWorld()
  sky.position.copy(camera.position)
  $('value').textContent = Math.round(Math.abs(speed))
  $('meter').style.setProperty('--pct', power * 100 + '%')
  $('ticks').style.backgroundPosition = yaw * 160 + 'px 0'
  marker()
  $('bearing').textContent = $('stage').textContent
}
let last = performance.now()
renderer.setAnimationLoop((now) => {
  const dt = Math.max(0.001, Math.min(0.066, (now - last) / 1000))
  last = now
  if (confirmUntil && performance.now() > confirmUntil) {
    confirmUntil = 0
    $('return').textContent = 'End run and return to title'
  }
  pad.poll(now)
  if (phase === 'intro') return
  if ((dialog.open && t > 0) || document.hidden) return
  if (resumeDelay > 0) {
    resumeDelay -= dt
    $('resumeTimer').textContent = 'Resuming  /  ' + Math.ceil(resumeDelay * 2)
    if (resumeDelay > 0) return
    $('resumeTimer').hidden = true
    audio.pause(false)
  }
  fly(dt)
  sky.userData.cull(camera)
  sky.userData.animate(t, phase === 'title', camera.aspect)
  composer.render()
})
