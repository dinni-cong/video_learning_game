// Serve only the self-contained production bundle.
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
const page = await readFile(new URL('./dist/index.html', import.meta.url))
createServer((req, res) => {
  if (!['GET', 'HEAD'].includes(req.method)) {
    return res.writeHead(405).end()
  }
  if (!['/', '/index.html'].includes(req.url.split('?')[0])) {
    return res.writeHead(404).end()
  }
  res.writeHead(200, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': page.length,
    'Cache-Control': 'no-cache',
  })
  res.end(req.method === 'HEAD' ? undefined : page)
}).listen(Number(process.env.PORT) || 3000, '0.0.0.0')
