import * as T from 'three'

// Paint the panel atlas once. Reuse it for base colour, relief and roughness.
function plating() {
  const c = document.createElement('canvas')
  c.width = c.height = 1024
  const ctx = c.getContext('2d')
  let seed = 159
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  function rect(x, y, w, h, fill) {
    ctx.fillStyle = fill
    ctx.fillRect(x, y, w, h)
  }
  rect(0, 0, 1024, 1024, '#282f37')
  for (let row = 0; row < 5; row++) {
    const y = [0, 180, 410, 680, 836, 1024][row]
    const h = [180, 230, 270, 156, 188][row]
    for (let x = 0; x < 1024;) {
      let w = Math.min(1024 - x, [128, 224, 288, 384][Math.floor(rand() * 4)])
      if (1024 - x - w < 110) w = 1024 - x
      rect(x + 3, y + 3, w - 5, h - 5, '#898d90')
      rect(x + 4, y + 4, w - 8, h - 10, '#ffffff')
      const v = 212 + Math.floor(rand() * 37)
      rect(
        x + 6,
        y + 7,
        w - 10,
        h - 16,
        'rgb(' + v + ',' + v + ',' + (v - 4) + ')',
      )
      for (const ix of [x + 16, x + w - 16])
        for (const iy of [y + 16, y + h - 20]) {
          rect(ix - 3, iy - 3, 6, 7, '#777d83')
          rect(ix - 2, iy - 2, 4, 4, '#c2c3c1')
        }
      if (rand() < 0.33) {
        for (let j = 0; j < 6; j++) {
          rect(x + 26, y + 29 + j * 11, w * 0.36, 7, '#555960')
          rect(x + 26, y + 36 + j * 11, w * 0.36, 2, '#fff')
        }
      } else if (rand() < 0.5) {
        rect(x + 22, y + 33, 50, 5, '#888986')
        rect(x + 22, y + 42, 34, 3, '#969894')
        rect(x + 22, y + 49, 41, 3, '#a5a3a2')
      }
      if (rand() < 0.27) {
        rect(x + w - 43, y + h - 55, 21, 22, '#c5843e')
        rect(x + w - 43, y + h - 49, 21, 3, '#f0ede7')
      }
      x += w
    }
  }
  for (let i = 0; i < 25000; i++)
    rect(rand() * 1024, rand() * 1024, rand() * 2, rand() * 5, '#27252312')
  const map = new T.CanvasTexture(c)
  map.colorSpace = T.SRGBColorSpace
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.anisotropy = 4
  return map
}
export const panels = plating()
export function finishFleet(fleet) {
  for (const [type, model] of Object.entries(fleet)) {
    model.updateMatrixWorld(true)
    model.traverse((o) => {
      const m = o.material
      if (!m || m.name === 'Plasma') return
      if (m.name === 'Canopy') {
        m.color.set(0x0c3049)
        m.metalness = 0.66
        m.roughness = 0.135
        m.envMapIntensity = 3.6
        m.emissive.setRGB(0.003, 0.026, 0.052)
        return
      }
      const g = o.geometry,
        p = g.attributes.position,
        n = g.attributes.normal
      const v = new T.Vector3(),
        normal = new T.Vector3()
      const nm = new T.Matrix3().getNormalMatrix(o.matrixWorld)
      const uv = new Float32Array(p.count * 2)
      for (let i = 0; i < p.count; i++) {
        v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld)
        normal.fromBufferAttribute(n, i).applyMatrix3(nm)
        const x = Math.abs(normal.x),
          y = Math.abs(normal.y),
          z = Math.abs(normal.z)
        const size = type === 'skiff' ? 1.34 : 5.8
        uv[2 * i] = (x > Math.max(y, z) ? v.z : v.x) / size + 0.12
        uv[2 * i + 1] = (y > Math.max(x, z) ? v.z : v.y) / size + 0.18
      }
      g.setAttribute('uv', new T.BufferAttribute(uv, 2))
      m.map = panels
      if (type === 'skiff') {
        m.bumpMap = panels
        m.bumpScale = 0.003
        m.roughnessMap = panels
      }
      if (m.name === 'Ceramic') {
        m.color.set(0xfff4db)
        m.roughness = 0.44
        m.metalness = 0.28
      }
      if (m.name === 'Cobalt') {
        m.color.set(0x367cce)
        m.metalness = 0.33
      }
      if (m.name === 'Titanium') {
        m.color.set(0x9098a6)
        m.metalness = 0.72
      }
    })
  }
}
