import { devOrigin } from './test-origin.mjs'
import { strict as assert } from 'node:assert'
import {
  Group,
  Vector3 as V,
  BoxGeometry,
  InstancedMesh,
  Matrix4,
  Mesh,
} from 'three'
import { solidWorld, contactTime } from '../collisions.js'
import { chromium } from 'playwright'

function run(world, map, from, to) {
  const delta = to.clone().sub(from),
    v = delta.clone().multiplyScalar(15)
  const hit = world.move(map, to, delta, v, 1 / 15)
  return { hit, v, to }
}
const map = new Group(),
  wall = new Mesh(new BoxGeometry(0.15, 50, 50))
map.add(wall)
const world = solidWorld([])
world.select(map)
let impact = run(world, map, new V(-6, 0, 0), new V(5, 0, 0))
assert.ok(impact.hit && impact.to.x < -2.85 && impact.v.x < 0)
assert.ok(!run(world, map, impact.to, new V(-8, 0, 0)).hit)
const blocked = new V(9, 0, 0)
assert.ok(world.block(new V(-9, 0, 0), blocked))
assert.ok(blocked.x < 0)
assert.ok(!world.clear(new V(0.5, 0, 0), new V(0.5, 0, 0), 2))
// In a single frame the bolt can reach both a target and cover behind it.
for (const hz of [15, 30, 60])
  for (const speed of [385, 140, 210])
    for (const side of [-1, 1]) {
      const origin = new V(side * 1.8, 0, 0),
        velocity = new V(-side * speed, 0, 0)
      const end = origin.clone().addScaledVector(velocity, 1 / hz)
      const wallTime = world.block(origin, end).fraction / hz
      const r = speed === 385 ? 7.5 : 4
      assert.ok(
        contactTime(origin, velocity, new V(-side * (r - 1), 0, 0), r) <
          wallTime,
      )
      assert.ok(
        contactTime(origin, velocity, new V(-side * (r + 1), 0, 0), r) >
          wallTime,
      )
      assert.equal(contactTime(origin, velocity, new V(0, 20, 0), r), Infinity)
    }
for (const radius of [5.2, 21]) {
  const along = new V(20, 0, 0)
  const wallStart = new V(-40, 0, -20)
  along.z = 20
  assert.ok(world.slide(wallStart, along, radius))
  assert.ok(along.x < -radius && along.z > 19.9)
  const hull = { boss: radius === 21, group: new Group() }
  hull.group.position.x = -60
  const pos = new V(-59, 0, 0),
    v = new V(173, 0, 0)
  const collision = world.move(map, pos, new V(38, 0, 0), v, 0.22, null, [hull])
  assert.ok(collision.ship && v.x < 0 && pos.x < -60 - radius)
  const ship = new V(-40, 0, 0),
    pilot = new V(40, 0, 0),
    waypoint = new V()
  assert.ok(!world.clear(ship, pilot, 0.2))
  assert.ok(world.flank(ship, pilot, radius, waypoint))
  for (let i = 0; i < 180 && !world.clear(ship, pilot, 0.2); i++) {
    const next = waypoint
      .clone()
      .sub(ship)
      .clampLength(0, 64 / 60)
      .add(ship)
    assert.ok(!world.block(ship, next, radius))
    ship.copy(next)
  }
  assert.ok(world.clear(ship, pilot, 0.2))
}
const grazing = run(world, map, new V(-4, 0, 0), new V(-2, 0, 14))
assert.ok(grazing.hit && Math.abs(grazing.to.z - 14) < 0.01)
const cam = new V(5, 0, 0)
world.camera(new V(-5, 0, 0), cam)
assert.ok(cam.x < 0)
wall.position.x = 4
impact = run(world, map, new V(6, 0, 0), new V(6, 0, 0))
assert.ok(impact.hit && impact.to.x > 6.85 && impact.v.x > 0)
const instance = new InstancedMesh(new BoxGeometry(2, 2, 2), undefined, 2)
instance.setMatrixAt(0, new Matrix4().makeTranslation(18, 0, 0))
instance.setMatrixAt(1, new Matrix4().makeTranslation(-18, 0, 0))
const ring = new Group()
ring.add(instance)
world.select(ring)
for (const x of [18, -18, 0])
  assert.equal(
    !!run(world, ring, new V(x, 0, 30), new V(x, 0, -30)).hit,
    x !== 0,
  )
const b = await chromium.launch({
  channel: 'chrome',
  // Hosted Linux runners have no GPU. Use software WebGL for local test pages.
  args: process.env.GITHUB_ACTIONS
    ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : [],
})
try {
  const p = await b.newPage({ deviceScaleFactor: process.env.GITHUB_ACTIONS ? 0.5 : 1 })
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    localStorage.setItem('echo-intro-port-mercy-15', 'seen')
    localStorage.setItem('echo-pack', 'off')
  })
  await p.route('**/main.js*', async (r) => {
    const res = await r.fetch()
    const body = (await res.text()).replace(
      'let last = performance.now()',
      `
 window.three=T
 window.testFlight=(rock)=>{
   const map=combat.root.children.find(o=>o.position.z===-544 && o.visible)
   let center, dist
   if(rock) {
     const {batch,transforms}=sky.userData.rocks[0]
     const {matrix,bounds}=transforms.find(o=>o.bounds.radius>23)
     center=new V().setFromMatrixPosition(matrix).applyMatrix4(batch.matrixWorld)
     dist=bounds.radius+16
   }else{
     map.updateMatrixWorld(true)
     center=new V(0,0,226).applyMatrix4(map.matrixWorld)
     dist=24
   }
   pilot.position.copy(center)
   pilot.position.z+=dist
   flight.set(0,0,-173)
   window.data=()=>[pilot.position.z-center.z,flight.z,combat.stats.damage,camera.position.distanceTo(pilot.position),$('message').textContent]
 }
 let last = performance.now()`,
    )
    await r.fulfill({ response: res, body })
  })
  await p.goto(devOrigin)
  await p.waitForSelector('#play:enabled')
  const rows = await p.evaluate(async () => {
    const { solidWorld } = await import('/collisions.js')
    const { maps } = await import('/campaign.js')
    const { cosmos } = await import('/cosmos.js')
    const T = window.three
    const scene = new T.Scene(),
      renderer = new T.WebGLRenderer()
    const sky = cosmos(renderer, scene),
      regions = maps(scene)
    const out = []
    function check(w, m, start, end) {
      const delta = end.clone().sub(start)
      return w.move(m, end, delta, delta.clone(), 1 / 30)
    }
    for (const [z, map] of regions.entries()) {
      sky.userData.region(z)
      const rocks = sky.userData.rocks,
        world = solidWorld(rocks)
      const blank = new T.Group()
      world.select(blank)
      const { batch, transforms } = rocks[0]
      const { matrix } = transforms.find((t) => t.bounds.radius > 15)
      batch.count = 0
      const center = new T.Vector3()
        .setFromMatrixPosition(matrix)
        .applyMatrix4(batch.matrixWorld)
      const start = center.clone(),
        end = center.clone()
      start.z += 45
      end.z -= 45
      const asteroid = check(world, blank, start, end)
      const scenery = solidWorld([])
      scenery.select(map)
      let part
      map.updateWorldMatrix(true, true)
      map.traverse((o) => {
        if (o.isMesh && !part) part = o
      })
      const geo = part.geometry
      const face = new T.Triangle().setFromAttributeAndIndices(
        geo.attributes.position,
        ...[0, 1, 2].map((i) => geo.index?.getX(i) ?? i),
      )
      const pos = face
        .getMidpoint(new T.Vector3())
        .applyMatrix4(part.matrixWorld)
      const n = face
        .getNormal(new T.Vector3())
        .transformDirection(part.matrixWorld)
      const structure = check(
        scenery,
        map,
        pos.clone().addScaledVector(n, 15),
        pos.clone().addScaledVector(n, -15),
      )
      out.push([z, !!asteroid?.rock, end.z > center.z, !!structure])
    }
    renderer.dispose()
    return out
  })
  console.log('Region / asteroid / stopped before center / structure', rows)
  for (const row of rows) assert.ok(row.slice(1).every(Boolean))
  const ice = await p.evaluate(async () => {
    const { flightRoute } = await import('/routes.js')
    const { solidWorld } = await import('/collisions.js')
    const T = window.three,
      blank = new T.Group(),
      parent = new T.Group(),
      pilot = new T.Group()
    const route = flightRoute(parent),
      gate = route.target.group,
      world = solidWorld([])
    world.select(blank, gate)
    const edges = []
    const lanes = [],
      late = []
    for (let zone = 0; zone < 6; zone++) {
      route.start(pilot, zone, 0, world)
      const pre = gate.position.clone()
      pre.z += 18
      lanes.push(route.update(0.01, pre, () => true, 1))
      const outside = gate.position.clone()
      outside.x += 90
      outside.z += 1
      route.update(0.01, outside, () => true, 1)
      outside.z -= 2
      late.push(route.update(0.01, outside, () => true, 1))
      const behind = gate.position.clone()
      behind.z -= 10
      late.push(route.update(0.01, behind, () => true, 1))
      route.stop()
      for (const offset of [0.92, 1.12]) {
        world.select(blank, gate)
        route.start(pilot, zone, 0, world)
        const end = gate.position.clone()
        end.x += offset * gate.scale.x
        end.z -= 8
        const hit = world.move(
          blank,
          end,
          new T.Vector3(0, 0, -16),
          new T.Vector3(0, 0, -173),
          0.09,
          gate,
        )
        edges.push(!!hit)
        route.stop()
      }
      world.select(blank, gate)
    }
    route.start(pilot, 2, 0, world)
    route.move(0.25)
    const pos = gate.position.clone()
    const center = pos.clone()
    center.z -= 6
    const crossing = world.move(
      blank,
      center,
      new T.Vector3(0, 0, -12),
      new T.Vector3(0, 0, -173),
      0.066,
      gate,
    )
    const side = pos.clone().add(new T.Vector3(1.52 * 32, 0.42 * 32, -26))
    const shard = world.move(
      blank,
      side,
      new T.Vector3(0, 0, -52),
      new T.Vector3(0, 0, -173),
      0.066,
      gate,
    )
    return {
      edges,
      lanes,
      late,
      crossing: !!crossing,
      shard: !!shard,
      pass: route.update(0, center, () => false, 0, true),
    }
  })
  console.log('Gate approach and Icebound', ice)
  assert.deepEqual(ice, {
    edges: Array(6).fill([false, true]).flat(),
    lanes: Array(6).fill(''),
    late: Array(12).fill('miss'),
    crossing: false,
    shard: true,
    pass: 'pass',
  })
  for (const rock of [true, false]) {
    await p.goto(devOrigin)
    await p.click('#play')
    await p.keyboard.press('Enter')
    await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
    await p.keyboard.down('Shift')
    await p.evaluate((rock) => testFlight(rock), rock)
    await p.waitForFunction(() => data()[2] > 0, null, { timeout: process.env.GITHUB_ACTIONS ? 15000 : 1500 })
    await p.keyboard.up('Shift')
    const out = await p.evaluate(() => data())
    console.log(rock, out)
    assert.ok(out[0] > 0 && out[2] > 0 && out[4].includes('impact'))
    assert.ok(out[3] > 2.85)
  }
  assert.deepEqual(errors, [])
} finally {
  await b.close()
}
