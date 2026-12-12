import { artifact } from './artifact.mjs'
import { devOrigin } from './test-origin.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'
const b = await chromium.launch({ channel: 'chrome' })
try {
  const p = await b.newPage({ viewport: { width: 644, height: 1296 } })
  p.setDefaultTimeout(5000)
  await p.addInitScript(() =>
    localStorage.setItem('echo-intro-port-mercy-15', 'seen'),
  )
  await p.route('**/combat.js*', async (r) => {
    const response = await r.fetch()
    const body = (await response.text()).replace(
      '  return api\n}',
      `
 window.probe=()=>{
  const ids=Array.from({length:12},()=>nextDrop())
  hp=capacity()
  const before=points
  const pos=pilot.position
  drop(pos,1)
  collect(.01,pos)
  const scored=points-before
  drop(pos.clone().add(new V(0,0,-120)),3)
  collect(.75,pos)
  const far=drops.length
  rolling=.2
  collect(.5,pos)
  rolling=0
  return {ids,scored,far,after:drops.length}
 }
 return api
}`,
    )
    await r.fulfill({ response, body })
  })
  await p.goto(devOrigin)
  await p.click('#daily')
  await p.keyboard.press('Enter')
  await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
  const data = await p.evaluate(() => probe())
  console.log(data)
  assert.equal(data.scored, 505)
  assert.equal(data.far, 1)
  assert.equal(data.after, 0)
  for (let start of [0, 6])
    assert.equal(new Set(data.ids.slice(start, start + 6)).size, 6)
  await p.waitForTimeout(600)
  await p.screenshot({ path: artifact('portrait5.jpg') })
  await p.keyboard.press('Escape')
  await p.waitForSelector('dialog[open]')
  assert.equal(await p.evaluate(() => document.activeElement.id), 'resume')
  assert.equal(
    await p.locator('dialog article').nth(1).locator('span').count(),
    2,
  )
  await p.keyboard.press('Enter')
  await p.waitForSelector('#resumeTimer')
  for (const key of ['q', 'e', 't']) await p.keyboard.press(key)
  await p.waitForSelector('#resumeTimer', { state: 'hidden' })
  assert.match(await p.textContent('#rollLabel'), /READY/)
  await p.keyboard.press('Escape')
  await p.click('#powerHelp summary')
  assert.equal(await p.locator('#powerLegend svg:visible').count(), 6)
  await p.screenshot({ path: artifact('legend5.jpg') })
  console.log(
    'Pause focus, resume countdown, Daily hints and six pickup entries passed',
  )
} finally {
  await b.close()
}
