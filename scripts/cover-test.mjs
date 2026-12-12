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
  const errors = []
  p.on('pageerror', (e) => errors.push(e.message))
  await p.addInitScript(() => {
    localStorage.setItem('echo-intro-port-mercy-15', 'seen')
    localStorage.setItem('echo-pack', 'off')
  })
  await p.route('**/combat.js*', async (r) => {
    const response = await r.fetch()
    const body = (await response.text())
      .replace(
        'const solids = solidWorld(rocks)',
        'const solids = solidWorld([])',
      )
      .replace(
        '    for (let i = bolts.length - 1; i >= 0; i--) {',
        `
    if(window.case){
      const {ally,side,behind,hz,region}=window.case
      const origin=new V(), axis=new V(side,0,0)
      if(region!==undefined) {
        const arena=arenas[region]
        solids.select(arena)
        let mesh
        arena.traverse(o=>{if(o.isMesh&&!mesh)mesh=o})
        const geo=mesh.geometry
        const face=new T.Triangle().setFromAttributeAndIndices(
          geo.attributes.position,...[0,1,2].map(i=>geo.index?.getX(i)??i))
        face.getMidpoint(origin).applyMatrix4(mesh.matrixWorld)
        face.getNormal(axis).transformDirection(mesh.matrixWorld)
        const start=origin.clone().addScaledVector(axis,500)
        origin.addScaledVector(axis,-1)
        const hit=solids.block(start,origin)
        if(!hit||hit.rock)throw Error('Expected structure in region '+region)
      } else {
      const wall=new T.Group()
      wall.add(new T.Mesh(new T.BoxGeometry(.15,120,120)))
      solids.select(wall)
      }
      for(const b of bolts) recycle(b)
      bolts.length=0
      for(const e of enemies)e.group.position.set(110,100,-200)
      hp=100;immune=cloak=0
      const location=origin.clone().addScaledVector(axis,(behind?-1:1)*(ally?5.2:2.85))
      pos.set(110,0,60)
      enemies[0].hp=10
      if(ally)enemies[0].group.position.copy(location)
      else pos.copy(location)
      bolt(origin.clone().addScaledVector(axis,behind?1.95:9.5), axis.multiplyScalar(ally?-385:-210),ally)
    }
    for (let i = bolts.length - 1; i >= 0; i--) {`,
      )
      .replace(
        '    if (route.active && !(chosen',
        `
    if(window.case){window.result={damage:window.case.ally?10-enemies[0].hp:100-hp,remaining:bolts.length};return}
    if (route.active && !(chosen`,
      )
      .replace(
        '  return api\n}',
        `
    window.coverProbe=(c)=>{window.case=c;active=true;api.update(1/c.hz,()=>false,new V(),new V());return window.result}
    return api\n}`,
      )
    for (const anchor of [
      'window.coverProbe=',
      'window.result={damage:',
      'const solids = solidWorld([])',
      'const {ally,side,behind,hz,region}',
    ])
      assert.ok(
        body.includes(anchor),
        'Cover instrumentation missing ' + anchor,
      )
    await r.fulfill({ response, body })
  })
  await p.goto(devOrigin)
  await p.click('#play')
  await p.keyboard.press('Enter')
  await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
  const rows = await p.evaluate(() => {
    const out = []
    for (const region of [undefined, 0, 1, 2, 3, 4, 5])
      for (const ally of [true, false])
        for (const behind of [false, true])
          for (const side of region === undefined ? [-1, 1] : [1])
            for (const hz of [15, 30, 60]) {
              const c = { ally, behind, side, hz, region }
              out.push({ ...c, ...window.coverProbe(c) })
            }
    return out
  })
  assert.deepEqual(errors, [])
  console.log(rows.length, 'live cover cases at 15, 30 and 60 Hz')
  for (const row of rows)
    assert.ok(
      row.behind ? row.damage === 0 && row.remaining === 0 : row.damage > 0,
      JSON.stringify(row),
    )
} finally {
  await b.close()
}
