import { dailyRule, seededRandom, recordKey } from './challenge.js'
import { regions, classes, upgrades, maps } from './campaign.js'
import { particles, fireball, laserPulse, laserMaterial } from './effects.js'
import * as T from 'three'
import { V, mesh, glow } from './cosmos.js'
const $ = (id) => document.getElementById(id)
const pulseWindow = 0.36
const names = regions.map((r) => r[1])
const hull = new T.MeshStandardMaterial({
  color: 0x35304b,
  metalness: 0.64,
  roughness: 0.32,
})

const loop = new T.TorusGeometry(1, 0.038, 10, 68)
const pickupShapes = [
  new T.ConeGeometry(2, 4, 3),
  new T.BoxGeometry(3, 3, 3),
  new T.OctahedronGeometry(2),
  new T.TorusGeometry(1.4, 0.55, 8, 20),
  new T.IcosahedronGeometry(1.75),
  new T.TorusKnotGeometry(1.1, 0.36, 36, 6),
]
const flashBall = new T.SphereGeometry(1, 12, 8)
const marker = new T.MeshBasicMaterial({ color: 0xfff6c3 })
export function vessel(zone, boss, fleet, kind) {
  const group = new T.Group(),
    color = boss ? regions[zone][3] : classes[kind][1]
  const lit = new T.MeshBasicMaterial({
    color: new T.Color(color).multiplyScalar(boss ? 1.65 : 2.6),
  })
  function panel(name) {
    const model = fleet[name].clone()
    model.traverse((part) => {
      if (part.material?.name === 'Plasma') part.material = lit
      if (part.material?.name === 'Enamel') {
        part.material = part.material.clone()
        part.material.color.set(color).multiplyScalar(0.68)
      }
    })
    return model
  }
  const body = panel(
    boss ? 'iris' : ['shrike', 'dart', 'iris', 'wraith', 'hornet'][kind],
  )
  group.add(body)
  if (!boss) {
    if (kind === 1) body.scale.set(0.94, 1, 1.06)
    if (kind === 2) {
      for (const sign of [-1, 1]) {
        const blade = panel('fin0')
        body.add(blade)
        blade.scale.setScalar(0.77)
        blade.rotation.z = sign * 1.47
      }
    }
    if (kind === 3) {
      body.rotation.z = Math.PI / 2
      mesh(body, loop, lit).scale.setScalar(5)
    }
    if (kind === 4) body.scale.setScalar(0.92)
  }
  glow(group, color, boss ? 10 : 6, 0, 0, 4.7, 0.82)
  if (!boss) {
    for (const s of [-1, 1]) glow(group, color, 4, s * 2.55, 0, 3.13)
  } else {
    const crown = new T.Group()
    group.add(crown)
    const blade = panel('fin' + (zone % 3))
    const count = [6, 5, 2, 3, 4, 12][zone]
    // All blades rotate as one crown. Draw each material once.
    blade.updateMatrixWorld(true)
    blade.traverse((part) => {
      if (!part.isMesh) return
      const batch = new T.InstancedMesh(part.geometry, part.material, count)
      batch.userData.bladeMatrix = part.matrixWorld.toArray()
      crown.add(batch)
    })
    const transform = new T.Matrix4()
    for (let i = 0; i < count; i++) {
      const fin = new T.Object3D()
      fin.rotation.z = (i * Math.PI * 2) / count
      if (zone === 1) {
        fin.rotation.x = -0.76
        fin.scale.set(1.55, 1.22, 0.82)
      }
      if (zone === 2) {
        fin.rotation.z += Math.PI / 2
        fin.scale.set(1.6, 1.64, 1.2)
      }
      if (zone === 4) {
        fin.rotation.z += Math.PI / 4
        fin.scale.y = 1.45
      }
      fin.updateMatrix()
      for (const batch of crown.children)
        if (batch.isInstancedMesh) {
          transform
            .fromArray(batch.userData.bladeMatrix)
            .premultiply(fin.matrix)
          batch.setMatrixAt(i, transform)
        }
      const tip = new V(0, 7, 3.65).applyMatrix4(fin.matrix)
      glow(crown, color, 3.3, tip.x, tip.y, tip.z, 0.56)
    }
    if (zone === 2) {
      for (let i = 1; i <= 6; i++) {
        const segment = panel('iris')
        group.add(segment)
        segment.position.z = -i * 4.5
        segment.scale.setScalar(1 - i * 0.09)
      }
    }
    for (let i = 0; i < [3, 1, 0, 1, 6, 4][zone]; i++) {
      const ring = mesh(crown, loop, i % 2 ? lit : hull)
      ring.scale.setScalar(4.4 + i * 1.55)
      ring.rotation.y = zone === 4 ? 1.15 : i * 0.29
      ring.rotation.z = i * 0.55
    }
    group.scale.setScalar(3.6)
  }
  return group
}
export function battle(scene, pilot, craft, audio, say, fleet) {
  const root = new T.Group()
  scene.add(root)
  const flare = new T.PointLight(0xff6331, 0, 190, 1.7)
  root.add(flare)
  const arenas = maps(root)
  let station = arenas[0]
  const sparks = particles(root)
  const drops = [],
    prizes = [
      'Overdrive',
      'Shield cell',
      'Phase cloak',
      'Twin shot',
      'Time bend',
      'Double score',
    ],
    hues = [0xffbd44, 0x43ffd5, 0xb688ff, 0x6acfff, 0xff72bd, 0xf3ff77]
  let build = upgrades.map(() => 0),
    checkpoint = [...build],
    bank = 0
  let split = 0,
    slow = 0,
    bounty = 0
  const stats = () => ({
    shots: 0,
    hits: 0,
    kills: 0,
    dodges: 0,
    chain: 0,
    damage: 0,
    elapsed: 0,
    manual: 0,
  })
  let saved = stats(),
    assistMemory = 0,
    rollWait = 0,
    pulseDodged = false,
    precision = 0,
    fireWait = 0,
    comboTimer = 0
  const recharge = () => Math.max(1.32, 1.92 - 0.1 * build[3])
  const capacity = () => 100 + 20 * build[1]
  function placeMap() {
    station = arenas[zone]
    for (const map of arenas) map.visible = map === station
    station.position.set(
      zone === 0 ? 149 : zone === 4 ? -165 : 0,
      zone === 0 ? 33 : 0,
      zone === 0 || zone === 4 ? -544 : -500,
    )
  }
  let rapid = 0,
    cloak = 0,
    streak = 0,
    chain = 0,
    kills = 0,
    surge = 0,
    warning = 0
  // Keep phase effects at the wing tips, outside the pilot's sightline.
  const field = new T.Group()
  craft.add(field)
  for (const side of [-1, 1])
    glow(field, 0x47dfff, 2.1, side * 3.03, -0.05, 1.88, 0.75)
  field.visible = false
  const pulse = mesh(
    root,
    loop,
    new T.MeshBasicMaterial({
      color: 0xff5454,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  pulse.visible = false
  function drop(position, kind) {
    const orb = new T.Group()
    root.add(orb)
    orb.position.copy(position)
    const mat = new T.MeshBasicMaterial({ color: hues[kind] })
    mesh(orb, loop, mat).scale.setScalar(4)
    mesh(orb, loop, mat).scale.setScalar(3.4)
    mesh(orb, pickupShapes[kind], mat)
    glow(orb, hues[kind], 20, 0, 0, 0)
    drops.push({ orb, kind, age: 0 })
  }
  function removeDrop(i) {
    const { orb } = drops[i]
    root.remove(orb)
    orb.children[0].material.dispose()

    orb.children[3].material.dispose()
    drops.splice(i, 1)
  }
  function collect(dt, pos) {
    split = Math.max(0, split - dt)
    slow = Math.max(0, slow - dt)
    bounty = Math.max(0, bounty - dt)
    rapid = Math.max(0, rapid - dt)
    cloak = Math.max(0, cloak - dt)
    if ((chain -= dt) <= 0) streak = 0
    for (let i = drops.length - 1; i >= 0; i--) {
      const d = drops[i],
        o = d.orb
      o.lookAt(pos)
      o.rotateZ(age * 2)
      o.children[2].rotation.y = age * 3
      d.age += dt
      const dist = o.position.distanceTo(pos)
      if (d.age > 0.24)
        o.position.lerp(
          pos,
          Math.min(
            1,
            (dt * (rolling ? 390 : 126 + d.age * 40)) / Math.max(1, dist),
          ),
        )
      if (dist < 7) {
        const bonus = build[4] * 2
        if (!d.kind) rapid = 6 + bonus
        if (d.kind === 1) hp = Math.min(capacity(), hp + 38)
        if (d.kind === 2) cloak = 4 + bonus
        if (d.kind === 3) split = 7 + bonus
        if (d.kind === 4) slow = 6 + bonus
        if (d.kind === 5) bounty = 10 + bonus
        points += 125
        audio.note(659, 1)
        audio.note(988, 1.4)
        $('prize').textContent =
          prizes[d.kind] + (d.kind === 1 ? ' +38' : ' online')
        $('prize').animate(
          [{ opacity: 1 }, { opacity: 1, offset: 0.68 }, { opacity: 0 }],
          { duration: 1450 },
        )
        removeDrop(i)
      }
    }
    field.visible = cloak > 0 || rolling > 0

    $('buff').textContent = [
      split ? 'TWIN ' + Math.ceil(split) + 's' : '',
      slow ? 'SLOW ' + Math.ceil(slow) + 's' : '',
      bounty ? '2× SCORE ' + Math.ceil(bounty) + 's' : '',
      streak > 1 ? '×' + streak + ' CHAIN' : '',
      rapid ? 'OVERDRIVE ' + Math.ceil(rapid) + 's' : '',
      cloak ? 'PHASE ' + Math.ceil(cloak) + 's' : '',
    ]
      .filter(Boolean)
      .join('   ')
  }
  const enemies = [],
    bolts = [],
    bursts = [],
    pool = [],
    pulses = []
  const blue = laserMaterial(false),
    gold = laserMaterial(true)
  const ports = [-1, 1].map((side) => {
    const flash = glow(craft, 0x12caff, 1.9, side * 2.92, -0.122, -0.76, 0)
    flash.visible = false
    return flash
  })
  function recycle(b) {
    root.remove(b.o)
    const store = b.ally ? pulses : pool
    store.push(b.o)
  }
  let zone = 0,
    wave = 0,
    hp = 100,
    age = 0,
    delay = 0,
    cool = 0,
    immune = 0,
    points = 0,
    rolling = 0,
    direction = 1,
    active = false,
    over = false,
    combo = 0
  const tmpStrafe = new V(),
    inv = new T.Quaternion(),
    incoming = new V()
  const forward = new V(),
    tmp = new V(),
    aim = new V(),
    up = new V(0, 1, 0)
  const api = {
    stats: stats(),
    root,
    focus: null,
    roll: 0,
    started: false,
    zone: 0,
  }
  const stage = $('stage'),
    health = $('health'),
    bossBar = $('bossbar')
  const models = new Map()
  let reserves = 0,
    formation = 0,
    nextArrival = 0,
    escorts = 0
  function bossHealth() {
    return enemies.reduce((total, e) => total + (e.boss ? e.hp : 0), 0)
  }
  function spawn() {
    api.random = api.daily ? seededRandom(wave) : Math.random
    assistMemory = 0
    api.slip = 0
    api.boss = wave === 2
    api.wave = wave
    api.zone = zone
    api.build = build
    warning = 0
    pulse.visible = false
    $('warning').textContent = ''
    bossBar.hidden = !api.boss
    age = 0
    surge = 2.45
    formation = 0
    nextArrival = 0
    escorts = 2 + Math.floor(zone / 2)
    reserves = api.boss ? escorts * 2 : 12 + zone * 3 + wave * 4
    if (api.boss) {
      deploy(zone === 3 ? 2 : 1, true)
      api.bossHP = bossHealth()
      rapid = Math.min(rapid, 1.2)
      audio.effect('alarm', 0.22)
    } else reinforce()
    api.focus = enemies[0]
  }

  function reinforce() {
    const cap = 5 + Math.floor(zone / 2) + wave
    const size = api.boss ? escorts : Math.min(reserves, cap - enemies.length)
    deploy(size, false)
    reserves -= size
    formation++
    nextArrival = age + 3.5
    if (api.boss || formation > 1) {
      say(
        (api.boss ? 'Escort flight' : 'Reinforcements') +
          ' · ' +
          size +
          ' incoming',
        1.35,
      )
    }
  }

  function deploy(n, boss) {
    const mix = Math.floor(api.random() * Math.min(5, zone + wave + 2))
    const flank = formation % 2 ? 1 : -1
    const incoming = !boss && (formation > 0 || api.boss)
    for (let i = 0; i < n; i++) {
      const kind = boss
        ? 0
        : (i + mix + formation) % Math.min(5, zone + wave + 2)
      const key = zone + '-' + boss + '-' + kind
      if (!models.has(key)) models.set(key, vessel(zone, boss, fleet, kind))
      const group = models.get(key).clone()
      if (boss) group.userData.crown = group.children.at(-1)
      root.add(group)
      const max = boss
        ? Math.round([235, 300, 405, 260, 585, 775][zone])
        : classes[kind][2] + zone * 2
      const angle = (i / n) * Math.PI * 2 + formation * 1.25
      group.position.set(
        boss
          ? n === 2
            ? i
              ? 58
              : -58
            : 0
          : i === 0
            ? 0
            : (i % 2 ? 1 : -1) * (34 + i * 8),
        boss ? 7 : i === 0 ? 2 : Math.cos(angle) * 21,
        -(boss ? 198 : 86 + i * 24),
      )
      if (incoming) {
        // Bring new flights in from alternating sides of the current view.
        const slot = i - (n - 1) / 2
        group.position.set(
          flank * (72 + slot * 28),
          42 * Math.sin(angle) + flank * 17,
          -175 - Math.abs(slot) * 22,
        )
      }
      group.position.applyQuaternion(pilot.quaternion).add(pilot.position)
      group.lookAt(pilot.position)
      enemies.push({
        group,
        kind,
        name: boss ? names[zone] : classes[kind][0],
        hp: max,
        max,
        phase: angle,
        boss,
        fire: 1.8 + i * 0.68,
        hit: 0,
      })
    }
  }
  function clear() {
    for (const b of bolts) recycle(b)
    for (const port of ports) port.visible = false
    api.flash = 0
    for (const b of bursts) {
      root.remove(b.o)
      b.o.traverse((o) => o.material.dispose())
    }
    for (const e of enemies) root.remove(e.group)
    enemies.length = bolts.length = bursts.length = 0
  }
  api.reset = (n = 0, retry = false) => {
    if (!retry) {
      bank = 0
      checkpoint = upgrades.map(() => 0)
      if (api.daily) {
        checkpoint[0] = n
        checkpoint[1] = n
        checkpoint[2] = Math.floor(n / 2)
      }
      saved = stats()
    }
    api.stats = { ...saved }
    rollWait = precision = fireWait = comboTimer = api.shake = 0
    build = [...checkpoint]
    split = slow = bounty = 0
    api.waiting = false
    clear()
    while (drops.length) removeDrop(0)
    rapid = cloak = chain = streak = kills = 0
    $('buff').textContent = ''
    $('warning').textContent = ''
    field.visible = pulse.visible = false
    zone = api.zone = n
    wave = points = cool = delay = immune = rolling = combo = api.roll = 0
    points = bank
    hp = capacity()
    placeMap()
    active = api.started = true
    over = false
    spawn()
    hud()
  }
  api.advance = (id) => {
    if (!api.waiting || !upgrades[id]) return
    build[id] += wave === 2 ? 2 : 1
    api.waiting = false
    if (++wave === 3) {
      zone++
      wave = 0
      saved = { ...api.stats }
      bank = points
      checkpoint = [...build]
      placeMap()
      hp = capacity()
    } else hp = Math.min(capacity(), hp + 28 + (id === 1 ? 20 : 0))
    streak = chain = 0
    immune = 1
    cool = 0
    rollWait = precision = fireWait = comboTimer = rolling = api.roll = 0
    active = api.started = true
    spawn()
    hud()
  }
  api.spin = (s) => {
    if (rollWait > 0 || over || api.waiting) return
    rollWait = recharge()
    precision = 0.24
    // Capture the displayed cue at keydown. Projectile dodges cannot consume it.
    pulseDodged = warning > 0 && warning <= pulseWindow
    active = api.started = true
    rolling = 0.72
    direction = s
    immune = 0.45
    if (build[6]) split = Math.max(split, build[6] * 1.5)
    if (build[7])
      for (const b of bolts)
        if (
          !b.ally &&
          b.o.position.distanceTo(pilot.position) < 30 * build[7]
        ) {
          sparks.pop(b.o.position, 6)
          b.life = 0
        }
    audio.effect('swoop', 0.41, 1, s * 0.55)
    audio.note(294, 0.43, 0.08)
  }
  function hud() {
    api.points = points
    if (
      over &&
      points > Number(localStorage.getItem(recordKey(api.daily)) || 0)
    )
      localStorage.setItem(recordKey(api.daily), points)
    $('rollMeter').style.setProperty(
      '--charge',
      100 * (1 - rollWait / recharge()) + '%',
    )
    $('rollLabel').textContent =
      rollWait > 0 ? 'ROLL  ' + rollWait.toFixed(1) + 's' : 'ROLL READY'
    $('rollMeter').classList.toggle('ready', rollWait <= 0)
    health.style.width = (100 * hp) / capacity() + '%'
    $('shieldValue').textContent = hp + ' / ' + capacity()
    stage.textContent = over
      ? (hp ? 'VICTORY' : 'SHIP LOST') + '  ·  ' + points
      : (wave === 2
          ? names[zone].toUpperCase()
          : 'WAVE ' + (wave + 1) + ' / 3') +
        '   ·   ' +
        String(points).padStart(5, '0')
    const left = reserves + enemies.length
    $('remaining').textContent =
      left === 0
        ? 'SECTOR CLEAR'
        : left + ' ' + (left === 1 ? 'HOSTILE' : 'HOSTILES') + ' LEFT'
    if (wave === 2) {
      const remaining = bossHealth()
      bossBar.hidden = remaining === 0
      bossBar.firstElementChild.style.width =
        (100 * remaining) / api.bossHP + '%'
    }
  }
  const fxMat = new T.MeshBasicMaterial({
    color: 0xffa553,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  })
  function burst(pos, scale) {
    sparks.pop(pos, scale > 20 ? 270 : 90)
    const o = mesh(root, flashBall, fireball())
    o.position.copy(pos)
    const shock = mesh(o, loop, fxMat.clone())
    shock.scale.set(1.55, 1.55, 0.34)
    shock.lookAt(pilot.position)
    glow(o, 0xff7932, 5, 0, 0, 0)
    bursts.push({ o, life: 1, scale })
    flare.position.copy(pos)
    flare.intensity = scale * 410
    api.shake = scale > 20 ? 0.45 : 0.14
    audio.effect(
      'blast',
      scale > 20 ? 0.72 : 0.46,
      scale > 20 ? 0.67 : 0.91 + Math.random() * 0.25,
    )
  }
  function bolt(pos, v, ally, lock = null) {
    let o
    if (ally) {
      o = pulses.pop()
      if (o) root.add(o)
      else o = laserPulse(root, blue)
      o.material = rapid ? gold : blue
    } else {
      o = pool.pop()
      if (o) root.add(o)
      else {
        o = mesh(root, flashBall, marker)
        glow(o, 0xff156c, 5, 0, 0, 0)
      }
    }
    o.position.copy(pos)
    o.lookAt(tmp.copy(pos).add(v))
    if (ally) api.stats.shots++
    bolts.push({ o, v: v.clone(), ally, lock, life: ally ? 1.45 : 5 })
  }
  api.update = (dt, key, travel) => {
    api.flash = (api.flash || 0) * Math.exp(-dt * 38)
    for (const port of ports) {
      port.material.opacity *= Math.exp(-dt * 39)
      if (port.material.opacity < 0.025) port.visible = false
    }
    flare.intensity *= Math.exp(-dt * 7)
    api.shake = (api.shake || 0) * Math.exp(-dt * 8)
    if (over || api.waiting) return
    if (
      key(
        'Space',
        'KeyW',
        'KeyA',
        'KeyD',
        'KeyS',
        'ArrowUp',
        'ArrowDown',
        'ArrowLeft',
        'ArrowRight',
        'KeyR',
        'ShiftLeft',
        'ShiftRight',
        'Mouse',
        'PadStick',
      )
    )
      active = api.started = true
    if (station.userData.rotor) station.userData.rotor.rotation.z += dt * 0.062
    else station.rotation.z += dt * [0.036, 0.025, 0, 0.11, 0.018, -0.045][zone]
    if (!active) return
    api.stats.elapsed += dt
    rollWait = Math.max(0, rollWait - dt)
    precision = Math.max(0, precision - dt)
    fireWait = Math.max(0, fireWait - dt)
    comboTimer = Math.max(0, comboTimer - dt)
    age += dt
    cool -= dt
    immune -= dt
    rolling = Math.max(0, rolling - dt)
    api.slip =
      rolling > 0 ? direction * 28 * Math.sin((Math.PI * rolling) / 0.72) : 0
    api.roll =
      direction * 2 * Math.PI * T.MathUtils.smoothstep(rolling, 0, 0.72)
    const pos = pilot.position
    sparks.tick(dt)
    collect(dt, pos)
    const rule = api.daily ? dailyRule : ''
    const enemyDt = dt * (slow ? 0.48 : 1)
    const impact = rule === 'Glass cannon' ? 14 : 9
    const leader = api.boss && enemies.find((e) => e.boss)
    if (reserves > 0) {
      if (api.boss) {
        const threshold = reserves === escorts ? 0.35 : 0.72
        if (bossHealth() <= threshold * api.bossHP) reinforce()
      } else if (!enemies.length || (enemies.length <= 2 && age >= nextArrival))
        reinforce()
    }
    if (leader && [0, 2, 5].includes(zone)) {
      surge -= dt
      if (surge <= 0 && warning <= 0) {
        pulseDodged = false
        warning = 1.25
        surge = zone === 2 ? 5 : zone === 5 ? 3.6 : 4.35
        audio.note(196, 1.25, 0.15)
        audio.note(202, 1.25, 0.13)
      }
      if (warning > 0) {
        warning -= dt
        $('warning').textContent =
          warning > pulseWindow
            ? zone === 2
              ? 'DIVE INCOMING'
              : 'PULSE CHARGING'
            : document.body.classList.contains('gamepad')
              ? 'ROLL NOW   ·   LB / RB'
              : 'ROLL NOW   ·   Q / E'
        pulse.visible = true
        pulse.position.lerpVectors(
          leader.group.position,
          pos,
          1 - Math.max(0, warning / 1.25),
        )
        pulse.lookAt(pos)
        pulse.scale.setScalar(9 + warning * 23)
        if (warning <= 0) {
          if (!pulseDodged && cloak <= 0) {
            api.stats.damage += 24
            hp = Math.max(0, hp - 24)
            streak = 0
            $('damage').animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: 520,
            })
            if (!hp) {
              over = true
              api.started = false
              $('warning').textContent = ''
              say('Ship lost · Enter to retry this region', 999)
              hud()
              return
            }
          } else if (pulseDodged) {
            api.stats.dodges++
            hp = Math.min(capacity(), hp + 16)
            $('prize').textContent = 'Pulse absorbed · +16 shield'
            $('prize').animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: 1300,
            })
            points += 500
            audio.note(880, 1)
          }
        }
      }
    }
    if (warning <= 0 || !leader) {
      warning = 0
      pulse.visible = false
      $('warning').textContent = ''
    }
    forward.set(0, 0, -1).applyQuaternion(pilot.quaternion)
    let best = -Infinity
    let threatTime = Infinity
    api.threat = null
    const prev = api.focus
    api.focus = null
    const strafe = tmpStrafe
    for (const e of enemies) {
      const { group: g, boss, phase, kind } = e
      const profile = classes[kind]
      const orbit = age + phase
      if (boss && zone === 4 && (e.jump ?? 3.5) - age < 0.8) {
        if (!e.blink) {
          e.blink = true
          audio.note(740, 0.6, 0.1)
        }
        $('warning').textContent = 'PHASE SHIFT'
      }
      if (boss && zone === 4 && age > (e.jump ?? 3.5)) {
        e.blink = false
        e.jump = age + 3.5
        g.position
          .set(Math.sin(age) * 125, Math.cos(age) * 76, -125)
          .applyQuaternion(pilot.quaternion)
          .add(pos)
        sparks.pop(g.position, 100)
        e.fire = 0.52
      }
      if (boss && zone === 2)
        g.children
          .slice(2)
          .forEach(
            (part, j) =>
              (part.position.x = Math.sin(orbit * 3 - j * 0.62) * j * 0.83),
          )
      const rel = tmp.subVectors(g.position, pos),
        d = rel.length()
      const score =
        forward.dot(rel.normalize()) + (prev === e ? 0.07 : 0) - d * 0.00025
      if (score > best) {
        api.focus = e
        best = score
      }
      strafe.crossVectors(rel, up).normalize()
      g.position.addScaledVector(travel, boss ? 0.86 : 0.68)
      const distance = boss
        ? [
            180,
            159 + 30 * Math.sin(age),
            warning > 0 ? 54 : 199,
            140,
            180,
            205,
          ][zone]
        : kind === 1
          ? 86 + 57 * Math.sin(orbit * 1.85)
          : kind === 3
            ? e.fire < 1
              ? 210
              : 130
            : profile[3] + 24 * Math.cos(orbit)
      const drift = boss ? [16, 56, 38, 64, 26, 43][zone] : profile[4]

      g.position.addScaledVector(
        rel,
        T.MathUtils.clamp(distance - d, -(boss && zone === 2 ? 134 : 66), 86) *
          enemyDt,
      )
      g.position.addScaledVector(
        strafe,
        enemyDt *
          drift *
          (rule === 'Crosswind' ? 1.5 : 1) *
          (boss && zone === 3
            ? phase
              ? -1
              : 1
            : Math.sin(age * (kind === 1 ? 1.85 : 0.94) + phase + 0.6)),
      )
      g.position.y +=
        enemyDt *
        ((kind === 4 ? 60 : boss && zone === 1 ? 43 : 14) *
          Math.cos(age * 1.2 + phase) -
          0.26 * (g.position.y - pos.y))
      g.lookAt(pos)
      g.rotateZ(0.42 * Math.sin(age + phase))
      if (boss)
        g.userData.crown.rotation.z +=
          enemyDt *
          (zone === 2 ? 0.08 : zone === 1 ? 1.42 : e.drop ? -1.35 : 0.48)
      e.hit -= dt
      g.scale.setScalar(
        (boss ? (zone === 3 ? 2.42 : 3.6) : 1.22) * (e.hit > 0 ? 1.085 : 1),
      )
      e.fire -= enemyDt * (rule === 'Hot pursuit' ? 1.3 : 1)
      if (boss && [1, 3].includes(zone) && e.fire < 0.7) {
        if (!e.tell) {
          e.tell = true
          audio.note(220, 0.28, 0.05)
        }
        $('warning').textContent =
          zone === 1 ? 'SPIRAL  ·  BREAK AWAY' : 'CROSSFIRE  ·  BANK NOW'
      }
      if (e.fire <= 0) {
        e.tell = false
        const pattern = boss
          ? [5, 8, 3, 3, 7, e.drop ? 13 : 9][zone]
          : profile[5]
        for (let j = 0; j < pattern; j++) {
          const a =
            ((j - 1) * Math.PI * 2) / Math.max(1, pattern - 1) +
            age * (zone === 1 ? 3 : 0.94)
          aim.subVectors(pos, g.position)
          // Straight flight is predictable. Changing speed or banking beats lead shots.
          if (!j && (boss || kind === 3 || kind === 1)) {
            const speed = boss
              ? [96, 99, 135, 108, 166, 122][zone]
              : kind === 3
                ? 157
                : 83 + zone * 6
            aim.addScaledVector(
              travel,
              (Math.min(1.9, d / speed) * 0.94) / Math.max(0.001, dt),
            )
          }
          if (j) {
            if ((boss && [0, 2, 3].includes(zone)) || (!boss && kind === 2)) {
              aim.addScaledVector(strafe, (j - pattern / 2) * 14)
              if (zone === 2) aim.y += (j - 1.5) * 24
            } else {
              const radius = zone === 1 ? 12 + 3 * j : 22
              aim.y += Math.sin(a) * radius
              aim.addScaledVector(strafe, Math.cos(a) * radius)
            }
          }
          bolt(
            g.position,
            aim
              .normalize()
              .multiplyScalar(
                boss
                  ? [96, 99, 135, 108, 166, 122][zone]
                  : kind === 3
                    ? 157
                    : 83 + zone * 6,
              ),
            false,
          )
        }
        e.fire = boss
          ? [1.2, 0.88, 1.15, 1.75, 1.47, 1.04][zone] * (e.drop ? 0.81 : 1)
          : profile[6] + api.random()
      }
    }
    // Keep guidance inside the visible aiming cone. Manual shots earn more.
    const assisted = api.assisted
    assistMemory = assisted ? 0.55 : Math.max(0, assistMemory - dt)
    const alignment = api.focus
      ? tmp.subVectors(api.focus.group.position, pos).normalize().dot(forward)
      : -1
    // Forgiving guidance, but only independently lined-up hits earn the bonus.
    api.locked = alignment > (assisted ? 0.968 : 0.989)
    api.precise =
      assistMemory === 0 && alignment > Math.cos((5 * Math.PI) / 180)
    if (enemies.length && cool <= 0 && key('Space', 'Mouse')) {
      const lock = api.locked ? api.focus : null
      const first = combo++ % 2
      const steady = $('steady').checked
      api.flash = steady ? 0 : 1
      for (let n = 0; n < (split ? 2 : 1); n++) {
        const port = ports[first ^ n]
        port.visible = !steady
        port.material.opacity = 0.94
        port.material.color.set(rapid ? 0xffae25 : 0x32dcff)
        const src = port.getWorldPosition(new V())
        bolt(src, aim.copy(forward).multiplyScalar(385), true, lock)
      }
      const interval = (rapid ? 0.065 : 0.13) / (1 + 0.15 * build[2])
      // Keep average energy stable as the firing cadence increases.
      audio.effect(
        'shot',
        0.235 * Math.sqrt(interval / 0.13),
        (rapid ? 1.11 : split ? 0.89 : 1) + Math.random() * 0.075 - 0.0375,
        split ? 0 : first ? 0.27 : -0.27,
      )
      for (let n = 1; n <= (split ? 2 : 1); n++)
        bolts.at(-n).manual = api.precise
      cool = interval
    }
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i],
        p = b.o.position
      if (b.lock?.hp > 0) {
        const desired = tmp.subVectors(b.lock.group.position, p).normalize()
        if (desired.dot(b.v) < 0.76 * 385) b.lock = null
        else
          b.v
            .lerp(desired.multiplyScalar(385), 1 - Math.exp(-16 * dt))
            .setLength(385)
      }
      if (b.ally) b.o.lookAt(tmp.copy(p).add(b.v))
      if (!b.ally && b.life > 0) {
        const eta = tmp.subVectors(pos, p).dot(b.v) / b.v.lengthSq()
        if (
          eta > 0 &&
          eta < 0.95 &&
          eta < threatTime &&
          tmp.addScaledVector(b.v, -eta).lengthSq() < 135
        ) {
          threatTime = eta
          incoming
            .subVectors(p, pos)
            .applyQuaternion(inv.copy(pilot.quaternion).invert())
          api.threat = Math.atan2(incoming.x, incoming.y)
        }
      }
      if (!b.ally) {
        // Taper the tracer as it passes the chase camera.
        const size = T.MathUtils.clamp(p.distanceTo(pos) / 34, 0.16, 0.88)
        b.o.scale.set(size, size, 2.5 * size)
      }
      const distance = b.v.length() * enemyDt
      b.life -= dt
      if (b.ally) {
        for (const e of enemies) {
          if (e.hp <= 0) continue
          const along = T.MathUtils.clamp(
            tmp.subVectors(e.group.position, p).dot(b.v) / b.v.lengthSq(),
            0,
            dt,
          )
          if (tmp.addScaledVector(b.v, -along).length() > (e.boss ? 25 : 7.5))
            continue
          api.stats.hits++
          b.manual = b.manual && b.lock === e
          if (b.manual) {
            api.stats.manual++
            if (!key('KeyR')) api.charge = Math.min(1, api.charge + 0.055)
          }
          e.hp = Math.max(
            0,
            e.hp -
              (rapid ? 2 : 1) *
                (1 + build[0] * 0.25) *
                (b.manual ? 1.35 : 1) *
                (rule === 'Glass cannon' ? 1.5 : 1),
          )
          fireWait = 0.105
          e.hit = 0.055
          b.life = 0
          points += 10
          sparks.pop(p, 7)
          if (e.boss && !e.drop && e.hp <= e.max * 0.5) {
            e.drop = true
            drop(e.group.position, 1)
            e.group.userData.crown.scale.setScalar(1.32)
            audio.note(110, 2, 0.18)
          }
          if (!e.hp) {
            api.stats.kills++
            if (build[8] && api.stats.kills % 3 === 0) rapid += build[8]
            chain = 4
            streak = Math.min(6, streak + 1)
            api.stats.chain = Math.max(api.stats.chain, streak)
            if (!e.boss && kills++ % 3 === 0)
              drop(e.group.position, Math.floor(kills / 3) % prizes.length)
            const gain =
              (e.boss ? 2000 : 200) *
              streak *
              (bounty ? 2 : 1) *
              (b.manual ? 1.5 : 1)
            points += gain
            $('kill').textContent = (b.manual ? 'PRECISE  ' : '') + '+' + gain
            comboTimer = 0.75
            hp = Math.min(capacity(), hp + 3 * build[5])
            burst(e.group.position, e.boss ? 73 : 16)
            root.remove(e.group)
            enemies.splice(enemies.indexOf(e), 1)
            if (!enemies.length) {
              if (!reserves) delay = 1.65
              api.focus = null
            }
          }
          break
        }
      } else if (b.life > 0 && p.distanceTo(pos) < 4 + distance * 0.48) {
        b.life = 0
        if (precision > 0 && enemies.length) {
          precision = 0
          points += 350
          api.stats.dodges++
          $('kill').textContent = 'PERFECT ROLL  +350'
          comboTimer = 0.8
          audio.note(988, 0.5, 0.085)
        }
        if (immune <= 0 && cloak <= 0 && enemies.length) {
          api.stats.damage += impact
          streak = 0
          hp = Math.max(0, hp - impact)
          immune = 0.65
          audio.effect('impact', 0.52)
          api.shake = 0.29
          $('damage').animate([{ opacity: 0.85 }, { opacity: 0 }], {
            duration: 400,
          })
          if (!hp) {
            over = true
            api.started = false
            $('warning').textContent = ''
            say(
              'Ship lost &nbsp; · &nbsp; Press Enter to retry this region',
              999,
            )
            hud()
            return
          }
        }
      }
      p.addScaledVector(b.v, b.ally ? dt : enemyDt)
      if (b.life <= 0) {
        recycle(b)
        bolts.splice(i, 1)
      }
    }
    if (!api.focus?.hp) api.focus = null
    $('kill').style.opacity = Math.min(1, comboTimer * 4)
    $('reticle').classList.toggle('hit', fireWait > 0)
    $('danger').hidden = api.threat === null
    if (api.threat !== null)
      $('danger').style.transform =
        'translate(-50%,-50%) rotate(' + api.threat + 'rad)'
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]
      b.life -= dt * 1.7
      b.o.scale.setScalar((1 - b.life) * b.scale)
      b.o.material.uniforms.age.value = 1 - b.life
      b.o.children[0].material.opacity = Math.max(0, b.life) ** 2 * 0.68
      b.o.children[1].material.opacity = Math.max(0, b.life * 0.7)
      if (b.life <= 0) {
        root.remove(b.o)
        b.o.traverse((o) => o.material.dispose())
        bursts.splice(i, 1)
      }
    }
    if (!over && delay > 0 && (delay -= dt) <= 0) {
      if (drops.length) {
        delay = 0.1
        return
      }
      clear()
      api.started = false
      field.visible = pulse.visible = false
      if ((api.daily || zone === regions.length - 1) && wave === 2) {
        over = true
        say(
          (api.daily ? 'Daily complete · ' : 'All six regions clear · ') +
            points +
            ' points<br>Enter to play again',
          999,
        )
      } else {
        api.waiting = true
        api.onClear(zone, wave, points, build)
      }
    }
    hud()
  }
  api.retry = () => (over ? (hp ? 0 : zone) : null)
  return api
}
