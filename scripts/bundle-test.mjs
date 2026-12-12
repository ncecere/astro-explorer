import { createServer } from 'node:http'
import { once } from 'node:events'
import sirv from 'sirv'

// Serve only built files. No Vite transforms, dev probes or local soundtrack.
const server = createServer(sirv('dist'))
try {
  server.listen(0, '127.0.0.1')
  await once(server, 'listening')
  process.env.URL = 'http://127.0.0.1:' + server.address().port
  console.log('Smoke testing dist at', process.env.URL)
  await import('./test.mjs')
} finally {
  server.close()
}
