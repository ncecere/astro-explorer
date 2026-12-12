import * as T from 'three'
import { mesh, V } from './cosmos.js'
import { panels } from './hull.js'

// Wave two alternates combat with short, optional flight challenges. Missing
// a window costs the bonus, never traps a pilot on the wrong side of a gate.
export const routes = [
  ['Relay link', 'Fly through cyan beacons to restore shield'],
  ['Solar wake', 'Boost through the collectors before the flare'],
  ['Ice channel', 'Thread the moving gap between ice spires'],
  ['Drift circuit', 'Brake (C) inside the helix to capture its charge'],
  ['Phase breach', 'Roll through the violet barrier'],
  ['Corona run', 'Alternate boost and roll gates'],
]
export function flightRoute(parent) {
  const gate = new T.Group()
  gate.visible = false
  parent.add(gate)
  const frame = new T.MeshStandardMaterial({
    map: panels,
    metalness: 0.55,
    roughness: 0.4,
    color: 0x8992a4,
  })
  const light = new T.MeshBasicMaterial({ color: 0x62faff })
  const halo = mesh(gate, new T.TorusGeometry(1, 0.018, 8, 96), light)
  const collar = new T.InstancedMesh(
    new T.BoxGeometry(0.15, 0.28, 0.19),
    frame,
    18,
  )
  const bars = new T.InstancedMesh(
    new T.BoxGeometry(0.025, 0.2, 0.015),
    light,
    18,
  )
  gate.add(collar, bars)
  const part = new T.Object3D()
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9
    part.rotation.z = a
    part.position.set(Math.cos(a) * 1.12, Math.sin(a) * 1.12, 0)
    part.updateMatrix()
    collar.setMatrixAt(i, part.matrix)
    part.position.z = 0.101
    part.updateMatrix()
    bars.setMatrixAt(i, part.matrix)
  }
  const ice = new T.Group()
  gate.add(ice)
  const crystal = new T.MeshStandardMaterial({
    color: 0x84cfff,
    metalness: 0.38,
    roughness: 0.19,
    flatShading: true,
  })
  for (const sign of [-1, 1])
    for (let i = 0; i < 3; i++) {
      const shard = mesh(
        ice,
        new T.OctahedronGeometry(1),
        crystal,
        sign * (1.52 + i * 0.38),
        0.42 - i * 0.38,
        -0.55 * i,
      )
      shard.scale.set(0.4, 2.6 - i * 0.3, 0.57)
      shard.rotation.z = sign * (i - 1) * 0.18
    }
  const origin = new V(),
    right = new V(),
    normal = new V(),
    delta = new V()
  let time, action, zone
  const target = { group: gate, hp: 1, max: 1, gate: true }
  return {
    target,
    get canSkip() {
      return time >= 0.6
    },
    get active() {
      return gate.visible
    },
    stop() {
      gate.visible = false
    },
    start(pilot, z, index) {
      zone = z
      time = 0
      action = z === 5 ? (index % 2 ? 4 : 1) : z
      const sign = index % 2 ? -1 : 1
      origin
        .set(sign * (44 + z * 6), Math.sin(index * 2 + z) * 48, -205)
        .applyQuaternion(pilot.quaternion)
        .add(pilot.position)
      gate.position.copy(origin)
      gate.quaternion.copy(pilot.quaternion)
      normal.set(0, 0, 1).applyQuaternion(gate.quaternion)
      right.set(1, 0, 0).applyQuaternion(gate.quaternion)
      gate.scale.setScalar(z === 2 ? 32 : 38)
      gate.visible = true
      ice.visible = z === 2
      light.color
        .set([0x48efff, 0xffad34, 0x92edff, 0x33ffac, 0xce79ff][action])
        .multiplyScalar(2)
      target.name = ['Fly through', 'Boost', 'Ice gap', 'Brake', 'Roll'][action]
    },
    update(dt, pos, key, rolling) {
      time += dt
      if (zone === 2)
        gate.position
          .copy(origin)
          .addScaledVector(right, 22 * Math.sin(time * 1.3))
      halo.scale.setScalar(0.92 + 0.04 * Math.sin(time * 6))
      delta.subVectors(pos, gate.position)
      const depth = delta.dot(normal)
      const aligned =
        delta.addScaledVector(normal, -depth).length() < gate.scale.x
      const ready =
        action === 1
          ? key('ShiftLeft', 'ShiftRight')
          : action === 3
            ? key('KeyC')
            : action === 4
              ? rolling > 0
              : true
      if (depth < -8 || time >= 9) return 'miss'
      if (depth < 26 && aligned && ready) return 'pass'
      return ''
    },
    get hint() {
      return target.name.toUpperCase() + '  ·  ' + Math.ceil(9 - time) + ' S'
    },
  }
}
