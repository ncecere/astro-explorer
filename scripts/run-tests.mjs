import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createServer } from 'vite'

const suites = [
  'properties',
  'collisions',
  'cover',
  'audio',
  'playlist',
  'credits',
  'menus',
  'hud',
  'pickups',
  'controls',
  'routes',
  'checkpoints',
  'regions',
  'gamepad',
  'pulse',
  'volleys',
  'check',
  'test',
  'intro',
]
const requested = process.argv.slice(2)
const selected = requested.length ? requested : suites
for (const name of selected) {
  if (!suites.includes(name))
    throw new Error(`Unknown suite "${name}". Choose from ${suites.join(', ')}`)
}
if (process.env.URL)
  throw new Error(
    'npm test uses instrumented dev sources. To test a deployment, run URL=… node scripts/test.mjs directly.',
  )

let server, cacheDir
try {
  if (selected.some((name) => name !== 'properties')) {
    cacheDir = await mkdtemp(join(tmpdir(), 'echofall-test-'))
    // A fresh checkout should exercise the built-in score, even on a host with private tracks.
    server = await createServer({
      configFile: false,
      envFile: false,
      cacheDir,
      logLevel: 'error',
      server: { host: '127.0.0.1', port: 0, hmr: false, watch: null },
    })
    await server.listen()
    process.env.ECHOFALL_TEST_ORIGIN = server.resolvedUrls.local[0].replace(
      /\/$/,
      '',
    )
    console.log(
      'Testing',
      process.cwd(),
      'at',
      process.env.ECHOFALL_TEST_ORIGIN,
    )
  }
  for (const name of selected) {
    const start = performance.now()
    const file = ['controls', 'check', 'test'].includes(name)
      ? name
      : name + '-test'
    console.log(`\nRunning ${name}`)
    const child = spawn(process.execPath, [`scripts/${file}.mjs`], {
      stdio: 'inherit',
    })
    const code = await new Promise((resolve, reject) =>
      child.on('error', reject).on('exit', resolve),
    )
    if (code !== 0) {
      console.error(`Failed. Rerun with npm test -- ${name}`)
      process.exitCode = code || 1
      break
    }
    console.log(
      `PASS ${name} (${((performance.now() - start) / 1000).toFixed(1)}s)`,
    )
  }
} finally {
  await server?.close()
  if (cacheDir) await rm(cacheDir, { recursive: true, force: true })
}
