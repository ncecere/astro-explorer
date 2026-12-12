import { solidWorld, contactTime } from './collisions.js'
import { pickupSprite, powerDisplay } from './pickups.js'
import { flightRoute } from './routes.js'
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
const flashBall = new T.SphereGeometry(1, 12, 8)
const marker = new T.MeshBasicMaterial({ color: 0xff4062 })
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
    boss
      ? 'iris'
      : [
          'shrike',
          'dart',
          'iris',
          'wraith',
          'hornet',
          'weaver',
          'phantom',
          'lancer',
        ][kind],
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
    if (kind === 5) body.scale.setScalar(0.93)
    if (kind === 6) body.scale.setScalar(0.96)
  }
  glow(group, color, boss ? 10 : 6, 0, 0, 4.7, 0.82)
  if (!boss) {
    for (const s of [-1, 1]) glow(group, color, 4, s * 2.55, 0, 3.13)
  } else {
    const crown = new T.Group()
    crown.name = 'blade-crown'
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
    if (zone === 5) {
      for (let i = 0; i < 3; i++) {
        const plate = mesh(
          crown,
          new T.TorusGeometry(6.2, 1.16, 8, 28, 1.93),
          hull,
          0,
          0,
          4,
        )
        plate.name = 'plate-' + i
        plate.rotation.z = (i * 2 * Math.PI) / 3
        mesh(
          plate,
          new T.TorusGeometry(6.2, 0.13, 6, 28, 1.93),
          lit,
          0,
          0,
          1.14,
        )
      }
    }
    group.scale.setScalar(3.6)
  }
  return group
}
export function battle(scene, pilot, craft, audio, say, fleet, rocks) {
  const solids = solidWorld(rocks)
  let bump = 0,
    approach = false
  const shotEnd = new V(),
    beforeMove = new V(),
    contactSide = new V()
  const sideOf = (normal) =>
    -contactSide
      .copy(normal)
      .applyQuaternion(inv.copy(pilot.quaternion).invert()).x
  const root = new T.Group()
  scene.add(root)
  const flare = new T.PointLight(0xff6331, 0, 190, 1.7)
  root.add(flare)
  const route = flightRoute(root)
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
    bank = 0,
    savedWave = 0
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
  const showPowers = powerDisplay($('buff'), prizes)
  // Draw without replacement. A separate stream keeps loot independent
  // of the number of shots fired by the enemy formation.
  // Run the pickup fade on flight time so a collision alert or pause
  // cannot consume the time available to read the confirmation.
  let prizeTime = 0
  function tickPrize(dt) {
    if (!prizeTime) return
    if (innerHeight <= 560 && !$('proximity').hidden) return
    prizeTime = Math.max(0, prizeTime - dt)
    $('prize').style.opacity = Math.min(1, prizeTime / 0.46)
  }
  let drawLoot
  const bag = []
  function nextDrop() {
    if (!bag.length) bag.push(0, 1, 2, 3, 4, 5)
    if (hp < capacity() * 0.42 && bag.includes(1))
      return bag.splice(bag.indexOf(1), 1)[0]
    const options =
      hp >= capacity() && bag.length > 1
        ? bag.filter((kind) => kind !== 1)
        : bag
    const kind = options[Math.floor(drawLoot() * options.length)]
    return bag.splice(bag.indexOf(kind), 1)[0]
  }
  function drop(position, kind) {
    const orb = new T.Group()
    root.add(orb)
    orb.position.copy(position)
    orb.add(pickupSprite(kind))
    glow(orb, hues[kind], 20, 0, 0, 0)
    drops.push({ orb, kind, age: 0 })
  }
  function removeDrop(i) {
    const { orb } = drops[i]
    root.remove(orb)
    // Only the halo is per-drop. Sprites share their six cached materials.
    orb.children[1].material.dispose()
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
      d.age += dt
      const dist = o.position.distanceTo(pos)
      if (d.age > 7) {
        removeDrop(i)
        continue
      }
      if ((rolling && dist <= 175) || dist <= 68) d.pulled = true
      if (d.age > 0.48 && d.pulled)
        o.position.lerp(
          pos,
          Math.min(
            1,
            (dt * (rolling ? 390 : 126 + d.age * 40)) / Math.max(1, dist),
          ),
        )
      // Limit the apparent size during the final sprint toward the camera.
      const remaining = o.position.distanceTo(pos)
      o.scale.setScalar(Math.min(1, remaining / 58))
      if (remaining < 7) {
        const bonus = build[4] * 2
        if (!d.kind) rapid = 6 + bonus
        const repair = Math.min(capacity() - hp, 38)
        const extra = (38 - repair) * 10
        if (d.kind === 1) {
          hp += repair
          points += extra
        }
        if (d.kind === 2) cloak = 4 + bonus
        if (d.kind === 3) split = 7 + bonus
        if (d.kind === 4) slow = 6 + bonus
        if (d.kind === 5) bounty = 10 + bonus
        points += 125
        audio.signal('pickup', panAt(o.position), d.kind)
        $('prize').style.color =
          '#' + hues[d.kind].toString(16).padStart(6, '0')
        $('prize').textContent =
          d.kind === 1
            ? 'Shield cell' +
              (repair ? ' +' + repair : '') +
              (extra ? ' · +' + extra + ' pts' : '')
            : prizes[d.kind] + ' online'
        prizeTime = 1.45
        removeDrop(i)
      }
    }
    field.visible = cloak > 0 && !rolling

    showPowers(streak, rapid, cloak, split, slow, bounty, chain)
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
    column = new V(),
    startPos = new V(),
    heading = new V(),
    attitude = new T.Matrix4(),
    desired = new T.Quaternion(),
    bankRotation = new T.Quaternion(),
    axis = new V(0, 0, 1),
    axisZero = new V(),
    inv = new T.Quaternion(),
    incoming = new V()
  const forward = new V(),
    tmp = new V(),
    aim = new V(),
    up = new V(0, 1, 0)
  const api = {
    camera: solids.camera,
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
  let chosen, selectedUntil, nextHazard, hazardTime, relayChain
  const intercept = new V()
  const ice = new T.Group()
  const iceSkin = new T.MeshStandardMaterial({
    color: 0x7fe8ff,
    metalness: 0.31,
    roughness: 0.22,
    flatShading: true,
    emissive: 0x123456,
  })
  const shard = new T.OctahedronGeometry(1)
  for (let i = 0; i < 7; i++) {
    const a = i * 2.4
    const part = mesh(
      ice,
      shard,
      iceSkin,
      5 * Math.cos(a),
      5 * Math.sin(a),
      i - 3,
    )
    part.scale.set(4, 7 + i, 4)
    part.rotation.z = a
  }
  root.add(ice)
  ice.visible = false
  api.skipGate = () => {
    if (!route.active || !route.canSkip || over || api.waiting) return
    route.stop()
    api.focus = chosen = null
    reinforce()
    say('Bypass · Interceptors inbound', 1)
  }
  api.cycle = () => {
    if (route.active && api.focus !== route.target) {
      chosen = null
      api.focus = route.target
      return
    }
    if (!enemies.length || api.waiting || over) return
    chosen = enemies[(enemies.indexOf(api.focus) + 1) % enemies.length]
    api.focus = chosen
    selectedUntil = route.active ? Infinity : age + 4
    audio.note(690, 0.13, 0.09)
  }
  function spawn() {
    solids.select(station, route.target.group)
    approach = false
    $('proximity').hidden = true
    bump = 0
    chosen = null
    prizeTime = 0
    $('prize').style.opacity = 0
    for (const id of ['kill', 'prize']) {
      $(id)
        .getAnimations()
        .forEach((animation) => animation.cancel())
      $(id).textContent = ''
    }
    bag.length = 0
    drawLoot = api.daily ? seededRandom(wave + 31) : Math.random
    selectedUntil = hazardTime = relayChain = 0
    ice.visible = false
    nextHazard = 4

    route.stop()
    api.random = api.daily ? seededRandom(wave) : Math.random
    assistMemory = 0
    api.slip = 0
    api.priority = null
    api.boss = wave === 2
    api.wave = wave
    if (!api.boss) api.links = 0
    api.objective =
      wave === 0
        ? [
            'Chain 3 kills · 4s between kills · Hits break the chain',
            'Hunt the couriers · Their escorts scatter',
            'Icefall · Bank away from incoming crystals',
            'Survive 70 seconds · Kills cut the timer',
            'Hunt the Phantoms · Force a retreat',
            'Solar front · Boost through the flare',
          ][zone]
        : ''
    api.hunt = wave === 0 && (zone === 1 || zone === 4)
    api.survival = wave === 0 && zone === 3 ? 70 : 0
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
    reserves =
      zone === 1 && !api.boss
        ? wave === 0
          ? 20
          : 24
        : zone === 4 && wave === 0
          ? 20
          : api.boss
            ? escorts * 2
            : wave === 1 && zone >= 2
              ? [20, 19, 22, 24][zone - 2]
              : 12 + zone * 3 + wave * 4
    if (api.boss) {
      deploy(zone === 3 ? 2 : 1, true)
      api.bossHP = bossHealth()
      rapid = Math.min(rapid, 1.2)
      // Keep earned links on boss retries and reset them at the next region.
      if (api.links) {
        if (zone === 0) cloak = api.links * 1.5
        if (zone === 1) rapid += api.links
        if (zone === 2) slow = api.links * 2
        if (zone === 3) split = api.links * 2
        if (zone === 4) cloak = api.links * 1.5
        if (zone === 5) rapid += api.links * 1.5
      }
      audio.effect('alarm', 0.22)
    } else reinforce()
    api.focus = enemies[0]
  }

  function reinforce() {
    const cap = api.hunt ? 4 : 5 + Math.floor(zone / 2) + wave
    let size = api.boss ? escorts : Math.min(reserves, cap - enemies.length)
    // Keep a useful last squad without changing the total enemy count.
    if (!api.boss && !api.hunt && reserves > size && reserves - size < 3) {
      if (reserves < 6) {
        if (enemies.length) return
        size = reserves
      } else size = Math.floor(reserves / 2)
    }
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
        : api.hunt && i === 0
          ? zone === 1
            ? 1
            : 6
          : zone === 1 && wave === 1 && formation === 1 && i === 0
            ? 5
            : zone >= 2 && i === 0
              ? 5 + ((formation + zone - 2) % Math.min(3, zone - 1))
              : zone >= 3 && i === 1 && formation % 2 === 1
                ? api.hunt
                  ? 5
                  : 5 + ((formation + zone - 1) % Math.min(3, zone - 1))
                : (i + mix + formation) % Math.min(5, zone + wave + 2)
      const key = zone + '-' + boss + '-' + kind
      if (!models.has(key)) models.set(key, vessel(zone, boss, fleet, kind))
      const group = models.get(key).clone()
      if (boss) group.userData.crown = group.getObjectByName('blade-crown')
      root.add(group)
      const priority = api.hunt && i === 0
      const guard = api.boss && !boss && (zone === 0 || zone === 5) && i === 0
      if (guard) {
        const beacon = mesh(group, loop, marker)
        beacon.scale.setScalar(7)
      }
      const max = boss
        ? Math.round([235, 435, 405, 260, 565, 1240][zone])
        : classes[kind][2] +
          zone * 2 +
          (priority ? 20 + zone * 3 : guard ? (zone === 5 ? 72 : 14) : 0)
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
      // Pick a free entry lane before a flight arrives.
      const entry = group.position.clone().sub(pilot.position)
      for (let attempt = 0; attempt < 8; attempt++) {
        if (solids.clear(pilot.position, group.position, boss ? 23 : 6)) break
        entry.applyAxisAngle(up, Math.PI / 4)
        group.position.copy(pilot.position).add(entry)
      }
      group.lookAt(pilot.position)
      enemies.push({
        group,
        kind,
        priority,
        guard,
        name: guard
          ? zone === 5
            ? 'Solar relay'
            : 'Shield relay'
          : priority
            ? zone === 1
              ? '◆ Courier'
              : '◆ Phantom'
            : boss
              ? zone === 5
                ? 'Helios · Armor 3'
                : names[zone]
              : classes[kind][0],
        plates: boss && zone === 5 ? 3 : 0,
        volley: 0,
        hp: max,
        max,
        phase: angle,
        boss,
        fire: 1.8 + i * 0.68,
        hit: 0,
      })
    }
  }
  function withdraw() {
    for (const enemy of enemies) {
      enemy.hp = 0
      sparks.pop(enemy.group.position, 18)
      root.remove(enemy.group)
    }
    enemies.length = 0
    api.focus = null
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
      api.retries = savedWave = bank = 0
      checkpoint = upgrades.map(() => 0)
      if (api.daily) {
        checkpoint[0] = n
        checkpoint[1] = n
        checkpoint[2] = Math.floor(n / 2)
      }
      saved = stats()
    }
    if (retry) api.retries++
    api.stats = { ...saved }
    rollWait = precision = fireWait = comboTimer = api.shake = 0
    build = [...checkpoint]
    split = slow = bounty = 0
    api.waiting = false
    clear()
    while (drops.length) removeDrop(0)
    rapid = cloak = chain = streak = kills = 0
    showPowers(0, 0, 0, 0, 0, 0)
    $('warning').textContent = ''
    field.visible = pulse.visible = false
    zone = api.zone = n
    cool = delay = immune = rolling = combo = api.roll = 0
    wave = savedWave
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
      placeMap()
      hp = capacity()
    } else hp = Math.min(capacity(), hp + 28 + (id === 1 ? 20 : 0))
    savedWave = wave
    saved = { ...api.stats }
    bank = points
    checkpoint = [...build]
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
    $('hull').classList.toggle('critical', hp <= capacity() * 0.3)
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
      api.survival && age > 0
        ? (api.survival + age <= 45.01 ? 'EVAC IN · ' : 'HOLD OUT · ') +
          Math.ceil(api.survival) +
          ' S'
        : api.hunt && age > 0 && left
          ? (zone === 1 ? 'HUNT COURIER' : 'HUNT PHANTOM') +
            ' · ' +
            (Math.ceil(reserves / 4) + Number(enemies.length > 0))
          : route.active
            ? route.hint +
              (!route.canSkip
                ? ''
                : document.body.classList.contains('gamepad')
                  ? ' · R3 SKIP'
                  : ' · G SKIP')
            : left === 0
              ? 'SECTOR CLEAR'
              : left + ' ' + (left === 1 ? 'HOSTILE' : 'HOSTILES') + ' LEFT'
    if (wave === 2) {
      if (enemies.some((e) => e.guard && e.hp > 0))
        $('remaining').textContent =
          zone === 5 ? 'BREAK SOLAR RELAY' : 'BREAK SHIELD RELAY'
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
  const localSound = new V(),
    listener = new T.Quaternion()
  function panAt(point) {
    return (
      0.88 *
      localSound
        .subVectors(point, pilot.position)
        .applyQuaternion(listener.copy(pilot.quaternion).invert())
        .normalize().x
    )
  }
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
      panAt(pos),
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
  api.update = (dt, key, travel, velocity) => {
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
    // Keep the fraction of a frame past readiness for sustained fire.
    // Discard unused time once ready so idle time cannot bank extra shots.
    cool = cool > 0 ? cool - dt : 0
    immune -= dt
    rolling = Math.max(0, rolling - dt)
    api.slip =
      rolling > 0 ? direction * 28 * Math.sin((Math.PI * rolling) / 0.72) : 0
    api.roll =
      direction * 2 * Math.PI * T.MathUtils.smoothstep(rolling, 0, 0.72)
    const pos = pilot.position
    sparks.tick(dt)
    bump -= dt
    const gate = route.target.group
    if (route.active) route.move(dt)
    const hit = solids.move(station, pos, travel, velocity, dt, gate, enemies)
    const near = !hit && bump <= 0 && solids.approach(pos, velocity)
    if (near && !approach) audio.signal('proximity')
    approach = near
    $('proximity').hidden = !near
    if (hit && hit.speed > 4 && bump <= 0) {
      bump = 0.75
      const loss =
        cloak > 0 ? 0 : Math.min(hit.ship ? 8 : 22, Math.ceil(hit.speed * 0.14))
      sparks.pop(pos, 16)
      audio.effect(
        'impact',
        0.32 + loss * 0.009,
        hit.rock ? 0.8 : 1.1,
        sideOf(hit.normal),
      )
      audio.signal(hit.rock ? 'gravel' : 'hull', sideOf(hit.normal))
      api.shake = 0.1 + loss * 0.012
      say(
        (hit.ship ? 'Hull' : hit.rock ? 'Asteroid' : 'Structure') +
          ' impact' +
          (loss ? ' · −' + loss + ' shield' : ''),
        0.95,
      )
      if (loss) {
        api.stats.damage += loss
        hp = Math.max(0, hp - loss)
        streak = 0
        if (hp > 0 && hp <= capacity() * 0.3 && hp + loss > capacity() * 0.3)
          audio.signal('critical')
        $('damage').animate([{ opacity: 0.6 }, { opacity: 0 }], {
          duration: 300,
        })
        if (!hp) {
          over = true
          api.started = false
          $('warning').textContent = ''
          say('Ship lost · Enter to retry this wave', 999)
          hud()
          return
        }
      }
    }
    // Lead calculations follow engine velocity, never the roll impulse or collision correction.
    travel.copy(velocity).multiplyScalar(dt)
    collect(dt, pos)
    const rule = api.daily ? dailyRule : ''
    const enemyDt = dt * (slow ? 0.48 : 1)
    const impact = rule === 'Glass cannon' ? 14 : 8 + zone
    const leader = api.boss && enemies.find((e) => e.boss)
    if (api.survival) {
      api.survival = Math.max(0, api.survival - dt)
      if (!api.survival) {
        withdraw()
        reserves = 0
        delay = 1.4
        audio.signal('clear')
        say('Evacuation complete', 1.5)
      } else if (!reserves) reserves = 6
    }
    if (reserves > 0) {
      if (api.boss && zone === 5) {
        // Tie the two relay flights to broken plates, independent of damage.
        if (leader && leader.plates <= (reserves === escorts ? 0 : 2)) reinforce()
      } else if (api.boss) {
        const threshold =
          reserves === escorts
            ? [0.35, 0.28, 0.4, 0.27, 0.32][zone]
            : [0.72, 0.82, 0.65, 0.55, 0.78][zone]
        if (bossHealth() <= threshold * api.bossHP) reinforce()
      } else if (
        wave === 1 &&
        (route.active ||
          !enemies.length ||
          // The late gates open under fire. A surviving escort occupies
          // one slot in the incoming formation until it is destroyed.
          (zone >= 2 && enemies.length === 1 && age >= nextArrival))
      ) {
        if (!route.active) {
          chosen = null
          if (!route.start(pilot, zone, formation - 1, solids)) {
            reinforce()
            return
          }
        }
        const result = route.update(dt, pos, key, rolling, true)
        if (result) {
          route.stop()
          chosen = null
          reinforce()
          if (result === 'pass') {
            api.links++
            points += 1200
            if (zone === 0) hp = Math.min(capacity(), hp + 18)
            if (zone === 1) rapid = Math.max(rapid, 6)
            if (zone === 2) slow = Math.max(slow, 5)
            if (zone === 3) split = Math.max(split, 5)
            if (zone === 4) cloak = Math.max(cloak, 4)
            if (zone === 5) bounty = Math.max(bounty, 8)
            audio.signal('clear')
            say(
              'Linked · +1,200 · ' +
                [
                  'Shield +18',
                  'Overdrive',
                  'Time bend',
                  'Twin shot',
                  'Phase cloak',
                  'Double score',
                ][zone],
              1.8,
            )
          } else say('Link missed · Interceptors inbound', 1.5)
        }
      } else if (
        !enemies.length ||
        (wave === 0 && !api.hunt && enemies.length <= 2 && age >= nextArrival)
      )
        reinforce()
    }
    if (
      leader &&
      (zone === 0 || zone === 2 || (zone === 5 && !leader.plates))
    ) {
      surge -= dt
      if (surge <= 0 && warning <= 0) {
        pulseDodged = false
        // Give a spent roll time to recover before the timed signal.
        warning = leader.windup = Math.max(1.25, rollWait + 0.5)
        if (zone === 2) {
          leader.clear = false
          leader.origin = leader.group.position.clone()
          leader.path = new V().subVectors(pos, leader.origin)
          leader.path.addScaledVector(travel, warning / dt)
          const endpoint = leader.origin.clone().add(leader.path)
          leader.interrupted = !!solids.block(leader.origin, endpoint, 21)
          if (leader.interrupted)
            leader.path.subVectors(endpoint, leader.origin)
        }
        surge = zone === 2 ? 5 : zone === 5 ? 3.6 : 4.35
        audio.signal('warning', 0, zone === 2 ? 3 : 0)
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
        if (zone === 2) {
          const progress = 1 - Math.max(0, warning / leader.windup)
          leader.diveStart = leader.group.position.clone()
          leader.group.position
            .copy(leader.origin)
            .addScaledVector(leader.path, progress ** 2)
          const miss = tmp.copy(leader.origin).add(leader.path).distanceTo(pos)
          leader.clear = leader.interrupted || miss > (leader.clear ? 34 : 39)
          $('warning').textContent = leader.clear
            ? 'DIVE CLEAR'
            : 'DIVE · BANK OR BOOST'
          if (warning <= 0) {
            pulseDodged = leader.interrupted || miss > 34 || rolling > 0
            leader.origin = null
          }
        }
        pulse.visible = zone !== 2
        pulse.position.lerpVectors(
          leader.group.position,
          pos,
          1 - Math.max(0, warning / leader.windup),
        )
        pulse.lookAt(pos)
        pulse.scale.setScalar(9 + warning * 23)
        if (warning <= 0) {
          if (!pulseDodged && cloak <= 0) {
            const loss = zone === 0 && age < 5 ? 16 : 24
            api.stats.damage += loss
            hp = Math.max(0, hp - loss)
            audio.effect('impact', 0.48)
            if (
              hp > 0 &&
              hp <= capacity() * 0.3 &&
              hp + loss > capacity() * 0.3
            )
              audio.signal('critical')
            api.shake = 0.29
            streak = 0
            $('damage').animate([{ opacity: 1 }, { opacity: 0 }], {
              duration: 520,
            })
            if (!hp) {
              over = true
              api.started = false
              $('warning').textContent = ''
              say('Ship lost · Enter to retry this wave', 999)
              hud()
              return
            }
          } else if (pulseDodged) {
            api.stats.dodges++
            hp = Math.min(capacity(), hp + 16)
            $('prize').style.color = ''
            $('prize').textContent =
              zone === 2
                ? 'Dive evaded · +16 shield'
                : 'Pulse absorbed · +16 shield'
            prizeTime = 1.3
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
    // Hazards commit to the predicted intercept at the start of the cue.
    if (wave === 0 && (zone === 2 || zone === 5) && enemies.length) {
      if (age >= nextHazard) {
        hazardTime = zone === 2 ? 1.65 : 1.85
        nextHazard = age + 8
        audio.signal('warning', 0, zone === 2 ? 8 : 2)
        if (zone === 2) {
          intercept.copy(pos).addScaledVector(travel, hazardTime / dt)
          ice.position
            .set(0, 18, -195)
            .applyQuaternion(pilot.quaternion)
            .add(pos)
          ice.visible = true
        }
      }
      if (hazardTime > 0) {
        if (zone === 2) {
          ice.position.lerp(intercept, Math.min(1, dt / hazardTime))
          ice.rotation.z += dt * 1.6
          $('warning').textContent = 'ICEFALL · BANK AWAY'
        } else {
          pulse.visible = true
          pulse.position
            .set(0, 0, -25 - hazardTime * 90)
            .applyQuaternion(pilot.quaternion)
            .add(pos)
          pulse.lookAt(pos)
          pulse.scale.setScalar(18 + hazardTime * 12)
          $('warning').textContent = 'SOLAR FRONT · BOOST'
        }
        hazardTime -= dt
        if (hazardTime <= 0) {
          const hit =
            zone === 2
              ? ice.position.distanceTo(pos) < 18
              : travel.length() / dt < 75
          if (hit) bolt(pos, new V(0, 0, -85), false)
          else {
            points += 450
            api.stats.dodges++
            audio.note(784, 0.23, 0.1)
            say(zone === 2 ? 'Icefall evaded · +450' : 'Solar charge · +450', 1)
            if (zone === 5) rapid = Math.max(rapid, 2)
          }
          ice.visible = pulse.visible = false
        }
      }
    } else if (wave === 0) ice.visible = false
    const guard = api.boss && enemies.find((e) => e.guard)
    api.priority = guard || enemies.find((e) => e.priority)
    forward.set(0, 0, -1).applyQuaternion(pilot.quaternion)
    let best = -Infinity
    let threatTime = Infinity
    api.threat = null
    const prev = api.focus
    api.focus = null
    const strafe = tmpStrafe
    for (const e of enemies) {
      const { group: g, boss, phase, kind } = e
      if (e.diveStart) {
        beforeMove.copy(e.diveStart)
        e.diveStart = null
      } else beforeMove.copy(g.position)
      const profile = classes[kind]
      const orbit = age + phase
      if (
        boss &&
        zone === 3 &&
        !e.enraged &&
        enemies.filter((x) => x.boss).length === 1
      ) {
        e.enraged = true
        e.name = 'Fury'
        // Cancel any pending paired attack when the formation breaks.
        e.tell = false
        e.volley = 0
        e.fire = Math.max(e.fire, 1.15)
        say('Twin severed · Fury unleashed', 1.6)
        audio.signal('blink', panAt(g.position))
      }
      if (kind === 5 && age >= (e.repair ?? 2.8)) {
        e.repair = age + 2.7
        const ally = enemies.find(
          (x) => x !== e && !x.boss && !x.priority && !x.guard && x.hp < x.max,
        )
        if (ally) {
          ally.hp = Math.min(ally.max, ally.hp + Math.ceil(ally.max * 0.48))
          sparks.pop(ally.group.position, 18)
          audio.signal('repair', panAt(g.position))
          say('Weaver repairing ' + ally.name, 0.9)
        }
      }
      if (e.priority && !e.breakaway && e.hp <= e.max * 0.6) {
        e.breakaway = true
        // Throw off tracking and cross the player's nose. The Phantom
        // relocates immediately while the Courier banks into a visible pass.
        for (const bolt of bolts) if (bolt.lock === e) bolt.lock = null
        if (kind === 6) e.jump = age
        else e.sprint = 0.85
        audio.effect('swoop', 0.36, 1.2)
      }
      if (kind === 6 && age >= (e.jump ?? 3)) {
        e.jump = age + 4
        audio.signal('blink', panAt(g.position))
        sparks.pop(g.position, 22)
        g.position
          .set(Math.sin(orbit) > 0 ? -112 : 112, 42 * Math.cos(orbit), -58)
          .applyQuaternion(pilot.quaternion)
          .add(pos)
        if (!solids.clear(pos, g.position, 6)) g.position.copy(beforeMove)
        beforeMove.copy(g.position)
        e.fire = 0.85
      }
      if (boss && zone === 4 && (e.jump ?? 3.5) - age < 0.8) {
        if (!e.blink) {
          e.blink = true
          audio.signal('warning', panAt(g.position), 4)
        }
        $('warning').textContent = 'PHASE SHIFT'
      }
      if (boss && zone === 4 && age > (e.jump ?? 3.5)) {
        e.blink = false
        e.jump = age + 4.6
        g.position
          .set(Math.sin(age) * 125, Math.cos(age) * 76, -125)
          .applyQuaternion(pilot.quaternion)
          .add(pos)
        if (!solids.clear(pos, g.position, 23)) g.position.copy(beforeMove)
        beforeMove.copy(g.position)
        sparks.pop(g.position, 100)
        e.fire = 0.52
      }
      if (boss && zone === 2)
        g.children
          .slice(3)
          .forEach(
            (part, j) =>
              (part.position.x =
                Math.sin(orbit * 3 - j * 0.62) * (j + 1) * 0.83),
          )
      const rel = tmp.subVectors(g.position, pos),
        d = rel.length()
      rel.normalize()
      const score =
        chosen === e && selectedUntil > age
          ? Infinity
          : forward.dot(rel) +
            (e.guard ? 2.25 : e.priority ? 0.39 : 0) +
            (prev === e ? 0.07 : 0) -
            d * 0.00025
      if (score > best) {
        api.focus = e
        best = score
      }
      strafe.crossVectors(rel, up)
      if (strafe.lengthSq() < 0.0001)
        strafe.set(1, 0, 0).applyQuaternion(pilot.quaternion)
      strafe.normalize()
      startPos.copy(g.position)
      if (!e.origin) {
        g.position.addScaledVector(travel, boss ? 0.86 : 0.68)
        startPos.copy(g.position)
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
        if (e.sprint > 0) {
          g.position.addScaledVector(
            strafe,
            218 * Math.sin((Math.PI * e.sprint) / 0.85) * enemyDt,
          )
          e.sprint -= enemyDt
        }
        const drift = boss ? [16, 56, 38, 64, 26, 43][zone] : profile[4]

        g.position.addScaledVector(
          rel,
          T.MathUtils.clamp(
            distance - d,
            -(boss && zone === 2 ? 134 : 66),
            86,
          ) * enemyDt,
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
      }
      // Darts commit to a crossing pass. Lancers hold a firing line and recoil.
      if (!boss && kind === 1 && !e.priority) {
        if (!e.run && d < 113 && age > (e.nextRun ?? 3)) {
          e.run = rel.clone().multiplyScalar(-165).addScaledVector(strafe, 32)
          e.nextRun = age + 8
        }
        if (e.run) {
          g.position.copy(beforeMove).addScaledVector(e.run, enemyDt)
          if (age > e.nextRun - 6.75) e.run = null
        }
      }
      if (!boss && kind === 7 && e.fire < 0.62) g.position.copy(beforeMove)
      const clearance = boss ? 21 : 5.2
      if (!e.origin && age >= (e.checkLane ?? 0)) {
        e.checkLane = age + 0.38 + 0.09 * Math.abs(Math.sin(phase))
        if (solids.clear(beforeMove, pos, 0.2)) e.detour = null
        else if (!e.detour) {
          const waypoint = new V()
          if (solids.flank(beforeMove, pos, clearance, waypoint))
            e.detour = waypoint
        }
      }
      if (e.detour && !e.origin) {
        const distance = beforeMove.distanceTo(e.detour)
        g.position.lerpVectors(
          beforeMove,
          e.detour,
          Math.min(
            1,
            ((boss ? 64 : 106) * enemyDt) / Math.max(distance, 0.001),
          ),
        )
        if (distance < 2) e.detour = null
      }
      // Pass to one side of the pilot instead of crossing the cockpit.
      const separation = clearance + 2.85
      if (g.position.distanceToSquared(pos) < separation ** 2) {
        const away = heading.subVectors(beforeMove, pos).normalize()
        g.position.copy(pos).addScaledVector(away, separation + 0.1)
        e.run = null
        if (!boss) e.sprint = 0.65
      }
      if (solids.slide(beforeMove, g.position, clearance)) {
        e.detour = null
        e.run = null
        // Bank around the obstacle rather than repeatedly flying into it.
        if (!boss) e.sprint = 0.48
      }
      // Bank into the actual pass, excluding the shared camera travel.
      heading
        .subVectors(g.position, startPos)
        .multiplyScalar(1 / Math.max(enemyDt, 0.001))
      const lateral = heading.dot(strafe)
      heading.addScaledVector(rel, -heading.dot(rel)).clampLength(0, 85)
      heading
        .multiplyScalar(boss ? 0 : 0.008)
        .sub(rel)
        .normalize()
      attitude.lookAt(heading, axisZero, Math.abs(heading.y) > 0.99 ? axis : up)
      bankRotation.setFromAxisAngle(
        axis,
        boss ? 0.24 * Math.sin(age + phase) : -Math.atan(lateral / 76),
      )
      desired.setFromRotationMatrix(attitude).multiply(bankRotation)
      if (!e.aligned) g.quaternion.copy(desired)
      else g.quaternion.slerp(desired, 1 - Math.exp(-enemyDt * (boss ? 5 : 8)))
      e.aligned = true
      if (boss)
        g.userData.crown.rotation.z +=
          enemyDt *
          (zone === 2 ? 0.08 : zone === 1 ? 1.42 : e.drop ? -1.35 : 0.48)
      e.hit -= dt
      g.scale.setScalar(
        (boss ? (zone === 3 ? 2.42 : 3.6) : 1.22) *
          (1 + 0.4 * Math.max(0, e.hit)),
      )
      e.fire -= enemyDt * (rule === 'Hot pursuit' ? 1.3 : 1)
      const special =
        boss && !e.enraged && [1, 3].includes(zone) && e.volley % 4 === 3
      const curtain = e.enraged && e.volley % 3 === 0
      const needsTell = special || curtain || kind === 7
      if (needsTell && e.fire < 0.62 && !warning && hazardTime <= 0) {
        if (!e.tell) {
          e.tell = true
          e.tellStart = age
          audio.signal(
            'warning',
            panAt(g.position),
            curtain ? 7 : kind === 7 ? 1 : zone === 1 ? 5 : 6,
          )
        }
        $('warning').textContent = curtain
          ? 'FURY · BANK NOW'
          : kind === 7
            ? 'LANCER · BANK NOW'
            : zone === 1
              ? 'SPIRAL  ·  BREAK AWAY'
              : 'CROSSFIRE  ·  BANK NOW'
      }
      // A faster fire clock must not shorten the pilot's reaction window.
      // Restart the tell if a higher-priority alert interrupts it.
      if (needsTell && (warning || hazardTime > 0)) e.tell = false
      if (needsTell && (!e.tell || age - e.tellStart < 0.6)) continue
      if (e.fire <= 0) {
        if (kind === 7 && !boss) e.sprint = 0.65
        if (d < 155) audio.signal('launch', panAt(g.position))
        e.tell = false
        e.volley++
        const pattern = boss
          ? [
              5,
              special ? 15 : 6,
              3,
              curtain ? 9 : special ? 7 : 3,
              7,
              [e.drop ? 15 : 13, 11, 8, 6][e.plates],
            ][zone]
          : profile[5]
        if (curtain) column.crossVectors(strafe, rel).normalize()
        for (let j = 0; j < pattern; j++) {
          const a =
            ((j - 1) * Math.PI * 2) / Math.max(1, pattern - 1) +
            age *
              (zone === 1
                ? e.reverse
                  ? -4
                  : 3
                : zone === 5 && e.plates === 1
                  ? -3
                  : 0.94)
          aim.subVectors(pos, g.position)
          // Straight flight is predictable. Changing speed or banking beats lead shots.
          if (curtain) {
            // A vertical column leaves a lateral escape on either side.
            aim.addScaledVector(column, (j - 4) * 9)
          } else if (!j && (boss || kind === 3 || kind === 1 || kind === 7)) {
            const speed = boss
              ? [96, 99, 135, 108, 166, 122][zone]
              : kind === 7
                ? 210
                : kind === 3
                  ? 157
                  : 83 + zone * 6
            aim.addScaledVector(
              travel,
              (Math.min(1.9, d / speed) * 0.94) / Math.max(0.001, dt),
            )
          }
          if (j && !curtain) {
            if (
              (boss &&
                ([0, 2, 3].includes(zone) || (zone === 5 && e.plates === 2))) ||
              (!boss && kind === 2)
            ) {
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
                  : kind === 7
                    ? 210
                    : kind === 3
                      ? 157
                      : 83 + zone * 6,
              ),
            false,
          )
        }
        e.fire = boss
          ? [1.2, 0.88, 1.15, 1.75, 1.47, 1.04][zone] *
              (e.drop ? 0.81 : 1) *
              (e.enraged ? 0.66 : 1) +
            (curtain ? 0.62 : zone === 1 && special ? 0.48 : 0)
          : (profile[6] + api.random()) * (1 - zone * 0.045)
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
      cool += interval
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
          if (eta < 0.18 && !b.passed) {
            b.passed = true
            audio.signal('pass', T.MathUtils.clamp(incoming.x / 6, -0.95, 0.95))
          }
        }
      }
      if (!b.ally) {
        // Taper the tracer as it passes the chase camera.
        const size = T.MathUtils.clamp(p.distanceTo(pos) / 34, 0.16, 0.88)
        b.o.scale.set(size, size, 2.5 * size)
      }
      const step = b.ally ? dt : enemyDt
      shotEnd.copy(p).addScaledVector(b.v, step)
      const obstruction = solids.block(p, shotEnd)
      let limit = obstruction ? step * obstruction.fraction : step
      let target = null
      if (b.ally) {
        for (const candidate of enemies) {
          if (candidate.hp <= 0) continue
          const time = contactTime(
            p,
            b.v,
            candidate.group.position,
            candidate.boss ? 25 : 7.5,
          )
          if (
            time <= limit &&
            solids.clear(p, candidate.group.position, 0.04)
          ) {
            target = candidate
            limit = time
          }
        }
      } else if (
        contactTime(p, b.v, pos, 4) <= limit &&
        solids.clear(p, pos, 0.04)
      )
        target = pilot
      if (obstruction && !target) {
        sparks.pop(shotEnd, 4)
        recycle(b)
        bolts.splice(i, 1)
        continue
      }
      b.life -= dt
      if (b.ally && target) {
        const e = target
        p.addScaledVector(b.v, limit)
        if (e.boss && guard?.hp > 0) {
          sparks.pop(p, 3)
          recycle(b)
          bolts.splice(i, 1)
          continue
        }
        api.stats.hits++
        b.manual = b.manual && b.lock === e
        if (b.manual) {
          api.stats.manual++
          if (!key('KeyR')) api.charge = Math.min(1, api.charge + 0.055)
        }
        // Each armored segment absorbs a full volley. Precision fire
        // penetrates plating at full strength. Breaking one sheds its mesh.
        const floor = e.plates
          ? e.max * (0.4 + 0.15 * e.plates)
          : e.priority && !e.breakaway
            ? e.max * 0.55
            : 0
        e.hp = Math.max(
          floor,
          e.hp -
            (e.plates && !b.manual ? 0.6 : 1) *
              (rapid ? 1.25 : 1) *
              (1 + build[0] * 0.25) *
              (b.manual ? 1.35 : 1) *
              (rule === 'Glass cannon' ? 1.5 : 1),
        )
        if (e.plates && e.hp <= floor) {
          const plate = e.group.getObjectByName('plate-' + --e.plates)
          plate.visible = false
          burst(e.group.position, 26)
          // Begin the core's roll warning before a burst build can finish it.
          if (!e.plates) surge = 0
          e.name = e.plates ? 'Helios · Armor ' + e.plates : 'Helios · Core'
          say(
            e.plates
              ? e.plates === 2
                ? 'Armor broken · Fan volley'
                : 'Last plate · Reverse spiral'
              : 'Core exposed · Solar storm',
            1.5,
          )
          audio.signal('plate', panAt(e.group.position))
        }
        audio.signal(b.manual ? 'precision' : 'hit', panAt(p))
        fireWait = 0.105
        e.hit = 0.055
        b.life = 0
        points += 10
        sparks.pop(p, 7)
        if (e.boss && !e.drop && e.hp <= e.max * 0.5) {
          e.drop = true
          if (zone === 1) {
            e.reverse = true
            say('Cinder Queen · Reverse spiral', 1.6)
            e.sprint = 0.8
          }
          drop(e.group.position, 1)
          e.group.userData.crown.scale.setScalar(1.32)
          audio.note(110, 2, 0.18)
        }
        if (!e.hp) {
          if (e.guard)
            say(
              zone === 5
                ? 'Relay offline · Helios exposed'
                : 'Relay offline · Warden exposed',
              1.5,
            )
          api.stats.kills++
          if (build[8] && api.stats.kills % 3 === 0) rapid += build[8]
          chain = 4
          streak = Math.min(6, streak + 1)
          api.stats.chain = Math.max(api.stats.chain, streak)
          if (zone === 0 && wave === 0 && !relayChain && streak >= 3) {
            relayChain = 1
            hp = Math.min(capacity(), hp + 18)
            split = Math.max(split, 4)
            points += 1000
            say('Relay online · Twin shot · +1,000', 1.6)
            audio.signal('clear')
          }
          if (!e.boss && ++kills % 3 === 0) drop(e.group.position, nextDrop())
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
          if (api.survival)
            api.survival = Math.max(0.001, 45 - age, api.survival - 1.5)
          // The encounter ends with its last core. A surviving Twin still
          // fights on, but distant escorts cannot hold up the next refit.
          if (e.boss && !enemies.some((enemy) => enemy.boss)) {
            reserves = 0
            withdraw()
          }
          if (e.priority) {
            withdraw()
            points += 1500
            say('Flight leader down · +1,500', 1.4)
          }
          if (!enemies.length) {
            if (!reserves && !api.survival) {
              delay = 1.4
              audio.signal('clear')
            }
            api.focus = null
          }
        }
      } else if (target && b.life > 0) {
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
          audio.effect('impact', 0.48)
          if (
            hp > 0 &&
            hp <= capacity() * 0.3 &&
            hp + impact > capacity() * 0.3
          )
            audio.signal('critical')
          api.shake = 0.29
          $('damage').animate([{ opacity: 0.85 }, { opacity: 0 }], {
            duration: 400,
          })
          if (!hp) {
            over = true
            api.started = false
            $('warning').textContent = ''
            say('Ship lost &nbsp; · &nbsp; Press Enter to retry this wave', 999)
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
    if (route.active && !(chosen?.hp > 0 && age < selectedUntil)) {
      api.focus = route.target
      api.locked = api.precise = false
    } else if (!api.focus?.hp) api.focus = null
    tickPrize(dt)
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
      while (drops.length) removeDrop(0)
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
