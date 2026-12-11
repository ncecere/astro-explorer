import * as T from 'three'
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js'
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js'
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js'
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js'
export function lighting(renderer, scene, camera, craft) {
  const buffer = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples: 2,
  })
  const composer = new EffectComposer(renderer, buffer)
  composer.addPass(new RenderPass(scene, camera))
  const bloom = new UnrealBloomPass(
    new T.Vector2(innerWidth, innerHeight),
    0.46,
    0.46,
    0.86,
  )
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  const size = () => {
    composer.setPixelRatio(
      Math.min(
        1.5,
        devicePixelRatio,
        Math.sqrt(3100000 / (innerWidth * innerHeight)),
      ),
    )
    composer.setSize(innerWidth, innerHeight)
  }
  size()
  addEventListener('resize', size)
  const exhaust = new T.PointLight(0x31beff, 2.6, 5.5, 2)
  exhaust.position.set(0, 0, 2.67)
  craft.add(exhaust)
  const key = new T.PointLight(0x53dfff, 0, 9)
  key.position.set(0, 0.9, -2.9)
  craft.add(key)
  const tails = [-1, 1].map((side) => {
    const n = 25,
      geo = new T.BufferGeometry(),
      verts = new Float32Array(n * 6),
      col = [],
      indices = []
    for (let i = 0; i < n; i++) {
      const a = (1 - i / (n - 1)) ** 2
      col.push(0.13 * a, 1.15 * a, 2 * a, 0.13 * a, 1.15 * a, 2 * a)
      const j = i * 2
      if (i) indices.push(j - 2, j - 1, j, j, j - 1, j + 1)
    }
    geo.setAttribute('position', new T.BufferAttribute(verts, 3))
    geo.setAttribute('color', new T.Float32BufferAttribute(col, 3))
    geo.setIndex(indices)
    const tail = new T.Mesh(
      geo,
      new T.MeshBasicMaterial({
        vertexColors: true,
        transparent: true,
        blending: T.AdditiveBlending,
        side: T.DoubleSide,
        depthWrite: false,
      }),
    )
    scene.add(tail)
    tail.frustumCulled = false
    const pt = new T.Vector3()
    return (power, dt) => {
      tail.visible = power > 0.16
      tail.material.opacity = Math.min(0.95, power * 1.1)
      for (let i = n - 1; i > 0; i--)
        for (let j = 0; j < 6; j++) {
          const idx = i * 6 + j
          verts[idx] += Math.min(1, dt * 120) * (verts[idx - 6] - verts[idx])
        }
      for (let i = 0; i < 2; i++) {
        pt.set(3.03 * side + (i - 0.5) * 0.11, -0.05, 1.84).applyMatrix4(
          craft.matrixWorld,
        )
        pt.toArray(verts, i * 3)
      }
      if (!tail.visible || Math.abs(verts[2] - verts[8]) > 22)
        for (let i = 1; i < n; i++) verts.copyWithin(6 * i, 0, 6)
      geo.attributes.position.needsUpdate = true
    }
  })
  return {
    composer,
    update(power, dt, firing, t) {
      craft.updateWorldMatrix(true, false)
      tails.forEach((f) => f(power, dt))
      exhaust.intensity = 2 + power * 6
      key.intensity = firing ? 6 + 6 * Math.sin(t * 48) : 0
      bloom.strength = 0.3 + 0.09 * power
    },
  }
}
