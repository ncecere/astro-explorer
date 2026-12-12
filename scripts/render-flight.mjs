// Render offline from the shipping GLBs, with no development server or HUD.
import { build } from 'vite'
import { chromium } from 'playwright'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
import { basename } from 'node:path'
const arcade = process.argv.includes('--arcade')
const out = arcade ? '/tmp/echofall-pier' : '/tmp/echofall-flight'
await mkdir(out, { recursive: true })
const bundle = await build({
  configFile: false,
  build: {
    write: false,
    target: 'esnext',
    rollupOptions: { input: arcade ? 'scripts/pier.js' : 'scripts/flight.js' },
  },
})
const code = bundle.output.find((o) => o.isEntry).code
const browser = await chromium.launch({ channel: 'chrome' })
try {
  const p = await browser.newPage({ viewport: { width: 1920, height: 1080 } })
  p.on('pageerror', console.error)
  p.on('console', (m) => {
    if (m.type() === 'error') console.log(m.text().slice(0, 400))
  })
  await p.route('http://localhost/**', async (r) => {
    const name = basename(r.request().url())
    if (name.endsWith('.glb'))
      return r.fulfill({
        body: await readFile(
          name === 'echofall-cabinet.glb' ? '/tmp/' + name : 'models/' + name,
        ),
        contentType: 'model/gltf-binary',
      })
    if (name === 'flight.js')
      return r.fulfill({ body: code, contentType: 'text/javascript' })
    return r.fulfill({
      contentType: 'text/html',
      body: '<select id="quality"><option value="high">High</option></select><script type="module" src="flight.js"></script>',
    })
  })
  await p.goto('http://localhost/')
  await p.waitForFunction(() => !!window.frameAt)
  if (process.argv.includes('--check')) {
    const contacts = await p.evaluate(() => {
      const hits = {}
      for (let i = 0; i < 1740; i++)
        for (const key of window.frameAt(i / 60, true)) {
          const rows = (hits[key] ??= [])
          if (rows.at(-1)?.[1] === i - 1) rows.at(-1)[1] = i
          else rows.push([i, i])
        }
      return hits
    })
    if (Object.keys(contacts).length) throw new Error(JSON.stringify(contacts))
    console.log('All 1740 flight frames clear of station and ship contacts')
  } else {
    const frames = process.argv
      .slice(2)
      .filter((x) => x !== '--arcade')
      .map(Number)
    for (const i of frames.length
      ? frames
      : Array.from({ length: arcade ? 675 : 1740 }, (_, i) => i)) {
      const jpg = await p.evaluate((i) => window.frameAt(i / 60), i)
      await writeFile(
        out + '/f' + String(i).padStart(4, '0') + '.jpg',
        Buffer.from(jpg.split(',')[1], 'base64'),
      )
      if (i % 128 === 0) console.log('Frame', i)
    }
  }
} finally {
  await browser.close()
}
