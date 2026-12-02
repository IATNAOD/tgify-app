import { createServer } from 'node:http'
import { validateInitData } from '@tgify/app/server'

const botToken = process.env.BOT_TOKEN
if (!botToken) throw new Error('Set BOT_TOKEN before running the session example')

const readBody = async (request) => {
  const chunks = []
  let total = 0
  for await (const chunk of request) {
    total += chunk.length
    // Keep the connection readable without buffering an oversized request.
    if (total <= 65_536) chunks.push(chunk)
  }
  return total <= 65_536 ? Buffer.concat(chunks).toString('utf8') : undefined
}

createServer(async (request, response) => {
  if (request.method !== 'POST' || request.url !== '/api/session') {
    response.writeHead(404).end()
    return
  }
  try {
    const raw = await readBody(request)
    if (raw === undefined) {
      response.writeHead(413).end()
      return
    }
    const { data } = validateInitData(raw, { botToken, maxAgeSeconds: 300 })
    if (!data.user) {
      response.writeHead(401).end()
      return
    }
    response.writeHead(200, { 'Content-Type': 'application/json' })
      .end(JSON.stringify({ userId: data.user.id }))
  } catch {
    response.writeHead(401).end()
  }
}).listen(8787, '127.0.0.1')
