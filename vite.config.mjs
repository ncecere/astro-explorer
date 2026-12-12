import { loadEnv } from 'vite'
import { existsSync } from 'node:fs'
import { join } from 'node:path'
import sirv from 'sirv'
import { album } from './score-list.js'

// Serve only explicitly configured recordings to this computer. The build
// and Docker contexts never import or copy the listener's music directory.
export default ({ mode }) => {
  const dir = loadEnv(mode, process.cwd(), 'ECHOFALL_').ECHOFALL_MUSIC
  function install(server) {
    if (!dir || !existsSync(dir)) return
    const serve = sirv(dir, { dev: true })
    const files = album.map(([name]) => name + '.m4a')
    server.middlewares.use((req, res, next) => {
      if (
        !['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(
          req.socket.remoteAddress,
        ) ||
        !/^(localhost|127\.0\.0\.1|\[::1\])(:\d+)?$/.test(
          req.headers.host || '',
        ) ||
        !['GET', 'HEAD'].includes(req.method)
      )
        return next()
      if (req.url === '/local-score.json') {
        res.setHeader('Content-Type', 'application/json')
        res.setHeader('Cache-Control', 'no-store')
        return res.end(
          JSON.stringify(files.map((name) => existsSync(join(dir, name)))),
        )
      }
      const id = req.url.match(/^\/local-score\/(\d)\.m4a$/)?.[1]
      if (!files[id]) return next()
      res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
      req.url = '/' + encodeURIComponent(files[id])
      serve(req, res, () => {
        res.statusCode = 404
        res.end()
      })
    })
  }
  return {
    plugins: [
      {
        name: 'private-score',
        configureServer: install,
        configurePreviewServer: install,
      },
    ],
  }
}
