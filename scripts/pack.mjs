// Run after generating raw GLBs in Blender.
import { execFileSync } from 'node:child_process'
import { renameSync } from 'node:fs'
for (const name of [
  'iris',
  'fin0',
  'fin1',
  'fin2',
  'shrike',
  'dart',
  'wraith',
  'hornet',
  'skiff',
  'weaver',
  'phantom',
  'lancer',
]) {
  if (process.argv.length > 2 && !process.argv.slice(2).includes(name)) continue
  const path = (process.env.ECHOFALL_MODELS || 'models') + '/' + name
  execFileSync('node_modules/.bin/gltfpack', [
    '-i',
    path + '.glb',
    '-o',
    path + '.packed.glb',
    '-km',
    '-mm',
    '-cc',
    '-ce',
    'ext',
    '-si',
    name === 'skiff' ? '0.74' : '0.52',
    '-se',
    '0.0015',
    '-sp',
  ])
  renameSync(path + '.packed.glb', path + '.glb')
}
