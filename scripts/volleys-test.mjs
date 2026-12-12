import { devOrigin } from './test-origin.mjs'
import { chromium } from 'playwright'
import assert from 'node:assert/strict'

const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const zone of [1, 3, 5]) {
    const p = await browser.newPage()
    await p.addInitScript(() =>
      localStorage.setItem('echo-intro-port-mercy-15', 'seen'),
    )
    await p.route('**/combat.js*', async (route) => {
      const response = await route.fetch()
      const body = (await response.text())
        .replace(
          'points = bank',
          `zone=${zone};wave=${zone === 5 ? 0 : 2};points = bank`,
        )
        .replace(
          "const rule = api.daily ? dailyRule : ''",
          "const rule = window.rule || ''",
        )
        .replace(
          '  return api\n}',
          `
 window.testRelays=()=>{
   clear()
   wave=2
   spawn()
   active=true
   immune=100
   const core=enemies[0]
   const step=()=>api.update(1/60,()=>false,new V(),new V())
   const hit=e=>{
     bolt(e.group.position,new V(0,0,-385),true,e)
     step()
   }
   const results=[]
   for(const remaining of [2,1,0]){
     core.hp=core.max*(.55+.15*remaining)+.1
     hit(core)
     step()
     const relay=enemies.find(e=>e.guard)
     results.push([core.plates,!!relay])
     if (!relay)continue
     if($('remaining').textContent!=='BREAK SOLAR RELAY')throw Error('Missing relay objective')
     if(!remaining && !($('warning').textContent.includes('PULSE')))throw Error('Core failed to charge')
     const hp=core.hp
     hit(core)
     if(core.hp!==hp)throw Error('Relay did not shield core')
     relay.hp=1
     hit(relay)
     hit(core)
     if(core.hp>=hp)throw Error('Destroyed relay kept blocking hits')
   }
   return results
 }
 window.testCadence=(hz,level,overdrive)=>{
   active=true
   immune=200
   build[2]=level
   rapid=overdrive?100:0
   const dt=1/hz
   const tick=held=>api.update(dt,key=>held && key==='Space',new V(),new V())
   for(const e of enemies){e.hp=1e7;e.fire=200}
   for(let i=0;i<hz;i++)tick(false)
   const start=api.stats.shots
   tick(true)
   tick(true)
   const opening=api.stats.shots-start
   for(let i=2;i<hz*5;i++)tick(true)
   return [opening,api.stats.shots-start]
 }
 window.testSolar=(hz,fast,interrupt)=>{
   window.rule=fast?'Hot pursuit':''
   active=true
   immune=200
   const original=audio.signal
   const cues=[]
   audio.signal=(name,pan,kind)=>{if(name==='warning')cues.push(kind)}
   const e=enemies[0]
   for(const ship of enemies)ship.fire=100
   Object.assign(e,{kind:7,volley:0,fire:.5,tell:false})
   hazardTime=0
   nextHazard=age+(interrupt?.22:0)
   let frames=0,solar=false
   try{
     for(let i=0;i<hz*4;i++){
       api.update(1/hz,()=>false,new V(),new V())
       const label=$('warning').textContent
       if(label.includes('SOLAR FRONT'))solar=true
       if(e.volley)return {solar,frames,cues}
       frames=label.includes('LANCER')?frames+1:0
     }
     throw Error('Lancer did not resume after solar front')
   }finally{audio.signal=original}
 }
 window.testFury=()=>{
   const e=enemies[0]
   deploy(1,false)
   const escort=enemies.at(-1)
   const finish=core=>{
     core.hp=1
     bolt(core.group.position,new V(0,0,-385),true,core)
     api.update(1/60,()=>false,new V(),new V())
   }
   const kills=api.stats.kills
   finish(enemies[1])
   if(!escort.hp || !enemies.includes(escort) || !enemies.includes(e))throw Error('Premature retreat')
   e.volley=3
   e.fire=.05
   e.tell=true
   const cues=[]
   const original=audio.signal
   audio.signal=(name,pan,kind)=>{if(name==='warning')cues.push(kind)}
   try {
     let frames=0
     for(let i=0;i<120;i++){
       api.update(1/60,()=>false,new V(),new V())
       if($('warning').textContent.includes('FURY'))frames++
       if($('warning').textContent.includes('CROSSFIRE')) throw Error('Solo crossfire')
     }
     const result=[e.name,e.volley,cues.slice(),frames]
     escort.group.position.set(1800,0,0)
     finish(e)
     if(enemies.length || reserves || escort.hp || api.stats.kills!==kills+2)throw Error('Escort cleanup or score failed')
     for(let i=0;i<90 && !api.waiting;i++)api.update(1/60,()=>false,new V(),new V())
     if(!api.waiting)throw Error('No refit after final core')
     return result
   }finally{audio.signal=original}
 }
 window.testSpecial=(hz,fast,reverse,blocked)=>{
   const e=enemies[0]
   const cues=[]
   const original=audio.signal
   audio.signal=(name,pan,kind)=>{if(name==='warning')cues.push(kind)}
   window.rule=fast?'Hot pursuit':''
   active=true
   immune=100
   e.reverse=e.drop=reverse
   e.volley=0
   e.tell=false
   if(enemies[1])enemies[1].fire=100
   const step=()=>api.update(1/hz,()=>false,new V(),new V())
   try{
     for(let i=0;i<3;i++){e.fire=0;step()}
     if(e.volley!==3||cues.length)throw Error('Unexpected cadence before fourth volley')
     e.fire=.63
     hazardTime=blocked?1:0
     let frames=0
     for(let tick=0;tick<hz*3;tick++){
       if(tick===hz)hazardTime=0
       step()
       if(e.volley===4)return {frames,cues,recovery:e.fire}
       if($('warning').textContent.includes(zone===1?'SPIRAL':'CROSSFIRE'))frames++
     }
     throw Error('Fourth volley missing')
   }finally{audio.signal=original;hazardTime=0}
 }
 return api\n}`,
        )
      assert.ok(
        body.includes('window.testSpecial=') && body.includes('window.rule ||'),
      )
      await route.fulfill({ response, body })
    })
    await p.goto(devOrigin)
    await p.click('#play')
    await p.keyboard.press('Enter')
    await p.waitForSelector('body[data-phase=play]', { state: 'attached' })
    if (zone === 5) {
      const rows = await p.evaluate(() => {
        const out = []
        for (const hz of [15, 30, 60])
          for (const fast of [true, false])
            for (const interrupt of [true, false])
              out.push({
                hz,
                fast,
                interrupt,
                ...window.testSolar(hz, fast, interrupt),
              })
        return out
      })
      for (const row of rows) {
        assert.ok(row.solar && row.frames / row.hz >= 0.6, JSON.stringify(row))
        assert.deepEqual(row.cues.slice(-2), [2, 1])
      }
      console.log(rows.length, 'Sunspire Lancer overlaps passed')
      const relays = await p.evaluate(() => window.testRelays())
      assert.deepEqual(relays, [
        [2, true],
        [1, false],
        [0, true],
      ])
      console.log(
        'Solar relays block damage until destroyed. Exposed core charges immediately.',
      )
      await p.close()
      continue
    }
    const rows = await p.evaluate(() => {
      const out = []
      for (const hz of [15, 30, 60])
        for (const fast of [false, true])
          for (const reverse of [false, true])
            for (const blocked of [false, true])
              out.push({
                hz,
                fast,
                reverse,
                blocked,
                ...window.testSpecial(hz, fast, reverse, blocked),
              })
      return out
    })
    for (const row of rows) {
      assert.ok(row.frames / row.hz >= 0.6, JSON.stringify(row))
      assert.deepEqual(row.cues, [zone === 1 ? 5 : 6])
      if (zone === 1)
        assert.ok(
          Math.abs(row.recovery - (0.88 * (row.reverse ? 0.81 : 1) + 0.48)) <
            1e-5,
        )
    }
    console.log(
      zone,
      rows.length,
      'specials passed, shortest warning',
      Math.min(...rows.map((r) => r.frames / r.hz)),
    )
    if (zone === 1) {
      for (const hz of [30, 60, 120]) {
        for (const level of [0, 1, 4])
          for (const rapid of [false, true]) {
            const [opening, count] = await p.evaluate(
              (args) => window.testCadence(...args),
              [hz, level, rapid],
            )
            const expected = (5 * (1 + level * 0.15)) / (rapid ? 0.065 : 0.13)
            assert.equal(opening, 1, 'No stored shots after idle')
            assert.ok(
              Math.abs(count - expected) < 1.01,
              JSON.stringify({ hz, level, rapid, count, expected }),
            )
            console.log('5s fire rate', hz, level, rapid, count)
          }
      }
    }
    if (zone === 3) {
      const [name, volley, cues, frames] = await p.evaluate(() =>
        window.testFury(),
      )
      assert.equal(name, 'Fury')
      assert.equal(volley, 1)
      assert.ok(frames >= 36)
      assert.deepEqual(cues, [7])
      console.log(
        'Fury cancels crossfire. Escorts withdraw only after both cores fall, refit opens.',
      )
    }
    await p.close()
  }
} finally {
  await browser.close()
}
