import { createServer } from 'node:http'
import { clearMapperData, importMapperData, initializeDatabase, readMapperData } from './database.js'

const port = Number(process.env.PORT ?? 8787)

initializeDatabase()

function getAllowedOrigin(request) {
  const origin = request.headers.origin
  if (origin?.startsWith('http://127.0.0.1:') || origin?.startsWith('http://localhost:')) {
    return origin
  }
  return 'http://127.0.0.1:5173'
}

function sendJson(request, response, status, body) {
  response.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Access-Control-Allow-Origin': getAllowedOrigin(request),
    'Access-Control-Allow-Methods': 'GET,POST,OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type',
  })
  response.end(JSON.stringify(body))
}

function readBody(request) {
  return new Promise((resolve, reject) => {
    let body = ''
    request.setEncoding('utf8')
    request.on('data', (chunk) => {
      body += chunk
      if (body.length > 5_000_000) {
        reject(new Error('Request body exceeds 5MB limit'))
        request.destroy()
      }
    })
    request.on('end', () => resolve(body))
    request.on('error', reject)
  })
}

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url ?? '/', `http://${request.headers.host}`)

    if (request.method === 'OPTIONS') {
      sendJson(request, response, 204, {})
      return
    }

    if (request.method === 'GET' && url.pathname === '/api/mapper-data') {
      sendJson(request, response, 200, readMapperData())
      return
    }

    if (request.method === 'POST' && url.pathname === '/api/import-json') {
      const rawBody = await readBody(request)
      const payload = JSON.parse(rawBody)
      const data = payload?.data ?? payload
      const nextData = importMapperData(data)
      sendJson(request, response, 200, {
        data: nextData,
        message: 'JSON imported into SQLite.',
      })
      return
    }

    if (request.method === 'POST' && url.pathname === '/api/clear-data') {
      const nextData = clearMapperData()
      sendJson(request, response, 200, {
        data: nextData,
        message: 'All SQLite project data cleared.',
      })
      return
    }

    sendJson(request, response, 404, { error: 'Route not found' })
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown server error'
    sendJson(request, response, 400, { error: message })
  }
})

server.listen(port, '127.0.0.1', () => {
  console.log(`SQLite API listening at http://127.0.0.1:${port}`)
})
