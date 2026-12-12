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
    1.04,
  )
  composer.addPass(bloom)
  composer.addPass(new OutputPass())
  const quality = document.getElementById('quality')
  quality.value = localStorage.getItem('echo-quality') || 'auto'
  let recovery = 0,
    scale = 1,
    elapsed = 0,
    stalled = 0,
    frames = 0,
    slow = 0,
    fast = 0
  const size = () => {
    const low = quality.value === 'low' || scale <= 0.65
    for (const rt of [composer.renderTarget1, composer.renderTarget2]) {
      if (rt.samples !== (low ? 0 : 2)) {
        rt.samples = low ? 0 : 2
        rt.dispose()
      }
    }
    bloom.enabled = !low
    composer.setPixelRatio(
      Math.min(
        low ? 1 : 1.5,
        devicePixelRatio,
        Math.sqrt((low ? 1040000 : 3100000) / (innerWidth * innerHeight)),
      ) * (low ? 1 : scale),
    )
    composer.setSize(innerWidth, innerHeight)
  }
  quality.onchange = () => {
    scale = 1
    recovery = elapsed = stalled = slow = fast = frames = 0
    size()
    localStorage.setItem('echo-quality', quality.value)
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
    return (power, dt, rolling) => {
      tail.visible = power > 0.16 && !rolling
      tail.material.opacity = Math.min(0.44, power * 0.84)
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
      // Terminate the trail before it can intersect the chase camera.
      for (let i = 1; i < n; i++) {
        if (
          Math.hypot(
            verts[i * 6] - verts[0],
            verts[i * 6 + 1] - verts[1],
            verts[i * 6 + 2] - verts[2],
          ) > 7.5
        ) {
          for (let j = i; j < n; j++)
            verts.copyWithin(j * 6, 6 * (i - 1), i * 6)
          break
        }
      }
      geo.attributes.position.needsUpdate = true
    }
  })
  return {
    composer,
    update(power, dt, firing, t, rolling = false) {
      if (quality.value === 'auto') {
        recovery = Math.max(0, recovery - dt)
        elapsed += dt
        if (dt > 0.05) stalled++
        frames++
        if (dt > 0.023) slow++
        if (dt < 0.018) fast++
        if (frames >= 120 || elapsed >= 2) {
          const prev = scale
          if (slow > frames * 0.27) {
            scale = stalled > frames / 2 ? 0.6 : Math.max(0.6, scale - 0.2)
            recovery = 12
          } else if (fast > frames * 0.95 && recovery === 0) {
            scale = Math.min(1, scale + 0.1)
            recovery = 5
          }
          elapsed = stalled = frames = slow = fast = 0
          if (scale !== prev) size()
        }
      }
      craft.updateWorldMatrix(true, false)
      tails.forEach((f) => f(power, dt, rolling))
      exhaust.intensity = 2 + power * 6
      key.intensity = firing * 15
      bloom.strength = document.body.classList.contains('steady')
        ? 0.1
        : 0.195 + 0.075 * power
    },
  }
}
