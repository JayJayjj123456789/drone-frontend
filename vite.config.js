import { defineConfig } from 'vite'
import { readFileSync, existsSync } from 'fs'
import { join } from 'path'

/**
 * Plugin: ดักจับ request ก่อน Vite parse HTML
 * แปลง <?!= include('File'); ?> → เนื้อหาจริงจาก File.html
 */
function gasIncludePlugin() {
  return {
    name: 'gas-include',
    configureServer(server) {
      // ใส่ middleware ก่อน Vite's internal middleware
      server.middlewares.use(async (req, res, next) => {
        const url = req.url?.split('?')[0]
        if (url !== '/' && url !== '/index.html') {
          return next()
        }

        try {
          const indexPath = join(process.cwd(), 'index.html')
          let html = readFileSync(indexPath, 'utf-8')

          // แทนที่ GAS include tags ด้วยเนื้อหาของไฟล์จริง
          html = html.replace(/<\?!=\s*include\('([^']+)'\);\s*\?>/g, (_match, filename) => {
            const filePath = join(process.cwd(), `${filename}.html`)
            if (existsSync(filePath)) {
              return readFileSync(filePath, 'utf-8')
            }
            console.warn(`[gas-include] ⚠️  ไม่พบไฟล์: ${filename}.html`)
            return `<!-- ไม่พบ ${filename}.html -->`
          })

          // ส่งต่อให้ Vite transform (inject HMR client ฯลฯ)
          html = await server.transformIndexHtml(req.url, html)

          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.statusCode = 200
          res.end(html)
        } catch (err) {
          console.error('[gas-include] Error:', err)
          next(err)
        }
      })
    }
  }
}

export default defineConfig({
  plugins: [gasIncludePlugin()],
  root: '.',
  server: {
    open: true
  }
})
