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
const shotTimes = [11, 20, 43, 51, 74, 93, 67, 79, 95, 110]
window.frameAt = (t) => {
  for (const obj of cast) obj.visible = false
  dust.visible = t > 16
  const attr = dust.geometry.attributes.position
  for (let i = 0; i < 235; i++) {
    const z = 13 - ((i * 17 + 14400 - 112 * t) % 144)
    attr.setZ(i * 2, z)
    attr.setZ(i * 2 + 1, z + 0.4 + (i % 6) * 0.32)
  }
  attr.needsUpdate = true
  station.position.set(150, 25, -525)
  station.rotation.set(-0.18, 0.72, -0.21, 'YXZ')
  station.userData.rotor.rotation.z = 0.092 * t
  const burn = t < 16 ? 1.4 : 3.6 + 0.42 * sin(28 * t)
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
      170 - 320 * u,
      15 + 85 * u,
      20,
      -525,
      0.22 - 0.34 * u,
    )
  } else if (t < 6.25) {
    const u = (t - 3) / 3.25
    view(9 - 18 * u, 5 + 7 * u, 13 + 17 * u, 0, 0, -26, -0.14 + 0.26 * u)
    for (let i = 0; i < 9; i++) {
      const row = Math.floor(i / 3),
        col = (i % 3) - 1
      place(
        convoy[i],
        col * (12 + row * 4) + 4 * sin(u + i * 0.6),
        row * 4 - 3 + sin(u * 3 + i),
        -row * 21 - 16 * u - 5 * Math.abs(col),
        -0.14 + 0.21 * u,
        0.18 * sin(i + 4 * u),
        1.23,
      )
    }
  } else if (t < 10) {
    const u = t - 6.25
    view(0, 1, 5, 0, 0, -60, 0.19 * sin(u * 1.49))
    for (let j = 0; j < 4; j++) {
      const d = u - [0.2, 0.81, 2.29, 3.61][j]
      place(
        raiders[j],
        (j % 2 ? 1 : -1) * (9 + 19 * d),
        2 * sin(j * 1.6 + d),
        -9 - 69 * d,
        PI + (j % 2 ? -0.18 : 0.18),
        0.64 * sin(u * 3 + j),
        0.68,
      )
    }
    place(warden, -14, 0, -274 + 22 * u, 0, 0.54 * u, 4)
  } else if (t < 13.5) {
    station.position.set(355, 60, -521)
    const u = (t - 10) / 3.5
    place(warden, 0, 0, -93, 0, -u * 0.84, 3.6)
    view(-36 + 50 * u, 12 - 25 * u, 42 - 78 * u, 0, 0, -93, 0.26 * u)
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
  } else if (t < 16) {
    const u = (t - 13.5) / 2.5
    place(hero, 0, 0, 0, 2.3 + u * 0.96, 0.21 - 0.43 * u, 1, -0.35)
    view(-1 + 2 * u, 3.2 - u, 6.8 + 2 * u, 0, 0.06, 0, 0.09)
  } else if (t < 18.25) {
    const u = (t - 16) / 2.25
    place(hero, 0, 0, -18 * u * u, 0.09 * u, 0.45 * sin(u * 6))
    view(
      -5.7 + 6 * u,
      2.4 + 1.6 * u,
      4.7 + 2 * u - 12 * u * u,
      0,
      0,
      -18 * u * u,
      -0.15 * u,
    )
  } else if (t < 21) {
    const u = (t - 18.25) / 2.75
    station.position.set(130 + 130 * u, 15, -420 + 296 * u)
    place(
      hero,
      -3 + 5 * u,
      1.3 * sin(u * 5),
      -12 + 8 * u,
      -0.07,
      -2 * PI * T.MathUtils.smootherstep(u, 0, 1) - 0.23,
    )
    view(0, 1, 4, 0, 0, -18, 0.16 * sin(4 * u))
  } else {
    const u = t - 21
    station.position.set(-390 + u * 69, 136 - u * 28, -364 - 21 * u)
    station.rotation.set(0.16, -0.91, 0.13, 'YXZ')
    // Camera travels with the squadron. Sample the same paths for attitude and fire control.
    const enemyAt = (t) =>
      new V(
        2 + 9 * sin(1.26 * (t - 5)),
        1 + 3.3 * sin((t - 5) * 1.64),
        -28 + 7 * (t - 5),
      )
    const maeAt = (t) =>
      new V(
        -3 + 12 * sin(1.26 * (t - 5) + 0.74),
        2 + 5 * sin((t - 5) * 1.64 + 0.6),
        -92 + 7 * t,
      )
    const playerAt = (t) =>
      new V(
        3.6 * sin(1.26 * (t - 5) - 0.45),
        -1.65 + 0.65 * sin(t * 2),
        -7 + 1.3 * cos(t * 1.4),
      )
    const intercept = enemyAt(5),
      enemy = enemyAt(u)
    function pursue(ship, path, size, reverse = false) {
      const p = path(u),
        v = path(u + 0.01)
          .sub(path(u - 0.01))
          .multiplyScalar(50)
      const bend = path(u + 0.18)
        .add(path(u - 0.18))
        .sub(p.clone().multiplyScalar(2)).x
      const bank = T.MathUtils.clamp(-bend * 1.35, -0.78, 0.78)
      place(
        ship,
        ...p.toArray(),
        Math.atan2(-v.x, 58 - v.z) + (reverse ? PI : 0),
        reverse ? -bank : bank,
        size,
        Math.atan2(v.y, 58 - v.z) * (reverse ? -1 : 1),
      )
    }
    if (u < 5) pursue(raiders[0], enemyAt, 0.62, true)
    pursue(convoy[0], maeAt, 1.25)
    if (u > 1.85) pursue(hero, playerAt, 1)
    if (u < 2.4)
      view(6 - u * 3, 4, -43 + u * 10, ...enemy.toArray(), -0.23 * sin(u * 2))
    else if (u < 5.85)
      view(0, 1, 6, enemy.x * 0.25, 0, -27, 0.09 * sin(1.7 * u))
    else {
      const v = (u - 5.85) / 2.15
      place(hero, -3 + 1.6 * v, 1 - v, -4 - 85 * v ** 3, -0.06, 0.55 - 0.77 * v)
      place(
        convoy[0],
        4 - 2 * v,
        -1 + 2 * v,
        -9 - 88 * v ** 3,
        0.05,
        -0.3 + 0.55 * v,
      )
      view(0, 2, 6, 0, 0, -25, -0.1 + 0.25 * v)
    }
    shotTimes.forEach((frame, i) => {
      const launch = frame / 24,
        duration = 10 / 24,
        a = (u - launch) / duration
      if (a < 0 || a >= 1) return
      const start = (i < 4 ? enemyAt : playerAt)(launch).add(
        new V(i % 2 ? 2.4 : -2.4, 0, -1),
      )
      const to = (i < 4 ? maeAt : enemyAt)(launch + duration)
      if (i < 4) to.y += i % 2 ? 3 : -3
      const pos = start.lerp(to, a)
      place(bolts[i], ...pos.toArray())
      bolts[i].lookAt(to)
    })
    if (u >= 5 && u < 5.85) {
      const a = (u - 5) / 0.85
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
  }
  sky.position.copy(camera.position)
  sky.userData.cull(camera)
  sky.userData.animate(t, false, camera.aspect)
  composer.render()
  return renderer.domElement.toDataURL('image/jpeg', 0.964)
}
