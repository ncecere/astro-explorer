import * as T from 'three'

// The same paths identify a pickup in flight and its timer on the HUD.
const symbols = [
  'M14 2 4 14H11L10 22 20 10H13Z',
  'M12 2 21 6V11Q20 19 12 22Q4 19 3 11V6ZM12 8V16M8 12H16',
  'M12 2 22 12 12 22 2 12ZM12 8 16 12 12 16 8 12Z',
  'M6 20V4M2 9 6 4 10 9M18 20V4M14 9 18 4 22 9',
  'M4 3H20M4 21H20M6 3Q6 9 12 12Q18 15 18 21M18 3Q18 9 12 12Q6 15 6 21',
  'M2 7Q7 3 10 7Q12 10 2 18H11M14 9 22 17M22 9 14 17',
]
const inks = ['#ffbd44', '#43ffd5', '#c599ff', '#6acfff', '#ff82bd', '#f3ff77']
const badges = new Map()
export function pickupSprite(kind) {
  if (!badges.has(kind)) {
    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = 128
    const ctx = canvas.getContext('2d')
    ctx.translate(64, 64)
    ctx.fillStyle = '#041328'
    ctx.strokeStyle = inks[kind]
    ctx.lineWidth = 4
    ctx.beginPath()
    ctx.arc(0, 0, 54, 0, 2 * Math.PI)
    ctx.fill()
    ctx.stroke()
    ctx.setLineDash([26, 6])
    ctx.beginPath()
    ctx.arc(0, 0, 61, 0, 2 * Math.PI)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.scale(3.6, 3.6)
    ctx.translate(-12, -12)
    ctx.lineWidth = 2.1
    ctx.lineJoin = ctx.lineCap = 'round'
    ctx.stroke(new Path2D(symbols[kind]))
    const map = new T.CanvasTexture(canvas)
    map.colorSpace = T.SRGBColorSpace
    badges.set(
      kind,
      new T.SpriteMaterial({ map, depthWrite: false, toneMapped: false }),
    )
  }
  const sprite = new T.Sprite(badges.get(kind))
  sprite.scale.setScalar(9)
  return sprite
}
export function powerDisplay(container, names) {
  const effects = [
    'Faster fire',
    'Repair up to 38',
    'Temporary immunity',
    'Two bolts per shot',
    'Slow enemy movement',
    'Twice the kill points',
  ]
  document.getElementById('powerLegend').innerHTML = names
    .map(
      (name, i) =>
        '<div style="--tone:' +
        inks[i] +
        '"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
        symbols[i] +
        '"/></svg><strong>' +
        name +
        '</strong><span>' +
        effects[i] +
        '</span></div>',
    )
    .join('')
  const chainLabel = document.createElement('strong')
  container.replaceChildren(chainLabel)
  const meters = names.map((name, i) => {
    const row = document.createElement('div')
    row.style.setProperty('--tone', inks[i])
    row.innerHTML =
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' +
      symbols[i] +
      '"/></svg>' +
      name +
      ' <b></b>'
    container.append(row)
    row.hidden = true
    let peak = 0,
      last = 0
    return (seconds) => {
      if (seconds === last) return
      if (seconds > last) peak = seconds
      row.hidden = !seconds
      if (seconds) {
        if (Math.ceil(last) !== Math.ceil(seconds))
          row.lastChild.textContent = Math.ceil(seconds) + 's'
        row.style.setProperty('--time', Math.ceil((seconds * 100) / peak) + '%')
      }
      last = seconds
    }
  })
  let previous = 0
  return (streak, rapid, cloak, split, slow, bounty, chain = 0) => {
    if (streak !== previous)
      chainLabel.textContent = streak ? '×' + streak + ' CHAIN' : ''
    if (streak)
      chainLabel.style.setProperty('--time', Math.ceil(chain * 25) + '%')
    previous = streak
    meters[0](rapid)
    meters[2](cloak)
    meters[3](split)
    meters[4](slow)
    meters[5](bounty)
  }
}
