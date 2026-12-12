import assert from 'node:assert/strict'
import { Vector3 } from 'three'
import { contactTime } from '../collisions.js'

// Construct rays with a known closest approach. The independent geometric
// answer gives both the expected first intersection and the misses.
const seed = Number(process.env.PROPERTY_SEED ?? 1987)
assert.ok(
  Number.isInteger(seed) && seed >= 0 && seed <= 0xffffffff,
  'PROPERTY_SEED must be a uint32',
)
let state = seed
function random() {
  state = (Math.imul(1664525, state) + 1013904223) >>> 0
  return state / 2 ** 32
}
function vector() {
  return new Vector3(random() - 0.5, random() - 0.5, random() - 0.5)
}
const cases = 10000
for (let i = 0; i < cases; i++) {
  const start = vector().multiplyScalar(2000)
  const direction = vector()
  while (direction.lengthSq() < 1e-10) direction.copy(vector())
  direction.normalize()
  const side = vector().cross(direction)
  while (side.lengthSq() < 1e-10) side.copy(vector()).cross(direction)
  side.normalize()
  const speed = 5 + random() * 395
  const radius = 0.5 + random() * 25
  const offset = radius * (i % 4 === 0 ? 1.01 + random() : 0.99 * random())
  const distance = radius + random() * 500
  const center = start
    .clone()
    .addScaledVector(direction, distance)
    .addScaledVector(side, offset)
  const velocity = direction.clone().multiplyScalar(speed)
  const expected =
    offset > radius
      ? Infinity
      : (distance - Math.sqrt(radius ** 2 - offset ** 2)) / speed
  const time = contactTime(start, velocity, center, radius)
  const replay = `case ${i}, PROPERTY_SEED=${seed} npm test -- properties`
  assert.ok(
    time === expected || Math.abs(time - expected) < 1e-7,
    `${replay}: expected ${expected}, got ${time}`,
  )
  assert.equal(
    contactTime(start, velocity.clone().negate(), center, radius),
    Infinity,
    replay,
  )
  assert.equal(contactTime(center, velocity, center, radius), 0, replay)
}
console.log(`${cases} generated collision cases passed (seed ${seed})`)
