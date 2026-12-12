import { artifact } from './artifact.mjs'
import { devOrigin } from './test-origin.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 720 } })
  const errors = []
  page.on('pageerror', (e) => errors.push(e.message))
  await page.addInitScript(() =>
    localStorage.setItem('echo-intro-port-mercy-15', 'seen'),
  )
  let attempts = 0
  await page.route('**/fin2.glb*', (r) => {
    if (new URL(r.request().url()).searchParams.has('import'))
      return r.continue()
    return ++attempts === 1 ? r.abort() : r.continue()
  })
  await page.route('**/combat.js*', async (r) => {
    const response = await r.fetch()
    const body = (await response.text()).replace(
      '  return api\n}',
      `
    window.inspectRoute=()=> {
      const outcomes=[]
      for(let z=0;z<6;z++){
        for(let i=0;i<2;i++){
          route.start(pilot,z,i)
          // Straight ahead with no steering, even flying at cruise speed.
          let drift=''
          for(let frame=1;frame<=550 && !drift;frame++){
            const offset=new V(0,0,-29.4*frame/60).applyQuaternion(pilot.quaternion)
            drift=route.update(1/60,offset.add(pilot.position),()=>false,0)
          }
          route.start(pilot,z,i)
          const pos=route.target.group.position.clone()
          const name=route.target.name
          const idle=route.update(.01,pos,()=>false,0)
          route.start(pilot,z,i)
          const pass=route.update(.01,pos,()=>true,1)
          route.start(pilot,z,i)
          const miss=route.update(9,pos,()=>true,1)
          outcomes.push([name,idle,pass,miss,drift])
        }
      }
      route.stop()
      return outcomes
    }
    window.contested=()=>{
      clear()
      zone=4
      wave=1
      spawn()
      withdraw()
      deploy(1,false)
      nextArrival=0
    }
    window.gateState=()=>[route.active,api.focus===route.target,api.focus===enemies[0]]
    window.testGate=()=>{
      wave=1
      clear()
      spawn()
      withdraw()
    }
    return api
  }`,
    )
    await r.fulfill({ response, body })
  })
  await page.goto(devOrigin)
  await page.getByText('Fleet offline · Retry').click({ timeout: 5000 })
  await page.waitForSelector('#daily:enabled')
  assert.equal(attempts, 2)
  const rows = await page.evaluate(() => window.inspectRoute())
  assert.equal(rows.length, 12)
  for (const [name, idle, pass, miss, drift] of rows) {
    assert.equal(drift, 'miss', name + ' should require steering')
    assert.equal(
      idle,
      ['Ice gap', 'Fly through'].includes(name) ? 'pass' : 'miss',
    )
    assert.equal(pass, 'pass')
    assert.equal(miss, 'miss')
  }
  await page.click('#play')
  await page.keyboard.press('Enter')
  await page.waitForSelector('body[data-phase=play]', { state: 'attached' })
  await page.evaluate(() => window.testGate())
  await page.waitForSelector('#target.gate')
  await page.screenshot({ path: artifact('echofall-route-test.jpg') })
  await page.keyboard.down('r')
  await page.keyboard.down('Shift')
  await page.waitForFunction(
    () => document.querySelector('#message').textContent.includes('Linked'),
    null,
    { timeout: 4500 },
  )
  await page.keyboard.up('Shift')
  await page.keyboard.up('r')
  await page.evaluate(() => window.contested())
  await page.waitForFunction(() => gateState()[1])
  await page.waitForTimeout(700)
  await page.keyboard.press('t')
  await page.waitForTimeout(150)
  assert.deepEqual(await page.evaluate(() => gateState()), [true, false, true])
  await page.keyboard.press('t')
  assert.deepEqual(await page.evaluate(() => gateState()), [true, true, false])
  await page.keyboard.press('g')
  await page.waitForFunction(() => !gateState()[0])
  assert.deepEqual(errors, [])
  console.log(
    'Fleet retry, six gate rules, timeout and live boost pass verified',
  )
} finally {
  await browser.close()
}
