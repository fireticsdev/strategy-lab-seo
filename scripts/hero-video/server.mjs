import http from 'node:http'
import { readFile } from 'node:fs/promises'
import { extname, join, normalize } from 'node:path'
const root = new URL('.', import.meta.url).pathname
const types = { '.html': 'text/html', '.js': 'text/javascript', '.mjs': 'text/javascript' }
http.createServer(async (req, res) => {
  const path = normalize(join(root, decodeURIComponent(req.url.split('?')[0])))
  if (!path.startsWith(root)) { res.writeHead(403).end(); return }
  try { const body = await readFile(path); res.writeHead(200, { 'content-type': types[extname(path)] ?? 'application/octet-stream' }).end(body) }
  catch { res.writeHead(404).end() }
}).listen(4599, '127.0.0.1')
