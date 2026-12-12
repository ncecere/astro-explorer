import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import * as T from 'three'
import { glow, mesh, random } from './cosmos.js'
import { panels } from './hull.js'
import { relay } from './station.js'

export const regions = [
  [
    'The Veil',
    'The Warden',
    'Break shield relays and roll through shock rings',
    0xff5364,
  ],
  [
    'Ember Reach',
    'Cinder Queen',
    'Break away from the spiral volleys',
    0xff9737,
  ],
  ['Icebound', 'Leviathan', 'Bank away from its marked dive path', 0x63cfff],
  [
    'Jade Rift',
    'The Twins',
    'The survivor goes berserk. Weaken both first.',
    0x36ffac,
  ],
  [
    'Nightfall',
    'Eclipse',
    'Watch for the flash after each phase shift',
    0xc176ff,
  ],
  [
    'Sunspire',
    'Helios',
    'Shatter three armor arcs to expose the core',
    0xffcf52,
  ],
]
export const classes = [
  ['Shrike', 0xff4464, 6, 96, 43, 1, 3.7],
  ['Dart', 0x50d8ff, 4, 74, 83, 1, 2.9],
  ['Bastion', 0xff9640, 13, 138, 18, 5, 4.7],
  ['Wraith', 0xcd78ff, 7, 164, 49, 2, 3.4],
  ['Hornet', 0x6dffa4, 5, 63, 62, 3, 3.8],
  ['Weaver', 0x52ffce, 11, 128, 34, 1, 4.1],
  ['Phantom', 0xb98aff, 8, 79, 68, 2, 2.8],
  ['Lancer', 0xffc849, 12, 182, 25, 4, 3.1],
]
export const upgrades = [
  ['Pulse drive', (n) => '+' + 25 * n + '% shot damage'],
  ['Shield lattice', (n) => '+' + 20 * n + ' max shield and repair ' + 20 * n],
  ['Rapid cycling', (n) => '+' + 15 * n + '% fire rate'],
  ['Phase coils', (n) => 'Recharge roll ' + n / 10 + ' s faster'],
  ['Salvage core', (n) => '+' + 2 * n + ' s to timed pickups'],
  ['Repair nanites', (n) => 'Restore ' + 3 * n + ' shield per elimination'],
  [
    'Echo volley',
    (n) => 'Double shot for ' + 1.5 * n + ' s longer after a roll',
  ],
  ['Aftershock', (n) => 'Clear hostile shots within +' + 30 * n + ' m on roll'],
  ['Chain reactor', (n) => 'Every third kill grants +' + n + ' s of overdrive'],
]
export function maps(root) {
  const groups = [relay(root)]
  for (let z = 1; z < regions.length; z++) {
    const group = new T.Group()
    root.add(group)
    groups.push(group)
    const tint = regions[z][3]
    const alloy = new T.MeshStandardMaterial({
      color: 0x69728d,
      map: panels,
      roughnessMap: panels,
      metalness: 0.54,
      roughness: 0.3,
      emissive: tint,
      emissiveIntensity: 0.08,
    })
    const light = new T.MeshBasicMaterial({
      color: new T.Color(tint).multiplyScalar(1.7),
    })
    const ring = (r, t, m) => mesh(group, new T.TorusGeometry(r, t, 12, 128), m)
    if (z === 1) {
      // Two broken solar collectors around a hot star.
      for (let j = 0; j < 34; j++) {
        const a = (j * 2 * Math.PI) / 34
        if (j % 7 === 1) continue
        const frame = new T.Group()
        group.add(frame)
        frame.rotation.z = a
        const r = 165 + random() * 58
        mesh(frame, new T.CylinderGeometry(9, 15, 76, 6), alloy, 0, r, 0)
        for (const x of [-11, 11]) {
          mesh(frame, new T.BoxGeometry(1.8, 78, 4), alloy, x, r, 7)
          for (let k = -3; k <= 3; k++)
            mesh(frame, new T.BoxGeometry(6, 1.2, 3), alloy, x, r + k * 10, 9)
        }
        for (let i = -1; i <= 1; i++)
          mesh(frame, new T.BoxGeometry(1.2, 58, 2), light, 6 * i, r, 12)
      }
      ring(179, 3, alloy)
      ring(185, 1, light)
      group.rotation.set(0.23, 0.82, 0.35)
    } else if (z === 2) {
      const ice = new T.MeshPhysicalMaterial({
        color: 0x88ddff,
        metalness: 0.42,
        roughness: 0.15,
        emissive: 0x124866,
      })
      for (let i = 0; i < 88; i++) {
        const side = i % 2 ? 1 : -1
        const tower = mesh(
          group,
          new T.CylinderGeometry(
            0.4,
            12 + random() * 36,
            110 + random() * 240,
            14,
            4,
          ),
          ice,
          random() * 860 - 430,
          side * (235 + random() * 115),
          random() * 440 - 220,
        )
        const verts = tower.geometry.attributes.position
        for (let vertex = 0; vertex < verts.count; vertex++) {
          const x = verts.getX(vertex),
            z = verts.getZ(vertex),
            y = verts.getY(vertex)
          const facet =
            1 +
            0.105 * Math.sin(Math.atan2(z, x) * 5) +
            0.035 * Math.cos(y * 0.1)
          verts.setXYZ(vertex, x * facet + y * 0.055, y, z * facet)
        }
        tower.geometry.computeVertexNormals()
        tower.rotation.z = (side > 0 ? Math.PI : 0) + random() * 0.8 - 0.4
      }
    } else if (z === 3) {
      for (let j = 0; j < 6; j++) {
        const line = Array.from({ length: 101 }, (_, i) => {
          const a = i * 0.133 + (j * Math.PI) / 3
          return new T.Vector3(
            168 * Math.cos(a),
            168 * Math.sin(a),
            i * 9 - 450,
          )
        })
        mesh(
          group,
          new T.TubeGeometry(
            new T.CatmullRomCurve3(line),
            220,
            j % 2 ? 2 : 8,
            10,
          ),
          j % 2 ? light : alloy,
        )
      }
      group.rotation.y = 0.33
    } else if (z === 4) {
      // Nightfall's interferometer has three staggered arcs of receiver dishes.
      for (let tier = 0; tier < 3; tier++) {
        const bank = new T.Group()
        group.add(bank)
        bank.rotation.set(0.36 * tier, 0.25 + tier * 0.42, tier * 2.1)
        const radius = 175 + tier * 68
        for (const side of [-1, 1])
          mesh(
            bank,
            new T.TorusGeometry(radius + side * 9, 2, 8, 96, 4.1),
            alloy,
          )
        for (let j = 0; j < 15; j++) {
          const a = (j * 4.1) / 14
          const mount = new T.Group()
          bank.add(mount)
          mount.position.set(radius * Math.cos(a), radius * Math.sin(a), 0)
          mount.rotation.z = a
          mesh(mount, new T.BoxGeometry(26, 6, 5), alloy)
          mesh(mount, new T.BoxGeometry(24, 1.5, 1), light, 0, 0, 3)
          if (j % 2) continue
          const dish = mesh(
            mount,
            new T.SphereGeometry(21, 18, 6, 0, Math.PI * 2, 0, 0.96),
            alloy,
            0,
            0,
            24,
          )
          dish.rotation.x = -Math.PI / 2
          dish.material.side = T.DoubleSide
          mesh(
            mount,
            new T.CylinderGeometry(0.6, 1, 28, 6),
            alloy,
            0,
            0,
            18,
          ).rotation.x = Math.PI / 2
          mesh(mount, new T.SphereGeometry(2.3, 6, 4), light, 0, 0, 32)
        }
      }
      group.rotation.z = -0.41
    } else {
      for (let j = 0; j < 5; j++) {
        const arc = ring(160 + j * 42, 4, alloy)
        arc.rotation.y = j * 0.55
        const trim = ring(154 + j * 42, 1.8, light)
        trim.rotation.copy(arc.rotation)
      }
      for (let i = 0; i < 32; i++) {
        const a = (i * Math.PI) / 16
        mesh(
          group,
          new T.ConeGeometry(15, 132, 8),
          alloy,
          248 * Math.cos(a),
          248 * Math.sin(a),
          0,
        ).rotation.z = a - Math.PI / 2
        glow(group, tint, 36, 182 * Math.cos(a), 182 * Math.sin(a), 0)
      }
    }
    // Bake static station sections in group space, preserving luminous sprites.
    const batches = new Map()
    group.updateWorldMatrix(true, true)
    const inverse = group.matrixWorld.clone().invert()
    group.traverse((part) => {
      if (!part.isMesh) return
      if (!batches.has(part.material)) batches.set(part.material, [])
      batches.get(part.material).push(part)
    })
    for (const [mat, parts] of batches) {
      if (parts.length < 2) continue
      const geometries = parts.map((part) =>
        part.geometry.applyMatrix4(
          new T.Matrix4().multiplyMatrices(inverse, part.matrixWorld),
        ),
      )
      const combined = mergeGeometries(geometries)
      if (!combined) throw new Error('Incompatible station geometry')
      mesh(group, combined, mat)
      for (const part of parts) {
        part.removeFromParent()
        part.geometry.dispose()
      }
    }
  }
  return groups
}
