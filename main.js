import { lighting } from './lighting.js'
import { battle } from './combat.js'
import { soundtrack } from './audio.js'
import { regions, upgrades } from './campaign.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { cosmos, glow, V, mesh, random } from './cosmos.js'
import { tunnel } from './transit.js'
const $ = (id) => document.getElementById(id)
const renderer = new T.WebGLRenderer({
  antialias: true,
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
const sun = new T.DirectionalLight(0xffe2bd, 3.8)
sun.position.set(5, 4, -3)
const fill = new T.DirectionalLight(0x8acfff, 2)
fill.position.set(-4, 2, 4)
scene.add(sun, fill, new T.HemisphereLight(0xabbfff, 0x655377, 1.25))
const craft = new T.Group(),
  pilot = new T.Group()
scene.add(pilot)
pilot.add(craft)
const loader = new GLTFLoader()
const fleet = Object.fromEntries(
  await Promise.all(
    ['shrike', 'iris', 'fin0', 'fin1', 'fin2', 'skiff'].map(async (name) => [
      name,
      (await loader.loadAsync('./' + name + '.glb')).scene,
    ]),
  ),
)
const ship = fleet.skiff
const { composer, update: lightFrame } = lighting(
  renderer,
  scene,
  camera,
  craft,
)
ship.updateMatrixWorld(true)
const parts = new Map()
ship.traverse((o) => {
  if (!o.isMesh) return
  o.geometry.deleteAttribute('uv')
  if (!parts.has(o.material)) parts.set(o.material, [])
  parts.get(o.material).push(o.geometry.applyMatrix4(o.matrixWorld))
})
for (const [mat, pieces] of parts) {
  mesh(
    craft,
    mergeGeometries(pieces),
    mat.name === 'Plasma'
      ? new T.MeshBasicMaterial({ color: new T.Color(1.05, 1.62, 1.96) })
      : mat,
  )
}
const jets = [-1, 1].map((s) => {
  const g = glow(craft, 0x39bbff, 2.6, s * 1.04, 0.04, 2.04)
  const flame = mesh(
    craft,
    new T.ConeGeometry(0.21, 1, 16),
    new T.MeshBasicMaterial({
      color: 0x73ecff,
      transparent: true,
      opacity: 0.75,
      blending: T.AdditiveBlending,
      depthWrite: false,
    }),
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
    size: 0.085,
    color: 0xb9dfff,
    transparent: true,
    opacity: 0.67,
  }),
)
scene.add(specks)
const dialog = document.querySelector('dialog'),
  keys = new Set()
const audio = soundtrack($('sound'))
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
  chase = new T.Quaternion(),
  tunnelFrame = tunnel(scene)
function say(msg, duration = 3) {
  $('message').innerHTML = msg
  $('message').style.opacity = 1
  notice = duration
}
const combat = battle(scene, pilot, audio, say, fleet)
function screenMode(name) {
  phase = name
  clock = 0
  document.body.dataset.phase = name
  keys.clear()
  drag = null
  $('title').hidden = name !== 'title'
  $('hangar').hidden = name !== 'upgrade'
  $('countdown').hidden = name !== 'countdown'
  $('result').hidden = name !== 'end'
  $('message').style.opacity = 0
}
function resetFlight() {
  speed = pitch = yaw = roll = pitchRate = yawRate = 0
  pilot.position.set(0, 0, 0)
  pilot.rotation.set(0, 0, 0)
  craft.rotation.set(0, 0, 0)
  craft.position.set(0, 0, 0)
  chase.identity()
  flight.set(0, 0, 0)
  camera.quaternion.identity()
}
function region(n) {
  sector = n
  sky.userData.region(n)
  $('sector').textContent =
    regions[n][0].toUpperCase() + '  /  ' + String(n + 1).padStart(2, '0')
}
function title() {
  resetFlight()
  region(0)
  screenMode('title')
  $('best').textContent = Number(
    localStorage.getItem('echo-best') || 0,
  ).toLocaleString()
  const other = Number(new URLSearchParams(location.search).get('best'))
  $('friend').textContent =
    other > 0 ? 'Friend’s best  ' + other.toLocaleString() : ''
  combat.root.visible = false
}
function countdown() {
  screenMode('countdown')
  combat.root.visible = true
  $('next').textContent =
    regions[sector][0] +
    '   /   ' +
    (combat.boss ? regions[sector][1] : 'Wave ' + (combat.wave + 1))
  $('seconds').textContent = '3'
}
function launch(retry = false) {
  resetFlight()
  region(retry ? combat.zone : 0)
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
    : 'Choose one upgrade for the rest of this run'
  choices = [0, 1, 2].map((i) => (i * 2 + z + w) % 6)
  $('choices').replaceChildren()
  choices.forEach((id, i) => {
    const b = document.createElement('button')
    b.innerHTML =
      '<kbd>' +
      (i + 1) +
      '</kbd><strong>' +
      upgrades[id][0] +
      '</strong><span>' +
      upgrades[id][1] +
      '</span><small>LV ' +
      build[id] +
      ' → ' +
      (build[id] + (warp ? 2 : 1)) +
      '</small>'
    b.onclick = () => choose(i)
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
  combat.advance(choices[i])
  region(pending)
  if (warp) {
    screenMode('exit')
    audio.effect('swoop', 0.25)
  } else countdown()
}
function menu() {
  keys.clear()
  drag = null
  $('resume').textContent = phase === 'title' ? 'Back' : 'Resume'
  $('return').hidden = phase === 'title'
  dialog.showModal()
}
$('help').onclick = menu
$('resume').onclick = () => dialog.close()
$('return').onclick = () => {
  dialog.close()
  title()
}
$('play').disabled = false
$('play').onclick = () => launch()
$('retry').onclick = () =>
  launch(combat.retry() !== 0 || $('stage').textContent.startsWith('SHIP LOST'))
$('home').onclick = title
$('share').onclick = async () => {
  const url = new URL(location.origin + location.pathname)
  url.searchParams.set('best', localStorage.getItem('echo-best') || 0)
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
  if (dialog.open || e.metaKey || e.ctrlKey || e.altKey) return
  if (e.code === 'Space' || e.code.startsWith('Arrow')) e.preventDefault()
  if (e.repeat) return
  if (e.code === 'KeyM') audio.toggle()
  if (e.code === 'Escape' || e.code === 'Slash') {
    e.preventDefault()
    menu()
    return
  }
  if (phase === 'title' && e.code === 'Enter') {
    e.preventDefault()
    launch()
    return
  }
  if (phase === 'end' && e.code === 'Enter') {
    e.preventDefault()
    $('retry').click()
    return
  }
  if (phase === 'upgrade' && /^Digit[123]$/.test(e.code)) {
    choose(Number(e.code.slice(-1)) - 1)
    return
  }
  if (phase === 'play' || phase === 'countdown') keys.add(e.code)
  if (phase === 'play' && ['KeyQ', 'KeyE'].includes(e.code))
    combat.spin(e.code === 'KeyQ' ? -1 : 1)
})
addEventListener('keyup', (e) => keys.delete(e.code))
const surface = renderer.domElement
surface.onpointerdown = (e) => {
  if (phase !== 'play') return
  keys.add('Mouse')
  surface.setPointerCapture(e.pointerId)
  drag = { x: e.clientX, y: e.clientY, turn: 0, lift: 0 }
}
surface.onpointermove = (e) => {
  if (!drag) return
  drag.turn = T.MathUtils.clamp((drag.x - e.clientX) / 125, -1, 1)
  drag.lift = T.MathUtils.clamp((drag.y - e.clientY) / 115, -1, 1)
}
surface.onlostpointercapture = () => {
  drag = null
  keys.delete('Mouse')
}
addEventListener('blur', () => {
  keys.clear()
  drag = null
})
const key = (...codes) => Number(codes.some((c) => keys.has(c)))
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
    camera.position.set(0, 1.5, Math.max(11.5, 14.7 / camera.aspect))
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
    g.scale.setScalar(2.4 + strength * 2)
    flame.scale.y = 0.45 + strength * 5
    flame.position.z = 1.95 + flame.scale.y / 2
  }
  audio.update(
    0,
    sector,
    !menu && phase !== 'end',
    combat.boss && ['countdown', 'play'].includes(phase),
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
      if (combat.boss) say(regions[sector][1] + ' · ' + regions[sector][2], 2.2)
    }
  }
}
const delta = new V(),
  screen = new V(),
  offset = new V()
function marker() {
  $('target').hidden = $('arrow').hidden = true
  if (!target) return
  screen.copy(target.group.position).project(camera)
  const x = screen.x,
    y = -screen.y
  if (screen.z < 1 && Math.abs(x) < 0.91 && Math.abs(y) < 0.73) {
    $('target').hidden = false
    $('target').style.left = (1 + x) * 50 + '%'
    $('target').style.top = (1 + y) * 50 + '%'
    $('range').textContent =
      target.name.toUpperCase() +
      ' · ' +
      Math.round(pilot.position.distanceTo(target.group.position)) +
      ' M'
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
  notice -= dt
  if (phase !== 'play') {
    interlude(dt)
    return
  }
  if (notice <= 0) $('message').style.opacity = 0
  let turn = drag?.turn ?? key('KeyA', 'ArrowLeft') - key('KeyD', 'ArrowRight')
  let lift = drag?.lift ?? key('ArrowUp') - key('ArrowDown')
  {
    target = combat.focus
    lift += key('KeyW') - key('KeyS')
    lift = T.MathUtils.clamp(lift, -1, 1)
  }
  const track = target && key('KeyR')
  let assist = 1
  if (track) {
    delta.subVectors(target.group.position, pilot.position).normalize()
    const diff = Math.atan2(-delta.x, -delta.z) - yaw
    const error = Math.atan2(Math.sin(diff), Math.cos(diff))
    turn = T.MathUtils.clamp(error * 2.25, -1.32, 1.32)
    lift = T.MathUtils.clamp((Math.asin(delta.y) - pitch) * 2.8, -1, 1)
    assist = Math.max(0.24, Math.cos(error))
  }
  yawRate = T.MathUtils.damp(yawRate, turn * 1.58, track ? 11 : 6.6, dt)
  pitchRate = T.MathUtils.damp(pitchRate, lift * 1.32, track ? 11 : 7.5, dt)
  pitch = T.MathUtils.clamp(pitch + pitchRate * dt, -1.569, 1.569)
  yaw += yawRate * dt
  roll = T.MathUtils.damp(roll, yawRate * 0.35, 5, dt)
  pilot.rotation.set(pitch, yaw, 0, 'YXZ')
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
  pilot.position.add(offset)
  {
    combat.update(dt, key, offset)
    if (phase !== 'play') return
    if (combat.retry() !== null) {
      $('ending').textContent = $('stage').textContent
      $('retry').textContent = $('stage').textContent.startsWith('VICTORY')
        ? 'Play again'
        : 'Retry region'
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
  audio.update(power, sector, combat.started, combat.boss)
  lightFrame(power, dt, key('Space', 'Mouse'), t)
  camera.fov = 62 + power ** 3 * 10
  camera.updateProjectionMatrix()
  for (const { g, flame } of jets) {
    g.scale.setScalar(2.45 + power * 2.3 + 0.1 * Math.sin(t * 36))
    flame.scale.y = 0.38 + power * 3.4
    flame.position.z = 1.95 + flame.scale.y * 0.5
  }
  chase.slerp(pilot.quaternion, 1 - Math.exp(-dt * 8.5))
  camera.position
    .set(0, 3.1, 12 + power * 1.4)
    .applyQuaternion(chase)
    .add(pilot.position)
  camera.quaternion.copy(chase)
  camera.rotateZ(roll * 0.21)
  if (combat.shake) {
    camera.position.x += Math.sin(t * 103) * combat.shake
    camera.position.y += Math.cos(t * 87) * combat.shake
  }
  camera.updateMatrixWorld()
  sky.position.copy(camera.position)
  $('value').textContent = Math.round(Math.abs(speed))
  $('meter').style.setProperty('--pct', power * 100 + '%')
  $('bearing').textContent =
    String(((Math.round((-yaw * 180) / Math.PI) % 360) + 360) % 360).padStart(
      3,
      '0',
    ) + '°'
  $('ticks').style.backgroundPosition = yaw * 160 + 'px 0'
  marker()
  $('bearing').textContent = $('stage').textContent
}
let last = performance.now()
renderer.setAnimationLoop((now) => {
  const dt = Math.max(0.001, Math.min(0.066, (now - last) / 1000))
  last = now
  if (dialog.open && t > 0) return
  fly(dt)
  composer.render()
})
