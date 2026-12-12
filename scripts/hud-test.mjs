import { devOrigin } from './test-origin.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({
  channel: 'chrome',
  // Hosted Linux runners have no GPU. Use software WebGL for local test pages.
  args: process.env.GITHUB_ACTIONS
    ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader']
    : [],
})
try {
  const p = await b.newPage({ deviceScaleFactor: process.env.GITHUB_ACTIONS ? 0.5 : 1 })
  await p.addInitScript(() => {
    localStorage.setItem('echo-intro-port-mercy-15', 'seen')
    localStorage.setItem('echo-pack', 'off')
  })
  if (!process.env.URL)
    await p.route('**/main.js*', async (route) => {
      const response = await route.fetch()
      const body = (await response.text()).replace(
        'function marker() {',
        `
      window.noticeProbe=()=>{
        say('Reinforcements', 2)
        tickNotice(3)
        const remaining = notice
        $('warning').textContent=''
        tickNotice(1)
        return [remaining,notice,getComputedStyle($('message')).visibility]
      }
      window.gateProbe=(x,y,boss)=>{
        const saved=target
        target={name:boss?'Helios · Armor 3':'Fly through',gate:!boss,canSkip:true,hp:1,max:1,group:{position:new V(x,-y,0.999).unproject(camera)}}
        marker()
        target=saved
      }
      function marker() {`,
      )
      await route.fulfill({ response, body })
    })
  if (!process.env.URL)
    await p.route('**/combat.js*', async (route) => {
      const response = await route.fetch()
      const body = (await response.text()).replace(
        '  return api\n}',
        `
    window.prizeProbe=()=>{
      prizeTime=1.45
      $('proximity').hidden=false
      tickPrize(2)
      const held=prizeTime
      $('proximity').hidden=true
      tickPrize(0.1)
      const shown=$('prize').style.opacity
      tickPrize(1.45)
      return [held,shown,$('prize').style.opacity]
    }
    window.guardProbe=()=>{
      wave=2
      api.boss=true
      enemies[0].guard=true
      immune=20
      say('Reinforcements',2)
      let firstVisible=null
      for(let i=0;i<300;i++){
        api.update(1/30,()=>false,new V(),new V())
        if(getComputedStyle($('message')).visibility==='visible' && firstVisible===null) firstVisible=i/30
      }
      return [firstVisible,$('remaining').textContent,$('warning').textContent]
    }
    return api\n}`,
      )
      assert.ok(body.includes('window.guardProbe='))
      await route.fulfill({ response, body })
    })
  await p.goto(process.env.URL || devOrigin)
  await p.click('#play')
  await p.keyboard.press('Enter')
  await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
  if (!process.env.URL)
    assert.equal(
      await p.evaluate(() => typeof window.gateProbe),
      'function',
      'HUD probe failed to attach',
    )
  for (const [width, height] of [
    [1280, 720],
    [960, 600],
    [390, 844],
    [320, 568],
    [844, 390],
    [568, 320],
    [568, 361],
    [390, 540],
    [375, 500],
    [320, 480],
    [700, 541],
    [320, 361],
    [320, 540],
    [700, 545],
    [1050, 661],
    [1024, 768],
    [570, 700],
    [640, 700],
    [641, 700],
  ]) {
    await p.setViewportSize({ width, height })
    const bad = await p.evaluate(() => {
      const el = (id) => document.getElementById(id)
      el('message').textContent = 'Reinforcements · 5 incoming'
      el('message').style.opacity = 1
      el('kill').textContent = 'PERFECT ROLL  +350'
      el('kill').style.opacity = 1
      el('prize').textContent = 'Shield cell · +380 pts'
      el('prize').style.opacity = 1
      el('warning').textContent = 'DIVE · BANK OR BOOST'
      el('proximity').hidden = el('danger').hidden = false
      el('danger').style.transform = 'translate(-50%, -50%) rotate(180deg)'
      const errors = []
      el('bossbar').hidden = false
      for (const warning of [
        '',
        'DIVE · BANK OR BOOST',
        'CROSSFIRE  ·  BANK NOW',
        'FURY · BANK NOW',
      ]) {
        el('warning').textContent = warning
        const ids = [
          'kill',
          'warning',
          'danger',
          'proximity',
          'message',
          'bossbar',
          'compass',
          'keys',
          'prize',
        ]
          .filter((id) => id !== 'warning' || warning)
          .filter((id) => getComputedStyle(el(id)).visibility !== 'hidden')
        for (const id of ids) {
          const rect = el(id).getBoundingClientRect()
          if (rect.top < 0 || rect.bottom > innerHeight)
            errors.push([id, 'vertical bounds', rect.top, rect.bottom])
          if (rect.left < 0 || rect.right > innerWidth)
            errors.push([id, 'outside', rect.left, rect.right])
        }
        for (const [i, id] of ids.entries())
          for (const other of ids.slice(i + 1)) {
            const a = el(id).getBoundingClientRect(),
              b = el(other).getBoundingClientRect()
            if (
              a.bottom > b.top &&
              a.top < b.bottom &&
              a.left < b.right &&
              a.right > b.left
            )
              errors.push([id, other, a.top, a.bottom, b.top, b.bottom])
          }
      }
      if (window.gateProbe) {
        const collision = el('proximity').getBoundingClientRect()
        const aim = el('reticle').getBoundingClientRect()
        for (const boss of [false, true])
          for (const x of [-0.89, -0.34, -0.16, 0, 0.16, 0.34, 0.89])
            for (const y of [-0.18, 0, 0.18]) {
              window.gateProbe(x, y, boss)
              el('proximity').hidden = false
              for (const id of ['range', 'targetHP']) {
                const box = el(id).getBoundingClientRect()
                if (
                  getComputedStyle(el(id)).visibility !== 'hidden' &&
                  box.left < collision.right &&
                  box.right > collision.left &&
                  box.top < collision.bottom &&
                  box.bottom > collision.top
                )
                  errors.push([id, 'proximity', x, y])
              }
              el('proximity').hidden = true
              const range = el('range').getBoundingClientRect()
              if (
                getComputedStyle(el('range')).visibility === 'hidden' ||
                !range.width ||
                range.right > innerWidth ||
                range.left < 0 ||
                (range.left < aim.right &&
                  range.right > aim.left &&
                  range.top < aim.bottom &&
                  range.bottom > aim.top)
              )
                errors.push(['range', x, y, range.left, range.top])
            }
      }
      if (window.noticeProbe) {
        const [before, after, visibility] = window.noticeProbe()
        const compact = innerWidth <= 1050 || innerHeight <= 690
        if (
          visibility === 'hidden' ||
          (compact && (before !== 2 || after !== 1)) ||
          (!compact && before > 0)
        )
          errors.push(['notice', before, after, visibility])
      }
      return errors
    })
    console.log(width, height, bad)
    assert.deepEqual(bad, [])
  }
  if (!process.env.URL) {
    await p.setViewportSize({ width: 568, height: 320 })
    const prize = await p.evaluate(() => window.prizeProbe())
    assert.deepEqual(prize, [1.45, '1', '0'])
    await p.setViewportSize({ width: 320, height: 568 })
    const [first, objective, warning] = await p.evaluate(() =>
      window.guardProbe(),
    )
    assert.ok(first !== null && first < 2)
    assert.equal(objective, 'BREAK SHIELD RELAY')
    assert.equal(warning, '')
    console.log(
      'Relay objective visible for 10 simulated seconds, first notice at',
      first,
    )
  }
} finally {
  await b.close()
}
