import * as T from 'three'
import { panels } from './hull.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

// Build one pressure module, then repeat it around a slow centrifugal wheel.
// Station primitives share a draw per material, including the tubular braces.
export function relay(parent) {
  const station = new T.Group(),
    wheel = new T.Group()
  parent.add(station)
  station.add(wheel)
  station.userData.rotor = wheel
  const alloy = (color, metalness = 0.52, roughness = 0.37, map = null) =>
    new T.MeshStandardMaterial({ color, metalness, roughness, map })
  const white = alloy(0xd5d3ca, 0.22, 0.63, panels),
    graphite = alloy(0x323740),
    steel = alloy(0x9199a4, 0.71),
    brass = alloy(0xd29142, 0.57),
    umber = alloy(0xc84016, 0.35),
    foil = alloy(0x1c3048, 0.62, 0.29, panels)
  const light = new T.MeshBasicMaterial({ color: new T.Color(1.9, 1.22, 0.62) })
  const marker = new T.MeshBasicMaterial({ color: new T.Color(0.13, 2.1, 3.4) })
  const cube = new T.BoxGeometry().toNonIndexed()
  const unit = new T.CylinderGeometry(1, 1, 1, 8).toNonIndexed()
  const vec = (...v) => new T.Vector3(...v)
  const up = vec(0, 1, 0)
  function build(root, repeat = 1) {
    const layers = new Map()
    function add(g, m, pos, scale = [1, 1, 1], q = new T.Quaternion()) {
      const geo = g
        .clone()
        .applyMatrix4(new T.Matrix4().compose(vec(...pos), q, vec(...scale)))
      if (!layers.has(m)) layers.set(m, [])
      layers.get(m).push(geo.index ? geo.toNonIndexed() : geo)
    }
    function block(m, p, s, bevel = 0) {
      if (bevel) add(new RoundedBoxGeometry(...s, 1, bevel), m, p)
      else add(cube, m, p, s)
    }
    function pipe(m, a, b, r) {
      const delta = vec(...b).sub(vec(...a))
      add(
        unit,
        m,
        vec(...a)
          .lerp(vec(...b), 0.5)
          .toArray(),
        [r, delta.length(), r],
        new T.Quaternion().setFromUnitVectors(up, delta.normalize()),
      )
    }
    function drum(m, r, l, z, x = 0, y = 0) {
      add(new T.CylinderGeometry(r, r, l, 32).rotateX(Math.PI / 2), m, [
        x,
        y,
        z,
      ])
    }
    function finish() {
      for (const [mat, parts] of layers) {
        const geo = mergeGeometries(parts)
        const obj =
          repeat === 1
            ? new T.Mesh(geo, mat)
            : new T.InstancedMesh(geo, mat, repeat)
        if (repeat > 1)
          for (let i = 0; i < repeat; i++)
            obj.setMatrixAt(
              i,
              new T.Matrix4().makeRotationZ((i * 2 * Math.PI) / repeat),
            )
        root.add(obj)
        parts.forEach((p) => p.dispose())
      }
    }
    return { block, pipe, drum, add, finish }
  }
  const pod = build(wheel, 18)
  pod.block(graphite, [0, 148, 0], [49, 34, 40], 3)
  pod.block(steel, [0, 147, 0], [40, 39, 43], 2)
  pod.block(white, [0, 149, 0], [37, 35, 48], 2)
  for (const sign of [-1, 1]) {
    pod.block(brass, [sign * 19, 148, 0], [2, 38, 48])
    pod.block(graphite, [sign * 21, 148, 0], [2, 36, 46])
    pod.block(graphite, [sign * 11, 149, 24.2], [2, 35, 1])
    pod.block(umber, [sign * 13, 161, 24.5], [7, 3, 1])
    pod.block(steel, [sign * 14, 142, 24.6], [6, 12, 1])
    for (let j = 0; j < 4; j++)
      pod.block(
        j === 1 ? marker : light,
        [sign * 14, 138 + j * 2.6, 25.3],
        [4, 1.1, 0.6],
      )
    pod.pipe(steel, [sign * 15, 128, 16], [sign * 15, 168, 16], 1.15)
    pod.block(graphite, [sign * 12, 168, 0], [10, 4, 33])
    for (let j = 0; j < 7; j++)
      pod.block(steel, [sign * 12, 170, j * 4 - 12], [9, 1, 1])
  }
  pod.block(graphite, [0, 141, 24.4], [18, 12, 1.4])
  for (let i = -3; i <= 3; i++)
    pod.block(steel, [i * 2.25, 141, 25.5], [1.05, 10, 1])
  pod.block(white, [0, 156, 25], [17, 14, 2])
  pod.block(umber, [0, 160, 26.2], [16, 1, 0.6])
  pod.block(graphite, [0, 152, 26.3], [12, 1, 0.5])
  pod.finish()
  const spoke = build(wheel, 6)
  for (const z of [-9, 9]) {
    for (const x of [-6, 6]) spoke.pipe(steel, [x, 18, z], [x, 137, z], 1.5)
    for (let j = 0; j < 7; j++) {
      const y = 21 + j * 16
      spoke.pipe(graphite, [-6, y, z], [6, y, z], 1.4)
      spoke.pipe(brass, [j % 2 ? 6 : -6, y, z], [j % 2 ? -6 : 6, y + 16, z], 1)
    }
    for (const side of [-1, 1])
      spoke.pipe(steel, [0, 23, z], [side * 46, 128, z], 0.52)
  }
  spoke.block(graphite, [0, 88, 0], [9, 83, 9])
  spoke.block(white, [0, 77, 13], [9, 26, 5])
  spoke.block(brass, [0, 81, 16], [8, 3, 1])
  spoke.pipe(steel, [0, 165, 0], [0, 194, 0], 0.82)
  spoke.block(marker, [0, 194, 0], [2.3, 3, 2.3])
  spoke.finish()
  const body = build(station)
  for (const r of [129, 171])
    body.add(new T.TorusGeometry(r, 1.6, 7, 144), steel, [0, 0, 0])
  for (const [z, r, l, m] of [
    [0, 25, 74, graphite],
    [0, 29, 16, steel],
    [22, 31, 7, white],
    [29, 28, 3, brass],
    [34, 27, 5, steel],
    [38, 23, 2, graphite],
    [40, 21, 1, marker],
    [43, 20, 5, graphite],
    [-93, 17, 118, steel],
    [-141, 36, 57, graphite],
    [-146, 38, 5, umber],
    [153, 21, 45, graphite],
    [164, 23, 8, brass],
    [188, 32, 39, white],
    [210, 30, 6, steel],
    [216, 26, 6, graphite],
    [220, 17, 4, steel],
    [223, 12, 4, graphite],
    [226, 7, 2, new T.MeshBasicMaterial({ color: 0x2badcf })],
  ])
    body.drum(m, r, l, z)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2,
      x = 11 * Math.cos(a),
      y = 11 * Math.sin(a)
    const p = (side, z) => [x - side * y, y + side * x, z]
    for (const sign of [-1, 1])
      body.pipe(sign === 1 ? steel : brass, p(sign, 43), p(sign, 144), 1.6)
    for (let j = 0; j < 6; j++)
      body.pipe(
        steel,
        p(j % 2 ? -1 : 1, 43 + j * 16),
        p(j % 2 ? 1 : -1, 59 + j * 16),
        1.12,
      )
    body.drum(graphite, 9, 32, -182, x * 1.75, y * 1.75)
    body.drum(marker, 7, 3, -199, x * 1.75, y * 1.75)
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      x = Math.cos(a),
      y = Math.sin(a)
    body.block(white, [36 * x, 36 * y, -146], [21, 21, 43], 2)
    body.block(graphite, [36 * x, 36 * y, -125], [18, 18, 4])
    body.block(light, [36 * x, 36 * y, -122], [10, 3, 2])
    body.block(graphite, [29 * x, 29 * y, 188], [12, 12, 36])
    body.block(light, [29 * x, 29 * y, 207], [7, 7, 2])
  }
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4
    const q = new T.Quaternion().setFromAxisAngle(vec(0, 0, 1), a)
    const pos = (x, y, z) => vec(x, y, z).applyQuaternion(q).toArray()
    const plate = (m, x, y, z, w, h, d) =>
      body.add(cube, m, pos(x, y, z), [w, h, d], q)
    plate(graphite, 0, 32, 189, 24, 4, 39)
    plate(white, 0, 35, 189, 21, 3, 36)
    plate(umber, 0, 37, 200, 21, 1, 3)
    plate(graphite, 0, 37, 183, 16, 1.3, 15)
    for (let j = -2; j <= 2; j++)
      plate(i % 2 ? steel : light, j * 3, 38, 183, 1.6, 1, 12)
    plate(brass, 10, 36, 190, 1, 2, 36)
    plate(steel, 0, 22, 151, 14, 3, 22)
    plate(light, 0, 24, 150, 9, 1, 4)
  }
  body.drum(steel, 7, 98, 90)
  for (const side of [-1, 1]) {
    body.block(foil, [0, side * 71, -153], [65, 46, 2])
    for (let j = -3; j <= 3; j++)
      body.block(steel, [j * 10, side * 71, -151], [0.6, 46, 0.75])
    body.pipe(steel, [0, side * 19, 179], [0, side * 64, 179], 0.65)
    body.block(marker, [0, side * 64, 179], [2, 2, 2])
  }
  body.pipe(steel, [0, 10, 106], [0, 51, 100], 2.2)
  const dish = new T.LatheGeometry(
    Array.from(
      { length: 8 },
      (_, i) => new T.Vector2(0.4 + 3 * i, 0.16 * i * i),
    ),
    36,
  )
  const pivot = new T.Quaternion().setFromUnitVectors(
    up,
    vec(-0.68, 0.48, 0.75).normalize(),
  )
  body.add(
    dish,
    new T.MeshStandardMaterial({
      color: 0xd3d7dd,
      side: T.DoubleSide,
      metalness: 0.24,
      roughness: 0.44,
    }),
    [0, 49, 100],
    [1, 1, 1],
    pivot,
  )
  const tip = vec(0, 22, 0)
    .applyQuaternion(pivot)
    .add(vec(0, 49, 100))
    .toArray()
  for (let i = 0; i < 3; i++) {
    const a = (i * 2 * Math.PI) / 3
    body.pipe(
      graphite,
      vec(20 * Math.cos(a), 7, 20 * Math.sin(a))
        .applyQuaternion(pivot)
        .add(vec(0, 49, 100))
        .toArray(),
      tip,
      0.65,
    )
  }
  body.block(steel, tip, [4, 4, 4])
  body.finish()
  station.rotation.set(-0.18, 0.72, -0.21, 'YXZ')
  return station
}
