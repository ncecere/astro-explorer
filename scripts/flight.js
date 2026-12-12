import { solidWorld } from '../collisions.js'
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/addons/libs/meshopt_decoder.module.js'
import { cosmos, glow, mesh, V } from '../cosmos.js'
import { finishFleet } from '../hull.js'
import { vessel } from '../combat.js'
import { relay } from '../station.js'
import { lighting } from '../lighting.js'
import { fireball, exhaust, laserMaterial, laserPulse } from '../effects.js'

const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
renderer.setSize(1920, 1080)
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(48, 16 / 9, 0.08, 12000)
const sky = cosmos(renderer, scene)
sky.userData.region(0)
const loader = new GLTFLoader().setMeshoptDecoder(MeshoptDecoder)
const fleet = Object.fromEntries(
  await Promise.all(
    [
      'skiff',
      'shrike',
      'dart',
      'hornet',
      'wraith',
      'iris',
      'fin0',
      'weaver',
      'phantom',
      'lancer',
    ].map(async (name) => [
      name,
      (await loader.loadAsync(name + '.glb')).scene,
    ]),
  ),
)
finishFleet(fleet)
const sun = new T.DirectionalLight(0xffd39e, 5.15),
  fill = new T.DirectionalLight(0x8dc5ff, 2.1)
sun.position.set(-5, 3, -3)
fill.position.set(4, 1, 4)
scene.add(sun, fill, new T.HemisphereLight(0xb5caff, 0x554458, 0.76))
const station = relay(scene)
const hero = fleet.skiff
hero.traverse((o) => {
  if (o.material?.name === 'Plasma')
    o.material = new T.MeshBasicMaterial({
      color: new T.Color(1.05, 1.62, 1.96),
    })
})
const { composer } = lighting(renderer, scene, camera, hero)
composer.passes[1].strength = 0.235
const jets = [-1, 1].map((s) => {
  glow(hero, 0x29aaff, 2.32, s * 1.04, 0.04, 2.05)
  const jet = mesh(
    hero,
    new T.CylinderGeometry(0.015, 0.22, 1, 32, 8, true),
    exhaust(),
    s * 1.04,
    0.04,
  )
  jet.rotation.x = Math.PI / 2
  return jet
})
const warden = vessel(0, true, fleet, 2)
const raiders = [0, 5, 6, 7].map((i) => vessel(0, false, fleet, i))
const convoy = Array.from({ length: 9 }, (_, i) => {
  const ship = hero.clone()
  ship.traverse((o) => {
    if (o.material?.name === 'Cobalt') {
      o.material = o.material.clone()
      o.material.color.set(i === 0 ? 0xf5ad26 : 0xff6635)
    }
  })
  return ship
})
const blast = mesh(scene, new T.SphereGeometry(1, 40, 28), fireball())
const light = new T.PointLight(0xff7733, 0, 60)
const halo = glow(scene, 0xff8833, 1, 0, 0, 0)
const wave = mesh(
  scene,
  new T.TorusGeometry(1, 0.013, 8, 96),
  new T.MeshBasicMaterial({
    color: 0xffbc61,
    transparent: true,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }),
)
const debris = new T.InstancedMesh(
  new T.TetrahedronGeometry(0.11),
  new T.MeshBasicMaterial({ color: new T.Color(2, 0.7, 0.15) }),
  200,
)
debris.frustumCulled = false
const bolts = Array.from({ length: 10 }, (_, i) => {
  const mat = laserMaterial(false)
  if (i < 4) mat.uniforms.tint.value.set(0xff1550)
  return laserPulse(scene, mat)
})
const cast = [
  hero,
  warden,
  ...raiders,
  ...convoy,
  blast,
  light,
  halo,
  wave,
  debris,
  ...bolts,
]
scene.add(...cast)
function place(ship, x, y, z, yaw = 0, bank = 0, scale = 1, pitch = 0) {
  ship.visible = true
  ship.position.set(x, y, z)
  ship.rotation.set(pitch, yaw, bank, 'YXZ')
  ship.scale.setScalar(scale)
}
function view(x, y, z, tx, ty, tz, bank = 0) {
  camera.position.set(x, y, z)
  camera.lookAt(tx, ty, tz)
  camera.rotateZ(bank)
}
const { sin, cos, PI } = Math
// Fine, parallax dust streaks for the launch and high-speed passes.
const dustPoints = []
for (let i = 0; i < 235; i++) {
  const a = i * 31.43,
    r = 5 + ((i * 41) % 59)
  const x = r * sin(a),
    y = r * cos(a),
    z = -((i * 17) % 144)
  dustPoints.push(x, y, z, x, y, z + 0.4 + (i % 6) * 0.32)
}
const dust = new T.LineSegments(
  new T.BufferGeometry().setAttribute(
    'position',
    new T.Float32BufferAttribute(dustPoints, 3),
  ),
  new T.LineBasicMaterial({
    color: 0xc4e9ff,
    transparent: true,
    opacity: 0.35,
    blending: T.AdditiveBlending,
    depthWrite: false,
  }),
)
scene.add(dust)
// Repeating tunnel ribs give the launch a fixed reference for acceleration.
const rails = new T.Group()
scene.add(rails)
const rib = new T.TorusGeometry(10, 0.65, 8, 8)
const stripe = new T.TorusGeometry(9.36, 0.09, 6, 8)
const steel = new T.MeshStandardMaterial({ color: 0x526680, metalness: 0.54 })
const strip = new T.MeshBasicMaterial({ color: new T.Color(1.8, 0.68, 0.16) })
for (let i = 0; i < 13; i++) {
  mesh(rails, rib, steel, 0, 0, -10 * i)
  mesh(rails, stripe, strip, 0, 0, -10 * i)
}
function streak(i, elapsed, start, end, duration) {
  if (elapsed < 0 || elapsed >= duration) return
  place(bolts[i], ...start.lerp(end, elapsed / duration).toArray())
  bolts[i].lookAt(end)
}
function detonate(intercept, a) {
  const pos = intercept.toArray()
  place(blast, ...pos, 0, 0, 1 + 12 * a)
  blast.material.uniforms.age.value = a
  place(halo, ...pos, 0, 0, 35 + 26 * a)
  halo.material.opacity = 1 - a
  place(wave, ...pos, 0, 0, 3 + 26 * a)
  wave.material.opacity = (1 - a) ** 2
  wave.scale.y *= 0.49
  place(light, ...pos)
  light.intensity = 8500 * (1 - a) ** 3
  place(debris, ...pos)
  const shard = new T.Object3D()
  for (let j = 0; j < 200; j++) {
    shard.position
      .set(sin(39 * j), cos(57 * j), sin(93 * j))
      .multiplyScalar((4 + (j % 23)) * a)
    shard.rotation.set(j * 34, a * 5 + j, j * 17)
    shard.scale.set(1 - a, 1 - a, 3 * (1 - a))
    shard.updateMatrix()
    debris.setMatrixAt(j, shard.matrix)
  }
  debris.instanceMatrix.needsUpdate = true
}

let obstacles, dread
window.frameAt = (t, check = false) => {
  for (const obj of cast) obj.visible = false
  rails.visible = false
  camera.fov = t >= 16.25 ? 55 : 48
  dust.visible = t > 14.75
  const attr = dust.geometry.attributes.position
  for (let i = 0; i < 235; i++) {
    const z = 13 - ((i * 17 + 14400 - 215 * t) % 144)
    attr.setZ(i * 2, z)
    attr.setZ(i * 2 + 1, z + 0.4 + (i % 6) * 0.32)
  }
  attr.needsUpdate = true
  station.position.set(150, 25, -525)
  station.rotation.set(-0.18, 0.72, -0.21, 'YXZ')
  station.userData.rotor.rotation.z = 0.092 * t
  const burn = t < 14.75 ? 1.4 : 3.6 + 0.42 * sin(28 * t)
  for (const jet of jets) {
    jet.material.uniforms.time.value = t
    jet.scale.y = burn
    jet.position.z = 1.96 + burn / 2
  }
  if (t < 3) {
    // Dive toward the illuminated relay, then cut across its bow.
    const u = t / 3
    view(
      -110 + 150 * u,
      85 - 75 * u,
      170 - 510 * u ** 1.65,
      15 + 85 * u,
      20,
      -525,
      0.22 - 0.34 * u,
    )
  } else if (t < 6.25) {
    const u = (t - 3) / 3.25
    view(15 - 30 * u, 4 + 9 * u, 18 - 18 * u, 0, 0, -26, -0.14 + 0.26 * u)
    for (let i = 0; i < 9; i++) {
      const row = Math.floor(i / 3),
        col = (i % 3) - 1
      place(
        convoy[i],
        col * (12 + row * 4) + 4 * sin(u + i * 0.6),
        row * 4 - 3 + sin(u * 3 + i),
        -row * 21 - 6 * u - 5 * Math.abs(col),
        -0.14 + 0.21 * u,
        0.18 * sin(i + 4 * u),
        1.23,
      )
    }
  } else if (t < 10) {
    const u = t - 6.25
    station.position.set(330, 25, -635)
    view(0, 1, 5, 0, 0, -60, 0.19 * sin(u * 1.49))
    for (let j = 0; j < 4; j++) {
      const d = u - [0.2, 0.81, 2.29, 3.61][j]
      place(
        raiders[j],
        (j % 2 ? 1 : -1) * (12.6 + 32 * d + 145 * Math.max(0, d - 0.24) ** 2),
        2 * sin(j * 1.6 + d),
        -8 - 119 * d,
        PI -
          (j % 2 ? 1 : -1) *
            Math.atan((32 + 290 * Math.max(0, d - 0.24)) / 119),
        0.64 * sin(u * 3 + j),
        0.68,
      )
    }
    place(warden, -14, 0, -340 + 65 * u, 0, 0.54 * u, 4)
  } else if (t < 13.5) {
    station.position.set(355, 60, -521)
    const u = (t - 10) / 3.5
    place(warden, 0, 0, -93, 0, -u * 0.84, 3.6)
    view(-36 + 50 * u, 12 - 25 * u, 54 - 105 * u, 0, 0, -93, 0.26 * u)
    for (let j = 0; j < 2; j++)
      place(
        raiders[j],
        (j ? 1 : -1) * (25 - 8 * u),
        -13 + 8 * u,
        -52 + 75 * u,
        0,
        (j ? 1 : -1) * u * 2,
        0.85,
      )
  } else if (t < 14.75) {
    // Orbit from the nose to the wing as the launch clamps let go.
    const u = (t - 13.5) / 1.25
    place(hero, 0, 0, 0, 0, -0.16 + 0.3 * u)
    const a = 2.91 - 1.65 * u
    view(7.1 * sin(a), 2.7 - u, 7.1 * cos(a), 0, 0, -0.6, -0.19 + 0.26 * u)
  } else if (t < 16.25) {
    const u = (t - 14.75) / 1.5
    rails.visible = true
    rails.position.z = 116 * u * u
    station.position.set(178, 12, -440 + 200 * u * u)
    place(
      hero,
      -0.4 + 1.5 * u,
      0.3 + u * u,
      -5 - 48 * u ** 5,
      -0.035,
      -0.46 * u * u,
    )
    camera.fov = 49 + 23 * u
    view(-2.7 + 3 * u, 1.7, 1, 0, 0, -20, -0.14 * u)
  } else if (t < 17.25) {
    // A near miss across the lens, chased by a pair of interceptors.
    const u = t - 16.25
    view(-1, 1, 5, 0, 0, -29, -0.37 + u * 0.68)
    station.position.set(105, 0, -380)
    for (let j = 0; j < 3; j++) {
      const d = u - [0.54, 0.77, 0.91][j]
      place(
        j ? raiders[j] : hero,
        (j === 1 ? -1 : 1) * ((j ? 6.4 : 4.8) + 37 * d),
        1 + 12 * d - j * 1.2,
        92 * d,
        j === 1 ? -0.38 : j ? 0.38 : PI + 0.38,
        0.9 - 2 * d,
        j ? 0.55 : 1,
        j ? 0.12 : -0.12,
      )
    }
    for (let i = 0; i < 4; i++)
      streak(
        i,
        u - 0.32 - i * 0.14,
        new V(-17, 1, -75),
        new V(7 - i * 3, 2, 12),
        0.29,
      )
  } else if (t < 19.5) {
    // Roll between crossfire and skim through an open bay between spokes.
    const u = t - 17.25
    station.rotation.set(
      0.06,
      -0.12,
      (2 * PI) / 3 - station.userData.rotor.rotation.z,
      'YXZ',
    )
    station.position.set(-94, 1, -258 + 182 * u)
    const roll = T.MathUtils.smootherstep(u, 0.44, 1.28)
    const x = -4.2 * cos(3.1 * u),
      y = 1.4 * sin(3.1 * u) - 0.45
    place(
      hero,
      x,
      y,
      -9 + 2.7 * sin(u * 4),
      -0.14 * sin(3.1 * u),
      -0.82 * cos(3.1 * u) - 2 * PI * roll,
      1,
      0.08 * cos(3.1 * u),
    )
    view(0.35 * x, 1.2, 3, x * 0.5, 0, -20, 0.26 * sin(u * 3.1))
    for (let j = 0; j < 2; j++) {
      const side = j ? 1 : -1
      place(
        raiders[j],
        side * (10 + 7 * (u - 1.3) ** 2),
        6 - 4 * u,
        -135 + 57 * u,
        side * Math.atan((14 * (u - 1.3)) / 57),
        side * (0.9 - u),
        0.6,
      )
    }
    for (let i = 0; i < 12; i++) {
      const s = i % 2 ? 1 : -1
      streak(
        i % 4,
        u - 0.11 - i * 0.155,
        new V(s * (10 + 7 * (u - 1.3) ** 2), 6 - 4 * u, -135 + 57 * u),
        new V(-s * 5, 2 * sin(i * 5), 8),
        0.32,
      )
    }
  } else if (t < 20.75) {
    // Broadside tracking shot. The Skiff runs down the first pursuit ship.
    const u = t - 19.5
    view(17 - 5 * u, 3 + 3 * u, 4 - 12 * u, 0, 0, -14, 0.34 - 0.68 * u)
    station.position.set(-145, 15, -290 + 245 * u)
    place(hero, -1, 1 - 3 * u, 4 - 17 * u, 0, -0.67 + 1.5 * u)
    if (u < 0.79)
      place(raiders[1], 0, 1, -33 + 14 * u, PI, 0.82 - 1.6 * u, 0.66)
    for (let i = 0; i < 5; i++) {
      const fire = 0.13 + i * 0.12
      streak(
        i + 4,
        u - fire,
        new V(i % 2 ? 1 : -3, 1 - 3 * fire, 4 - 17 * fire),
        new V(0, 1, -33 + 14 * (fire + 0.18)),
        0.18,
      )
    }
    if (u >= 0.79)
      detonate(new V(0, 1, -22 + 16 * (u - 0.79)), (u - 0.79) / 0.63)
  } else if (t < 22.25) {
    // Mae breaks down and left. Her pursuer passes the camera in the opposite bank.
    const u = t - 20.75
    station.position.set(260, 30, -480 + 160 * u)
    view(0, 0, 0, -3 * u, 0, -30, -0.32 + 0.56 * u)
    place(
      convoy[0],
      4 - 9 * u,
      1 - 3 * u,
      -85 + 74 * u,
      PI - 0.12,
      0.81 * sin(3 * u),
      1.15,
    )
    place(
      raiders[0],
      -10 + 11 * u,
      4 - 2 * u,
      -127 + 75 * u,
      0.14,
      -0.91 * sin(3 * u),
      0.78,
    )
    for (let i = 0; i < 7; i++) {
      const fire = 0.12 + i * 0.16
      streak(
        i % 4,
        u - fire,
        new V(-10 + 11 * fire, 4 - 2 * fire, -127 + 75 * fire),
        new V(8 - 10 * fire, i % 2 ? -4 : 3, 3),
        0.36,
      )
    }
  } else if (t < 23.5) {
    const u = t - 22.25
    station.position.set(-210, 55, -365 + 195 * u)
    view(-3 + 6 * u, 2, -1, 0, 0, -30, 0.36 - 0.85 * u)
    place(
      convoy[0],
      -13 + 20 * u,
      5 - 8 * u,
      -26 - 42 * u,
      -0.12,
      -1.36 + u,
      1.24,
    )
    place(
      raiders[0],
      9 - 15 * u,
      -2 + 6 * u,
      5 - 38 * u,
      PI + 0.24,
      1.21 - 1.8 * u,
      0.69,
    )
    for (let i = 0; i < 5; i++) {
      const fire = 0.35 + 0.16 * i
      streak(
        i % 4,
        u - fire,
        new V(9 - 15 * fire, -2 + 6 * fire, 5 - 38 * fire),
        new V(-13 + 20 * (fire + 0.25), 3 - 8 * fire, -26 - 42 * (fire + 0.25)),
        0.25,
      )
    }
  } else if (t < 26.85) {
    const u = t - 23.5
    station.position.set(-255 + 113 * u, 108, -570 + 155 * u)
    station.rotation.set(0.18, -0.78, 0.32)
    const enemyAt = (v) =>
      new V(
        10 * sin(3.12 * (v - 2.5)) + 2,
        4 * sin(4.35 * (v - 2.5)) + 1,
        -68 + 18 * v,
      )
    const playerAt = (v) =>
      new V(
        4.1 * sin(3.12 * (v - 2.5) - 0.58),
        -1.35 + 1.2 * cos(4 * v),
        -8 + 1.5 * cos(4 * v),
      )
    const p = playerAt(u),
      target = enemyAt(u)
    if (u < 2.5)
      place(
        raiders[0],
        ...target.toArray(),
        PI - 0.24 * cos(3.12 * (u - 2.5)),
        0.99 * sin(3.12 * (u - 2.5)),
        0.64,
      )
    place(
      convoy[0],
      12 + 26 * (u - 1.55),
      4 + 9 * (u - 1.55),
      -95 + 19 * u,
      -0.24,
      -1.1 + u * 0.8,
      1.2,
    )
    const escape = T.MathUtils.smoothstep(u, 2.36, 3.35)
    p.x -= 13 * escape
    p.y += 6 * escape
    p.z -= 38 * escape
    place(
      hero,
      ...p.toArray(),
      Math.atan2(p.x - target.x, p.z - target.z) * (1 - escape) + 0.35 * escape,
      0.88 * sin(3.12 * (u - 2.5) - 0.55) + escape * 2.6,
      1,
      0.12 + 0.23 * escape,
    )
    const jolt = u < 2.5 ? 0 : 0.25 * Math.exp(-6 * (u - 2.5))
    view(
      p.x * 0.55 + jolt * sin(88 * u),
      1.25 + jolt * sin(u * 61),
      3,
      0.32 * target.x - 12 * escape,
      0.25 * target.y + 4 * escape,
      -26,
      0.21 * sin(3.12 * u) + 0.64 * escape,
    )
    for (let i = 0; i < 12; i++) {
      const fire = 0.1 + Math.floor(i / 4) * 0.88 + (i % 4) * 0.14
      const from = playerAt(fire)
      from.x += i % 2 ? 2.6 : -2.6
      const aim = enemyAt(fire + 0.22)
      if (i < 9) aim.x += i % 2 ? 6 : -6
      streak(4 + (i % 6), u - fire, from, aim, 0.22)
    }
    if (u >= 2.5) detonate(new V(2, 1, -23 + 14 * (u - 2.5)), (u - 2.5) / 0.85)
  } else {
    const u = t - 26.85
    station.position.set(214, -76, -475 + 135 * u)
    view(1, 2.4, 5, -2, 0, -28, 0.28 - 0.25 * u)
    for (let j = 0; j < 2; j++) {
      const d = u - j * 0.21,
        s = j ? 1 : -1
      place(
        j ? convoy[0] : hero,
        s * (5 + 4 * d * d),
        2.2 * sin(3 * d),
        -2 - 11 * d - 17 * d * d,
        -s * 0.12,
        s * (0.95 - 1.2 * d),
        1.1,
      )
    }
  }
  if (check) {
    if (!obstacles) obstacles = solidWorld([])
    obstacles.select(station)
    if (warden.visible) {
      dread ??= solidWorld([])
      dread.select(warden)
    }
    const bodies = [[camera.position, 1, 'cam']]
    const hits = []
    if (
      warden.visible &&
      !obstacles.clear(warden.position, warden.position, 45 * warden.scale.x)
    )
      hits.push('warden-station')
    for (const [i, ship] of cast.slice(0, 15).entries()) {
      if (!ship.visible || ship === warden) continue
      bodies.push([
        ship.position,
        (i >= 2 && i <= 5 ? 9 : 4.1) * ship.scale.x,
        'ship' + i,
      ])
    }
    for (const [i, [p, r, n]] of bodies.entries()) {
      if (warden.visible && !dread.clear(p, p, r)) hits.push(n + '-warden')
      if (!obstacles.clear(p, p, r)) hits.push(n + '-station')
      for (const [p2, r2, n2] of bodies.slice(i + 1)) {
        if (p.distanceTo(p2) < r + r2) hits.push(n + '-' + n2)
      }
    }
    return hits
  }
  camera.updateProjectionMatrix()
  sky.position.copy(camera.position)
  sky.userData.cull(camera)
  sky.userData.animate(t, false, camera.aspect)
  composer.render()
  return renderer.domElement.toDataURL('image/jpeg', 0.964)
}
