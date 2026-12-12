import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

let folder
export function artifact(name) {
  if (!folder) {
    folder = mkdtempSync(join(tmpdir(), 'echofall-shots-'))
    console.log('Screenshots in', folder)
  }
  return join(folder, name)
}
