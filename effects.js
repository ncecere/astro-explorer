import * as T from 'three'
import { mesh, glowMap, glow, V, random } from './cosmos.js'
export function arena(root) {
  const station = new T.Group()
  root.add(station)
  station.position.set(-40, -17, -460)
  station.rotation.set(0.21, 0.41, -0.32)
  const dark = new T.MeshStandardMaterial({
    color: 0x45485b,
    metalness: 0.6,
    roughness: 0.36,
  })
  const bright = new T.MeshBasicMaterial({ color: 0xffcf88 })
  const silver = new T.MeshStandardMaterial({
    color: 0xb7bac7,
    metalness: 0.45,
    roughness: 0.44,
  })
  for (let i = 0; i < 4; i++) {
    const hoop = mesh(
      station,
      new T.TorusGeometry(178 + i * 6, i === 1 ? 6 : 1.1, 12, 196),
      i === 2 ? bright : dark,
    )
    hoop.position.z = i * 2
  }
  const dummy = new T.Object3D()
  for (let layer = 0; layer < 3; layer++) {
    const n = [90, 270, 540][layer]
    const tiles = new T.InstancedMesh(
      new T.BoxGeometry(),
      [silver, dark, bright][layer],
      n,
    )
    for (let i = 0; i < n; i++) {
      const a = (i / n) * 2 * Math.PI
      const r = [187, 190, 182][layer] + random() * 4
      dummy.position.set(r * Math.cos(a), r * Math.sin(a), [3, 8, 11][layer])
      dummy.rotation.z = a
      dummy.scale.set(
        ...[
          [i % 5 ? 15 : 39, 9, 13],
          [random() * 22 + 5, 3, random() * 9 + 3],
          [0.85, i % 8 ? 1.1 : 2, 1],
        ][layer],
      )
      dummy.updateMatrix()
      tiles.setMatrixAt(i, dummy.matrix)
    }
    station.add(tiles)
  }
  for (let i = 0; i < 18; i++) {
    const a = (i * Math.PI) / 9
    glow(station, 0xff8633, 34, 175 * Math.cos(a), 175 * Math.sin(a), 12)
  }
  return station
}
export function particles(root) {
  const n = 420,
    positions = new Float32Array(n * 3),
    colors = new Float32Array(n * 3),
    vel = [],
    life = new Float32Array(n)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute('position', new T.BufferAttribute(positions, 3))
  geometry.setAttribute('color', new T.BufferAttribute(colors, 3))
  const sparks = new T.Points(
    geometry,
    new T.PointsMaterial({
      map: glowMap,
      size: 2.4,
      vertexColors: true,
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
    }),
  )
  root.add(sparks)
  sparks.frustumCulled = false
  let cursor = 0,
    active = 0
  return {
    pop(pos, num) {
      active = 1.15
      for (let j = 0; j < num; j++) {
        const i = cursor++ % n
        pos.toArray(positions, 3 * i)
        vel[i] = new V().randomDirection().multiplyScalar(9 + random() * 54)
        life[i] = 0.4 + random() * 0.72
      }
    },
    tick(dt) {
      sparks.visible = active > 0
      if (!sparks.visible) return
      active -= dt
      for (let i = 0; i < n; i++) {
        if (life[i] <= 0) continue
        const l = Math.max(0, (life[i] -= dt))
        positions[3 * i] += vel[i].x * dt
        positions[3 * i + 1] += vel[i].y * dt
        positions[3 * i + 2] += vel[i].z * dt
        colors[3 * i] = l * 2
        colors[3 * i + 1] = l * l
        colors[3 * i + 2] = l * l * 0.38
      }
      geometry.attributes.position.needsUpdate =
        geometry.attributes.color.needsUpdate = true
    },
  }
}
