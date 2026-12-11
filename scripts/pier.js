// Port Mercy, after closing. This module runs only in the offline film renderer.
import * as T from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { glow, random } from '../cosmos.js'
import { lighting } from '../lighting.js'
const renderer = new T.WebGLRenderer({ preserveDrawingBuffer: true })
renderer.setSize(1920, 1080)
renderer.shadowMap.enabled = true
renderer.shadowMap.type = T.PCFShadowMap
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(39, 16 / 9, 0.025, 75)
scene.background = new T.Color(0x070911)
scene.fog = new T.FogExp2(0x100f21, 0.047)
const { composer } = lighting(renderer, scene, camera, new T.Group())
composer.passes[1].strength = 0.18
composer.passes[1].threshold = 0.88
scene.environment = new T.PMREMGenerator(renderer).fromScene(
  new RoomEnvironment(),
  0.06,
).texture
scene.environmentIntensity = 0.13
const cabinet = (await new GLTFLoader().loadAsync('echofall-cabinet.glb')).scene
cabinet.traverse((o) => {
  if (!o.material) return
  const m = o.material
  o.castShadow = o.receiveShadow = true
  if (m.name === 'Insert') m.emissive.setRGB(2, 0.12, 0.016)
  if (['Candy', 'Chrome', 'Blue', 'Cream'].includes(m.name))
    m.envMapIntensity = 3.3
})
function texture(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'), w, h)
  const tex = new T.CanvasTexture(c)
  tex.anisotropy = 8
  tex.colorSpace = T.SRGBColorSpace
  return tex
}
function type(c, word, x, y, size, color, font = 'Arial Black', width = 2000) {
  c.font = '900 ' + size + 'px "' + font + '", sans-serif'
  c.textAlign = 'center'
  c.textBaseline = 'middle'
  c.fillStyle = color
  c.fillText(word, x, y, width)
}
function poly(c, color, points) {
  c.beginPath()
  for (const [x, y] of points) c.lineTo(x, y)
  c.closePath()
  c.fillStyle = color
  c.fill()
}
function stars(c, w, h, n) {
  for (let j = 0; j < n; j++) {
    c.fillStyle = ['#fff9be', '#79c9ff', '#f8eef7'][j % 3]
    c.fillRect(random() * w, random() * h, 1 + random() * 3, 1 + random() * 3)
  }
}
function sun(c, x, y, r, color) {
  c.save()
  c.translate(x, y)
  const g = c.createLinearGradient(0, -r, 0, r)
  g.addColorStop(0, '#fff0a3')
  g.addColorStop(0.42, '#ff7431')
  g.addColorStop(1, color)
  c.fillStyle = g
  c.beginPath()
  c.arc(0, 0, r, 0, Math.PI * 2)
  c.clip()
  for (let j = 0; j < 18; j++)
    c.fillRect(-r, -r + (j * r) / 9, r * 2, r / 9 - j * 0.0035 * r)
  c.restore()
}
function mark(c, x, y, s, angle) {
  c.save()
  c.translate(x, y)
  c.rotate(angle)
  c.scale(s, s)
  for (let i = 0; i < 2; i++) {
    c.scale(1, -1)
    poly(c, '#30aada', [
      [-211, 12],
      [-41, 10],
      [-52, 26],
      [-189, 29],
    ])
    poly(c, '#131733', [
      [143, 0],
      [-131, 131],
      [-66, 26],
      [-100, 10],
      [-98, 0],
    ])
    poly(c, '#fbe4ac', [
      [146, 0],
      [-112, 119],
      [-31, 27],
      [-97, 13],
      [-82, 0],
    ])
    poly(c, '#3677b6', [
      [120, 0],
      [-69, 76],
      [-22, 26],
      [-54, 14],
    ])
    poly(c, '#0c2036', [
      [67, 0],
      [-8, 17],
      [0, 0],
    ])
    poly(c, '#ef703e', [
      [-63, 63],
      [-84, 94],
      [-30, 62],
    ])
  }
  c.restore()
}
const enamel = (color, roughness = 0.4) =>
  new T.MeshStandardMaterial({ color, roughness })
const lamp = (color, f = 1) =>
  new T.MeshBasicMaterial({ color: new T.Color(color).multiplyScalar(f) })
function add(parent, geometry, material, x, y, z) {
  const o = new T.Mesh(geometry, material)
  o.position.set(x, y, z)
  parent.add(o)
  return o
}
function block(parent, m, x, y, z, w, h, d, r = 0) {
  const o = add(
    parent,
    r ? new RoundedBoxGeometry(w, h, d, 2, r) : new T.BoxGeometry(w, h, d),
    m,
    x,
    y,
    z,
  )
  o.receiveShadow = true
  return o
}
function decal(parent, map, x, y, z, w, h, brightness = 1) {
  const m = new T.MeshBasicMaterial({
    map,
    color: new T.Color(brightness, brightness, brightness),
  })
  return add(parent, new T.PlaneGeometry(w, h), m, x, y, z)
}
const palettes = ['#eb264a', '#249ccc', '#d63c8b', '#e07214', '#46ba98']
const names = ['ECHOFALL', 'TIDAL RUN', 'ORBIT 9', 'NIGHT SHIFT', 'AURORA']
const art = names.map((name, i) =>
  texture(1536, 368, (c, w, h) => {
    const g = c.createLinearGradient(0, 0, w, h)
    g.addColorStop(0, '#110a22')
    g.addColorStop(0.57, '#203053')
    g.addColorStop(1, '#7f133a')
    c.fillStyle = g
    c.fillRect(0, 0, w, h)
    stars(c, w, h, 690)
    sun(c, 1286, 199, 180, palettes[i])
    for (let k = 0; k < 4; k++)
      poly(c, ['#fda342', '#ff5251', '#c93260', '#2abde5'][k], [
        [0, 17 + k * 42],
        [700, 265 + k * 13],
        [0, 51 + k * 44],
      ])
    mark(c, 1301, 183, 1.04, -0.36)
    c.save()
    c.translate(655, 194)
    c.transform(1, -0.046, -0.205, 1, 0, 0)
    for (let j = 26; j >= 0; j -= 2)
      type(
        c,
        name,
        0,
        j,
        193,
        j > 19 ? '#030925' : j > 10 ? palettes[i] : j ? '#fb9b2e' : '#fff3c4',
        'Arial Black',
        977,
      )
    c.restore()
    type(
      c,
      '★   P O R T    M E R C Y    •    A M U S E M E N T S   ★',
      739,
      326,
      23,
      '#ffd48b',
    )
    c.lineWidth = 9
    c.strokeStyle = '#080f23'
    c.strokeRect(5, 4, w - 10, h - 8)
  }),
)
const deck = texture(1024, 384, (c, w, h) => {
  c.fillStyle = '#111824'
  c.fillRect(0, 0, w, h)
  for (let j = 0; j < 7; j++) {
    c.strokeStyle = [
      '#de6732',
      '#dd4131',
      '#c73559',
      '#903b67',
      '#57549f',
      '#36749a',
      '#35a9b4',
    ][j]
    c.lineWidth = 13
    c.beginPath()
    c.moveTo(0, 270 + j * 15)
    c.lineTo(413, 270 + j * 15)
    c.lineTo(676, 21 + j * 15)
    c.lineTo(w, 21 + j * 15)
    c.stroke()
  }
  type(c, 'FLIGHT', 261, 86, 32, '#ffe4a6')
  type(c, 'PILOT    01     /     02', 872, 34, 16, '#ffffd4')
  type(c, 'FIRE      ROLL      BOOST', 800, 354, 22, '#ffddae')
  for (let i = 0; i < 3500; i++) {
    c.fillStyle = 'rgba(248,239,221,.16)'
    c.fillRect(random() * w, random() * h, 1 + random() * 5, 1)
  }
})
const side = texture(768, 1376, (c, w, h) => {
  c.fillStyle = '#141324'
  c.fillRect(0, 0, w, h)
  stars(c, w, h, 690)
  sun(c, 381, 397, 294, '#db1345')
  for (let i = 0; i < 5; i++)
    poly(c, ['#ee8b36', '#ea473b', '#d13061', '#9044a7', '#2db3c8'][i], [
      [0, 1100 + i * 54],
      [571, 343],
      [0, 1150 + i * 54],
    ])
  mark(c, 397, 481, 1.85, -0.88)
  type(c, 'E C H O F A L L', 380, 100, 76, '#ffe7b7', 'Arial Black', 641)
  type(c, 'P O R T    M E R C Y', 440, 1174, 30, '#ffac55')
})
const price = texture(430, 100, (c, w, h) => {
  c.fillStyle = '#16171b'
  c.fillRect(0, 0, w, h)
  type(c, '25¢   •   ONE PLAY', 215, 50, 42, '#ffe0a4')
})
const screen = texture(1024, 768, () => {})
const crt = screen.image.getContext('2d')
const starscape = texture(1024, 768, (c, w, h) => {
  const g = c.createRadialGradient(512, 410, 20, 512, 410, 631)
  g.addColorStop(0, '#123552')
  g.addColorStop(0.79, '#05101f')
  g.addColorStop(1, 'black')
  c.fillStyle = g
  c.fillRect(0, 0, w, h)
  stars(c, w, h, 286)
  for (let i = 0; i < 19; i++) {
    c.strokeStyle = '#11446b'
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(512 + (i - 9) * 31, 610)
    c.lineTo(512 + (i - 9) * 111, h)
    c.stroke()
    c.fillStyle = '#174366'
    c.fillRect(0, 610 + i * i * 2, w, 2)
  }
})
function display(t) {
  const c = crt
  c.drawImage(starscape.image, 0, 0)
  c.shadowBlur = 13
  c.shadowColor = '#47afff'
  const received = t > 7.73
  type(c, '★   H I G H    S C O R E   ★', 512, 130, 42, '#ffaa43', 'Menlo')
  type(
    c,
    received ? '1  000  000' : '999  990',
    512,
    230,
    96,
    '#afffff',
    'Menlo',
  )
  type(
    c,
    received ? 'M A E' : 'Y O U',
    512,
    345,
    75,
    received ? '#ffb451' : '#e3efff',
    'Menlo',
  )
  for (let s of [-1, 1]) mark(c, 512 + s * 330, 350, 0.42, s > 0 ? Math.PI : 0)
  if (received || t % 1.36 < 1.02)
    type(
      c,
      received ? 'SIGNAL RECEIVED' : 'INSERT COIN',
      512,
      504,
      64,
      received ? '#ff596c' : '#ffd795',
      'Menlo',
    )
  type(
    c,
    received ? 'P I L O T   L I N K   /   O N L I N E' : '©   1 9 8 7    P M A',
    512,
    649,
    29,
    '#6cf3ff',
    'Menlo',
  )
  c.shadowBlur = 0
  c.fillStyle = 'rgba(0,0,10,.26)'
  for (let j = 0; j < 768; j += 4) c.fillRect(0, j, 1024, 1.4)
  const v = c.createLinearGradient(0, 0, 384, 768)
  v.addColorStop(0, 'rgba(155,227,255,.18)')
  v.addColorStop(0.37, 'rgba(155,227,255,.016)')
  v.addColorStop(1, 'rgba(0,0,0,.21)')
  c.fillStyle = v
  c.fillRect(0, 0, 1024, 768)
  if (t > 7.65 && t < 7.81) {
    c.fillStyle = 'rgba(57,211,254,.29)'
    c.fillRect(0, 288 + 120 * sin(t * 91), 1024, 94)
  }
  screen.needsUpdate = true
}
const { sin, cos, PI } = Math
const glass = new T.PlaneGeometry(1.942, 1.45, 48, 38),
  pos = glass.attributes.position
for (let i = 0; i < pos.count; i++) {
  const x = pos.getX(i),
    y = pos.getY(i)
  pos.setXYZ(
    i,
    x * (1 - 0.045 * y * y),
    y * (1 - 0.026 * x * x),
    0.083 * (1 - x * x) * (1 - y * y * 1.68),
  )
}
glass.computeVertexNormals()
const black = enamel(0x11121b),
  steel = enamel(0x454150)
const attract = names.map((name, i) =>
  texture(768, 576, (c, w, h) => {
    c.fillStyle = '#040819'
    c.fillRect(0, 0, w, h)
    stars(c, w, h, 210)
    sun(c, 384, 321, 112, palettes[i])
    for (let j = 0; j < 36; j++) {
      const top = 320 + Math.floor(random() * 144)
      c.fillStyle = '#130e27'
      c.fillRect(j * 22, top, 23, 576 - top)
      for (let k = top + 4; k < 576; k += 11) {
        c.fillStyle = random() > 0.48 ? '#f8a541' : palettes[i]
        c.fillRect(j * 22 + 4, k, 6, 3)
      }
    }
    type(c, name, 384, 129, 88, palettes[i], 'Arial Black', 643)
    type(c, 'P R E S S   S T A R T', 384, 491, 29, '#ffffc3')
  }),
)
function machine(x, z, angle, id) {
  const group = new T.Group()
  const prop = cabinet.clone()
  if (id)
    prop.traverse((o) => {
      if (!o.material) return
      const m = o.material
      if (['T molding', 'Candy', 'Laminate', 'Insert'].includes(m.name)) {
        o.material = m.clone()
        if (m.name === 'Insert') o.material.emissive.multiplyScalar(0.18)
        else if (m.name === 'Laminate')
          o.material.color.set(
            ['', '#112843', '#360f26', '#231a21', '#0d292b'][id],
          )
        else o.material.color.set(palettes[id])
      }
    })
  group.add(prop)
  group.position.set(x, 0, z)
  group.rotation.y = angle
  scene.add(group)
  decal(group, art[id], 0, 5.38, 1.048, 2.225, 0.539, id ? 0.46 : 1.14)
  decal(group, deck, 0, 3.091, 0.982, 2.311, 0.862, 0.54).rotation.x = -PI / 2
  decal(group, price, 0, 2.585, 1.336, 0.752, 0.175, 0.62)
  for (const s of [-1, 1])
    decal(group, side, 1.232 * s, 2.919, -0.079, 1.65, 4.97, 0.56).rotation.y =
      (s * PI) / 2
  const bezel = block(group, black, 0, 4.103, 0.661, 2.16, 1.609, 0.115, 0.051)
  bezel.rotation.x = -0.126
  const m = new T.MeshBasicMaterial({
    map: id ? attract[id] : screen,
    color: new T.Color().setScalar(id ? 0.27 : 1.16),
  })
  add(group, glass, m, 0, 4.095, 0.748).rotation.x = -0.126
  if (!id) {
    const logo = texture(920, 274, (c, w, h) => {
      c.fillStyle = '#141321'
      c.fillRect(0, 0, w, h)
      for (let i = 0; i < 4; i++)
        poly(c, ['#eb8a31', '#e34935', '#9f2a58', '#117d99'][i], [
          [0, i * 21],
          [766, 255],
          [0, i * 21 + 19],
        ])
      mark(c, 656, 128, 0.61, -0.26)
    })
    decal(group, logo, 0, 0.645, 0.836, 2.19, 0.623, 0.58)
    const light = new T.PointLight(0x44cfff, 2.64, 2.6)
    light.position.set(0, 3.89, 1.24)
    group.add(light)
  }
}
machine(0, 0, 0, 0)
for (let s of [-1, 1]) {
  machine(2.75 * s, -0.43, -s * 0.12, s < 0 ? 1 : 2)
  for (let j = 0; j < 3; j++)
    machine(
      s * (5.21 + j * 0.36),
      2.36 + j * 3.04,
      -s * 1.42,
      1 + ((j + (s > 0 ? 1 : 0)) % 4),
    )
}
const carpet = texture(768, 768, (c, w, h) => {
  c.fillStyle = '#17162a'
  c.fillRect(0, 0, w, h)
  for (let i = 0; i < 190; i++) {
    const x = random() * 768,
      y = random() * 768
    c.strokeStyle = ['#d63465', '#2589ae', '#b48137', '#4e336b'][i % 4]
    c.lineWidth = 2
    c.beginPath()
    c.moveTo(x, y)
    c.lineTo(x + 9, y - 9)
    c.lineTo(x + 18, y)
    c.lineTo(x + 27, y - 9)
    c.stroke()
  }
  for (let i = 0; i < 50000; i++) {
    c.fillStyle = random() > 0.5 ? '#0004' : '#eee2'
    c.fillRect(random() * w, random() * h, 2, 2)
  }
})
carpet.wrapS = carpet.wrapT = T.RepeatWrapping
carpet.repeat.set(7, 7)
block(
  scene,
  new T.MeshStandardMaterial({ map: carpet }),
  0,
  -0.055,
  3,
  32,
  0.12,
  32,
)
block(scene, black, 0, 4.6, -3.72, 30, 10, 0.25)
block(scene, black, 0, 9.12, 3, 28, 0.2, 28)
for (let i = -40; i <= 40; i++)
  block(scene, steel, i * 0.32, 4.8, -3.55, 0.027, 9, 0.13)
const sign = texture(2048, 320, (c, w, h) => {
  c.fillStyle = '#170f22'
  c.fillRect(0, 0, w, h)
  c.shadowBlur = 22
  c.shadowColor = '#ff2554'
  type(
    c,
    'P O R T    M E R C Y',
    w * 0.5,
    139,
    159,
    '#ff945e',
    'Arial Black',
    1730,
  )
  type(
    c,
    '★    P I E R     A M U S E M E N T S    ★',
    w * 0.5,
    262,
    44,
    '#53f9ff',
  )
})
decal(scene, sign, 0, 7.49, -3.34, 10.8, 1.69, 1.6)
const neon = lamp(0xff6237, 2.7)
for (let s of [-1, 1]) {
  block(scene, neon, s * 8.42, 7, -3.44, 6, 0.047, 0.09)
  block(scene, lamp(0x45c4ef, 2.1), s * 8.42, 6.83, -3.44, 6, 0.029, 0.09)
  for (let z of [-0.5, 3.6, 8.21]) {
    const x = 3.85 * s
    block(scene, black, x, 8.67, z, 0.045, 1.46, 0.045)
    add(
      scene,
      new T.CylinderGeometry(0.14, 0.618, 0.452, 48, 1, true),
      steel,
      x,
      7.72,
      z,
    )
    add(
      scene,
      new T.CylinderGeometry(0.596, 0.596, 0.054, 48),
      lamp(0xffb375, 3.1),
      x,
      7.49,
      z,
    )
    glow(scene, 0xff9156, 3.14, x, 7.41, z, 0.39)
  }
}
for (let x = -9; x <= 9; x += 3)
  block(scene, steel, x, 8.94, 2, 0.116, 0.198, 24)
function spot(x, y, z, color, power, tx, ty, tz) {
  const s = new T.SpotLight(color, power, 20, 0.84, 0.7, 2)
  s.position.set(x, y, z)
  s.target.position.set(tx, ty, tz)
  s.castShadow = true
  s.shadow.mapSize.set(2048, 2048)
  s.shadow.bias = -0.00028
  s.shadow.normalBias = 0.009
  scene.add(s, s.target)
}
spot(-3.86, 7.47, 3.6, 0xffa86b, 136, 0, 2.3, 0.9)
spot(3.86, 7.47, 3.6, 0x51baff, 127, 1, 1.5, 1)
spot(0, 8.61, -1.2, 0xff3859, 160, 0, 1, -0.1)
scene.add(new T.HemisphereLight(0x9da5ff, 0xd5456e, 0.37))
for (const s of [-1, 1]) {
  const light = new T.PointLight(s > 0 ? 0xff275b : 0x178eff, 18, 8)
  light.position.set(s * 3.5, 3.89, 5.7)
  scene.add(light)
}
window.frameAt = (t) => {
  display(t)
  const view = (x, y, z, tx, ty, tz, angle = 0) => {
    camera.position.set(x, y, z)
    camera.lookAt(tx, ty, tz)
    camera.rotateZ(angle)
  }
  if (t < 4.4) {
    const u = t / 4.4
    view(
      -2.24 + 3.3 * u,
      2.54 + 1.29 * u,
      14.7 - 8.42 * u,
      0.14,
      4.18 - 0.17 * u,
      0,
      -0.052 + 0.095 * u,
    )
  } else if (t < 6.02) {
    const u = (t - 4.4) / 1.62
    view(
      -1.418 + 0.96 * u,
      3.84 + 0.041 * u,
      2.44,
      -0.32 + 0.39 * u,
      3.321,
      1.14,
      -0.124,
    )
  } else if (t < 7.74) {
    const u = (t - 6.02) / 1.72
    view(
      1.84 - u * 0.88,
      4.86 - 0.68 * u,
      4.99 - 0.73 * u,
      0,
      4.292,
      0.77,
      0.054,
    )
  } else {
    const u = (t - 7.74) / 3.51
    view(
      -0.47 * (1 - u),
      4.17 - 0.17 * u,
      3.36 - 0.69 * u - 1.13 * u ** 9,
      0,
      4.105 - 0.234 * u ** 5,
      0.77,
      -0.049 * (1 - u),
    )
  }
  composer.render()
  return renderer.domElement.toDataURL('image/jpeg', 0.975)
}
