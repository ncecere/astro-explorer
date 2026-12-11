import { regions, classes, upgrades, maps } from './campaign.js'
import { particles } from './effects.js'
import * as T from 'three'
import { V, mesh, glow } from './cosmos.js'
const $ = (id) => document.getElementById(id)
const names = regions.map((r) => r[1])
const hull = new T.MeshStandardMaterial({
  color: 0x35304b,
  metalness: 0.64,
  roughness: 0.32,
})
const ball = new T.SphereGeometry(1, 32, 18)
const loop = new T.TorusGeometry(1, 0.038, 10, 68)
const marker = new T.MeshBasicMaterial({ color: 0xfff6c3 })
function vessel(zone, boss, fleet, kind) {
  const group = new T.Group(),
    color = boss ? regions[zone][3] : classes[kind][1]
  const lit = new T.MeshBasicMaterial({
    color: new T.Color(color).multiplyScalar(3.4),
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
  const body = panel(boss ? 'iris' : kind === 2 ? 'iris' : 'shrike')
  group.add(body)
  if (!boss) {
    if (kind === 1) body.scale.set(0.68, 1.25, 1.48)
    if (kind === 2 || kind === 4) {
      for (const sign of [-1, 1]) {
        const blade = panel('fin' + (kind === 2 ? 0 : 2))
        body.add(blade)
        blade.scale.setScalar(kind === 2 ? 0.77 : 0.55)
        blade.rotation.z = sign * (kind === 2 ? 1.47 : 0.65)
      }
    }
    if (kind === 3) {
      body.rotation.z = Math.PI / 2
      mesh(body, loop, lit).scale.setScalar(5)
    }
    if (kind === 4) body.scale.set(0.74, 0.76, 0.93)
  }
  glow(group, color, boss ? 10 : 6, 0, 0, 4.7, 0.82)
  if (!boss) {
    for (const s of [-1, 1]) glow(group, color, 4, s * 2.55, 0, 3.13)
  } else {
    const crown = new T.Group()
    group.add(crown)
    const blade = panel('fin' + (zone % 3))
    const count = [6, 5, 2, 3, 4, 12][zone]
    for (let i = 0; i < count; i++) {
      const fin = blade.clone()
      crown.add(fin)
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
      glow(fin, color, 5, 0, 7, 3.65)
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
export function battle(scene, pilot, audio, say, fleet) {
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
  const capacity = () => 100 + 20 * build[1]
  function placeMap() {
    station = arenas[zone]
    for (const map of arenas) map.visible = map === station
    station.position.set(zone === 4 ? 125 : 0, 0, -500)
  }
  let rapid = 0,
    cloak = 0,
    streak = 0,
    chain = 0,
    kills = 0,
    surge = 0,
    warning = 0
  const field = mesh(
    root,
    new T.SphereGeometry(4.4, 28, 18),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      vertexShader: `varying float edge;varying vec3 pos;void main(){vec4 mv=modelViewMatrix*vec4(position,1.);pos=position;edge=1.-abs(dot(normalize(normalMatrix*normal),normalize(mv.xyz)));gl_Position=projectionMatrix*mv;}`,
      fragmentShader: `varying float edge;varying vec3 pos;void main(){float f=pow(edge,2.)+.025*pow(sin(pos.y*23.),4.);gl_FragColor=vec4(.16,.73,1.6,f);}`,
    }),
  )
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
    mesh(orb, new T.OctahedronGeometry(1.8), mat)
    glow(orb, hues[kind], 20, 0, 0, 0)
    drops.push({ orb, kind, age: 0 })
  }
  function removeDrop(i) {
    const { orb } = drops[i]
    root.remove(orb)
    orb.children[0].material.dispose()
    orb.children[2].geometry.dispose()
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
    field.position.copy(pos)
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
    pool = []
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
  const forward = new V(),
    tmp = new V(),
    aim = new V(),
    up = new V(0, 1, 0)
  const api = { root, focus: null, roll: 0, started: false, zone: 0 }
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
    const flank = formation % 2 ? 1 : -1
    const incoming = !boss && (formation > 0 || api.boss)
    for (let i = 0; i < n; i++) {
      const kind = boss
        ? 0
        : (i + zone + wave + formation) % Math.min(5, zone + wave + 2)
      const key = zone + '-' + boss + '-' + kind
      if (!models.has(key)) models.set(key, vessel(zone, boss, fleet, kind))
      const group = models.get(key).clone()
      if (boss) group.userData.crown = group.children.at(-1)
      root.add(group)
      const max = boss
        ? Math.round([88, 114, 145, 94, 220, 290][zone])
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
    for (const b of bolts) {
      root.remove(b.o)
      pool.push(b.o)
    }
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
    }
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
      bank = points
      checkpoint = [...build]
      placeMap()
      hp = capacity()
    } else hp = Math.min(capacity(), hp + 28 + (id === 1 ? 20 : 0))
    streak = chain = 0
    immune = 1
    cool = 0
    rolling = api.roll = 0
    active = api.started = true
    spawn()
    hud()
  }
  api.spin = (s) => {
    if (rolling > 0 || over) return
    active = api.started = true
    rolling = 0.72
    direction = s
    immune = 0.78 + 0.12 * build[3]
    audio.effect('swoop', 0.41, 1, s * 0.55)
    audio.note(294, 0.43, 0.08)
  }
  function hud() {
    if (over && points > Number(localStorage.getItem('echo-best') || 0))
      localStorage.setItem('echo-best', points)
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
      left + ' ' + (left === 1 ? 'HOSTILE' : 'HOSTILES') + ' LEFT'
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
    const o = mesh(root, ball, fxMat.clone())
    o.position.copy(pos)
    const shock = mesh(o, loop, fxMat.clone())
    shock.scale.setScalar(1.45)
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
    let o = pool.pop()
    if (!o) {
      o = mesh(root, ball, marker)
      glow(o, 0xffffff, 5, 0, 0, 0)
    } else root.add(o)
    o.children[0].material.color.set(ally ? 0x47dfff : 0xff301a)
    o.position.copy(pos)
    o.scale.set(ally ? 0.32 : 1.05, ally ? 0.32 : 1.05, ally ? 4.6 : 2.75)
    o.lookAt(tmp.copy(pos).add(v))
    bolts.push({ o, v: v.clone(), ally, lock, life: ally ? 1.45 : 5 })
  }
  api.update = (dt, key, travel) => {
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
      )
    )
      active = api.started = true
    station.rotation.z += dt * [0.036, 0.025, 0, 0.11, 0.018, -0.045][zone]
    if (!active) return
    age += dt
    cool -= dt
    immune -= dt
    rolling = Math.max(0, rolling - dt)
    api.roll =
      direction * 2 * Math.PI * T.MathUtils.smoothstep(rolling, 0, 0.72)
    const pos = pilot.position
    sparks.tick(dt)
    collect(dt, pos)
    const enemyDt = dt * (slow ? 0.48 : 1)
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
        warning = 1.25
        surge = zone === 2 ? 5 : zone === 5 ? 3.6 : 4.35
        audio.note(196, 1.25, 0.15)
        audio.note(202, 1.25, 0.13)
      }
      if (warning > 0) {
        warning -= dt
        $('warning').textContent =
          warning > 0.64
            ? zone === 2
              ? 'DIVE INCOMING'
              : 'PULSE CHARGING'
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
          if (immune <= 0 && cloak <= 0) {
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
          } else {
            if (rolling > 0) {
              hp = Math.min(capacity(), hp + 16)
              $('prize').textContent = 'Pulse absorbed · +16 shield'
              $('prize').animate([{ opacity: 1 }, { opacity: 0 }], {
                duration: 1300,
              })
            }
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
    const prev = api.focus
    api.focus = null
    for (const e of enemies) {
      const { group: g, boss, phase, kind } = e
      const profile = classes[kind]
      const orbit = age + phase
      if (boss && zone === 4 && age > (e.jump ?? 3.5)) {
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
      const strafe = new V().crossVectors(rel, up).normalize()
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
      e.fire -= enemyDt
      if (e.fire <= 0) {
        const pattern = boss
          ? [5, 8, 3, 3, 7, e.drop ? 13 : 9][zone]
          : profile[5]
        for (let j = 0; j < pattern; j++) {
          const a =
            ((j - 1) * Math.PI * 2) / Math.max(1, pattern - 1) +
            age * (zone === 1 ? 3 : 0.94)
          aim.subVectors(pos, g.position)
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
          : profile[6] + Math.random()
      }
    }
    if (enemies.length && cool <= 0 && key('Space', 'Mouse')) {
      const lock = best > 0.964 ? api.focus : null
      const src = new V(combo++ % 2 ? 1.1 : -1.1, 0, -2)
        .applyQuaternion(pilot.quaternion)
        .add(pos)
      bolt(src, aim.copy(forward).multiplyScalar(385), true, lock)
      if (split)
        bolt(
          src
            .clone()
            .addScaledVector(
              new V(1, 0, 0).applyQuaternion(pilot.quaternion),
              combo % 2 ? -2.2 : 2.2,
            ),
          aim,
          true,
          lock,
        )
      audio.effect(
        'shot',
        rapid ? 0.115 : 0.17,
        0.88 + Math.random() * 0.25,
        combo % 2 ? 0.26 : -0.26,
      )
      cool = (rapid ? 0.065 : 0.13) / (1 + 0.15 * build[2])
    }
    for (let i = bolts.length - 1; i >= 0; i--) {
      const b = bolts[i],
        p = b.o.position
      if (b.lock?.hp > 0)
        b.v.subVectors(b.lock.group.position, p).normalize().multiplyScalar(385)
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
          e.hp = Math.max(0, e.hp - (rapid ? 2 : 1) * (1 + build[0] * 0.25))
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
            chain = 4
            streak = Math.min(6, streak + 1)
            if (!e.boss && kills++ % 3 === 0)
              drop(e.group.position, Math.floor(kills / 3) % prizes.length)
            points += (e.boss ? 2000 : 200) * streak * (bounty ? 2 : 1)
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
      } else if (p.distanceTo(pos) < 4 + distance * 0.48) {
        b.life = 0
        if (immune <= 0 && cloak <= 0 && enemies.length) {
          streak = 0
          hp = Math.max(0, hp - 9)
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
        root.remove(b.o)
        pool.push(b.o)
        bolts.splice(i, 1)
      }
    }
    for (let i = bursts.length - 1; i >= 0; i--) {
      const b = bursts[i]
      b.life -= dt * 1.7
      b.o.scale.setScalar((1 - b.life) * b.scale)
      b.o.material.opacity = Math.max(0, b.life ** 3)
      b.o.children[0].material.opacity = Math.max(0, b.life)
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
      if (zone === regions.length - 1 && wave === 2) {
        over = true
        say(
          'All six regions clear · ' +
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
