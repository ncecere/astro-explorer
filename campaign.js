import * as T from 'three'
import { glow, mesh, random } from './cosmos.js'
import { arena } from './effects.js'

export const regions = [
  ['The Veil', 'The Warden', 'Roll through the shock rings', 0xff5364],
  [
    'Ember Reach',
    'Cinder Queen',
    'Break away from the spiral volleys',
    0xff9737,
  ],
  ['Icebound', 'Leviathan', 'Dodge its diving passes', 0x63cfff],
  [
    'Jade Rift',
    'The Twins',
    'Two cores share the sky. Destroy both.',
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
    'Break the armor and survive the final storm',
    0xffcf52,
  ],
]
export const classes = [
  ['Shrike', 0xff4464, 6, 96, 43, 1, 3.7],
  ['Dart', 0x50d8ff, 4, 74, 83, 1, 2.9],
  ['Bastion', 0xff9640, 13, 138, 18, 5, 4.7],
  ['Wraith', 0xcd78ff, 7, 164, 49, 2, 3.4],
  ['Hornet', 0x6dffa4, 5, 63, 62, 3, 3.8],
]
export const upgrades = [
  ['Pulse drive', '+25% shot damage'],
  ['Shield lattice', '+20 max shield and repair 20'],
  ['Rapid cycling', '+15% fire rate'],
  ['Phase coils', '+0.12 s roll protection'],
  ['Salvage core', '+2 s to timed pickups'],
  ['Repair nanites', 'Restore 3 shield per elimination'],
]
export function maps(root) {
  const groups = [arena(root)]
  for (let z = 1; z < regions.length; z++) {
    const group = new T.Group()
    root.add(group)
    groups.push(group)
    const tint = regions[z][3]
    const alloy = new T.MeshStandardMaterial({
      color: 0x41435c,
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
        mesh(frame, new T.BoxGeometry(22, 74, 12), alloy, 0, r, 0)
        for (let i = -1; i <= 1; i++)
          mesh(frame, new T.BoxGeometry(2, 58, 2), light, 6 * i, r, 7)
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
            6,
          ),
          ice,
          random() * 860 - 430,
          side * (235 + random() * 115),
          random() * 440 - 220,
        )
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
      mesh(
        group,
        new T.SphereGeometry(88, 88, 64),
        new T.MeshBasicMaterial({ color: 0x010009 }),
      )
      ring(90, 2, light)
      glow(group, tint, 540, 0, 0, -30)
      for (let i = 0; i < 24; i++) {
        const disc = ring(115 + i * 5, i % 4 ? 0.65 : 2, i % 5 ? alloy : light)
        disc.rotation.set(1.32 + i * 0.005, 0.23, -0.35)
      }
      group.position.x = 125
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
  }
  return groups
}
