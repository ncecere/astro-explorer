import { album } from './score-list.js'
const keyOf = (name) =>
  name
    .normalize('NFD')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '')
// Keep licensed music on the listener's device. Never upload selected files.
const tracks = [
  ['lepopee', 'L’epopée · Gérald Olivieri'],
  ['flesh', 'Flesh · Soundroll'],
  ['turnitup', 'Turn It Up · Soundroll'],
  ['bricks', 'Bricks · Soundroll'],
  ['deviation', 'Deviation · Evgeny Bardyuzha'],
]
const packStart = tracks.length
for (const [name] of album) tracks.push([keyOf(name), name])
function library(write) {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open('echofall-music', 1)
    request.onupgradeneeded = () => request.result.createObjectStore('playlist')
    request.onerror = () => reject(request.error)
    request.onsuccess = () => {
      const db = request.result
      const tx = db.transaction('playlist', write ? 'readwrite' : 'readonly')
      const store = tx.objectStore('playlist')
      const result = write ? store.put(write, 'tracks') : store.get('tracks')
      tx.oncomplete = () => {
        db.close()
        resolve(result.result)
      }
      tx.onabort = () => {
        db.close()
        reject(tx.error)
      }
    }
  })
}
export function playlist(pack) {
  const input = document.getElementById('songs')
  const status = document.getElementById('songsStatus')
  const clear = document.getElementById('clearSongs')
  let files = [],
    revision = 0
  function apply(next) {
    files = next
    revision++
    pack.setFiles(files.slice(packStart))
    clear.hidden = !files.some(Boolean)
    status.textContent =
      files.flatMap((f, i) => (f ? [tracks[i][1]] : [])).join(' · ') ||
      'No imported files'
  }
  library()
    .then((saved) => {
      if (saved && !revision) apply(saved)
    })
    .catch(() => {})
  async function save(next) {
    apply(next)
    try {
      await library(next)
    } catch {
      status.textContent += ' · Session only'
    }
  }
  input.onchange = () => {
    const next = files.slice()
    let found = false
    for (const file of input.files) {
      const name = keyOf(file.name)
      const i = tracks.findIndex(([key]) => name.includes(key))
      if (i < 0) continue
      next[i] = file
      found = true
    }
    input.value = ''
    if (found) {
      if (next.slice(packStart).some(Boolean)) pack.enable(true)
      save(next)
    } else
      status.textContent =
        'No matching titles. Keep the track names in the filenames.'
  }
  clear.onclick = () => {
    pack.enable(false)
    save([])
  }
  return (title, sector) => {
    const index = title ? 0 : 1 + (sector % 4)
    return files[index]
      ? { file: files[index], id: 'local-' + revision + '-' + index }
      : null
  }
}
