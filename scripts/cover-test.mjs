import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage()
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    localStorage.setItem('echo-intro-port-mercy-15', 'seen')
    localStorage.setItem('echo-pack', 'off')
  })
  await p.route('**/combat.js*', async (r) => {
    const response = await r.fetch()
    let body = (await response.text())
      .replace(
        '    for (let i = bolts.length - 1; i >= 0; i--) {',
        `
    if(window.case){
      const {ally,side,behind,hz}=window.case
      const wall=new T.Group()
      wall.add(new T.Mesh(new T.BoxGeometry(.15,120,120)))
      solids.select(wall)
      for(const b of bolts) recycle(b)
      bolts.length=0
      for(const e of enemies)e.group.position.set(110,100,-200)
      hp=100;immune=cloak=0
      const location=new V((behind?-side:side)*(ally?5.2:2.85),0,0)
      pos.set(110,0,60)
      enemies[0].hp=10
      if(ally)enemies[0].group.position.copy(location)
      else pos.copy(location)
      bolt(new V(side*1.95,0,0), new V(-side*(ally?385:210),0,0),ally)
    }
    for (let i = bolts.length - 1; i >= 0; i--) {`,
      )
      .replace(
        '    if (route.active && !(chosen',
        `
    if(window.case){window.result=window.case.ally?10-enemies[0].hp:100-hp;return}
    if (route.active && !(chosen`,
      )
      .replace(
        '  return api\n}',
        `
    window.coverProbe=(c)=>{window.case=c;active=true;api.update(1/c.hz,()=>false,new V(),new V());return window.result}
    return api\n}`,
      )
    await r.fulfill({ response, body })
  })
  await p.goto('http://127.0.0.1:5173')
  await p.click('#play')
  await p.keyboard.press('Enter')
  await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
  const rows = await p.evaluate(() => {
    const out = []
    for (const ally of [true, false])
      for (const behind of [false, true])
        for (const side of [-1, 1])
          for (const hz of [15, 30, 60]) {
            const c = { ally, behind, side, hz }
            out.push({ ...c, damage: window.coverProbe(c) })
          }
    return out
  })
  assert.deepEqual(errors, [])
  console.log(rows.length, 'live cover cases at 15, 30 and 60 Hz')
  for (const row of rows)
    assert.ok(row.behind ? row.damage === 0 : row.damage > 0)
} finally {
  await b.close()
}
