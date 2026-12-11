import * as T from 'three'
export function tunnel(scene) {
  const n = 1450,
    lines = new T.BufferGeometry()
  const coords = new Float32Array(n * 6),
    colors = []
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2,
      r = 7 + Math.random() ** 2 * 135
    const z = -Math.random() * 510
    coords.set(
      [
        r * Math.cos(a),
        r * Math.sin(a),
        z,
        r * Math.cos(a),
        r * Math.sin(a),
        z,
      ],
      i * 6,
    )
    colors.push(
      0.015,
      0.014,
      0.11,
      ...(i % 4 ? [0.15, 0.84, 2] : [1, 0.24, 1.6]),
    )
  }
  lines.setAttribute('position', new T.BufferAttribute(coords, 3))
  lines.setAttribute('color', new T.Float32BufferAttribute(colors, 3))
  const rays = new T.LineSegments(
    lines,
    new T.LineBasicMaterial({
      transparent: true,
      blending: T.AdditiveBlending,
      vertexColors: true,
      depthWrite: false,
    }),
  )
  scene.add(rays)
  rays.frustumCulled = false
  rays.visible = false
  return (dt, strength) => {
    rays.visible = strength > 0
    if (!rays.visible) return
    rays.material.opacity = strength
    rays.rotation.z += dt * 0.12
    for (let i = 2; i < coords.length; i += 6) {
      coords[i + 3] += dt * (140 + strength * 440)
      if (coords[i + 3] > 45) coords[i + 3] -= 555
      coords[i] = coords[i + 3] - strength * (25 + (i % 108))
    }
    lines.attributes.position.needsUpdate = true
  }
}
