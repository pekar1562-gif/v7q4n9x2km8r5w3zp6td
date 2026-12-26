import { defineConfig } from 'vite'
import { readFileSync, existsSync } from 'node:fs'
import { resolve } from 'node:path'

// A loopback-only shortcut. Neither the key nor this endpoint is part of dist.
function localAccess(server) {
  server.middlewares.use((request, response, next) => {
    if (!request.url.split('?')[0].endsWith('/__local_letter')) return next()
    const file = resolve('private/access.txt')
    const host = request.headers.host?.split(':')[0]
    const local = ['127.0.0.1', '::1', '::ffff:127.0.0.1'].includes(request.socket.remoteAddress)
    const sameOrigin = request.headers['sec-fetch-site'] === 'same-origin'
    if (!local || !sameOrigin || !['localhost', '127.0.0.1'].includes(host) || !existsSync(file)) {
      response.writeHead(404).end()
      return
    }
    response.writeHead(200, { 'Content-Type': 'text/plain', 'Cache-Control': 'no-store' })
    response.end(readFileSync(file, 'utf8').trim())
  })
}

export default defineConfig({
  base: process.env.PAGES_BASE || './',
  server: { cors: false, fs: { deny: ['**/private/**', '.env', '.env.*', '**/.git/**'] } },
  preview: { cors: false },
  plugins: [
    { name: 'local-access', configureServer: localAccess, configurePreviewServer: localAccess },
  ],
  build: {
    rollupOptions: {
      input: { main: resolve('index.html'), preview: resolve('preview.html') },
      output: { manualChunks: { three: ['three'], animation: ['gsap', 'gsap/ScrollTrigger'] } },
    },
  },
})
