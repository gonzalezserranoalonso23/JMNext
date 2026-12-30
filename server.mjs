import { createServer } from 'node:http'
import next from 'next'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
import { WebSocketServer } from 'ws'
import webPush from 'web-push'

dotenv.config({ path: ['.env.local', '.env'], quiet: true })
const dev = process.env.NODE_ENV !== 'production'
const port = Number(process.env.PORT || 3000)
const app = next({ dev, webpack: true })
const handle = app.getRequestHandler()
const release =
  process.env.JM_RELEASE_VERSION || 'jm-panel-2026-11-25-simplified'

const uri =
  process.env.MONGODB_URI ||
  `mongodb+srv://${encodeURIComponent(process.env.MONGO_USER || '')}:${encodeURIComponent(process.env.MONGO_PASSWORD || '')}@cluster0.c1x9mou.mongodb.net/${encodeURIComponent(process.env.MONGO_DB_NAME || '')}?appName=Cluster0&retryWrites=true&w=majority`
// Do not register partial Mongoose models before Next loads the API. Native
// collections keep the API's complete schemas and statics intact.
const users = () => mongoose.connection.collection('users')
const chatMessages = () => mongoose.connection.collection('chatmessages')
const pushSubscriptions = () =>
  mongoose.connection.collection('pushsubscriptions')

const clients = new Set()
const safeUser = (user) => ({
  id: String(user._id),
  username: user.username || '',
  fullName: user.fullName || ''
})
const serialize = (message) => ({
  id: String(message._id),
  body: message.body,
  createdAt:
    message.createdAt ||
    (typeof message._id?.getTimestamp === 'function'
      ? message._id.getTimestamp()
      : mongoose.isValidObjectId(message._id)
        ? new mongoose.Types.ObjectId(message._id).getTimestamp()
        : null),
  sender: safeUser(message.sender),
  recipient: safeUser(message.recipient)
})

const parseCookies = (header = '') =>
  Object.fromEntries(
    header
      .split(';')
      .map((part) => part.trim().split('='))
      .filter(([name, value]) => name && value)
      .map(([name, ...value]) => {
        try {
          return [name, decodeURIComponent(value.join('='))]
        } catch {
          return [name, '']
        }
      })
  )

const tokenFromWebSocketProtocol = (header = '') => {
  const protocol = header.split(',')[0]?.trim() || ''
  if (!protocol.startsWith('jm-auth.')) return ''
  return protocol.slice('jm-auth.'.length)
}

let pushConfigured = false
const configurePush = () => {
  if (pushConfigured) return true
  const publicKey = String(process.env.VAPID_PUBLIC_KEY || '').trim()
  const privateKey = String(process.env.VAPID_PRIVATE_KEY || '').trim()
  const subject = String(
    process.env.VAPID_SUBJECT || 'mailto:contacto@localhost'
  ).trim()
  if (!publicKey || !privateKey) return false
  webPush.setVapidDetails(subject, publicKey, privateKey)
  pushConfigured = true
  return true
}

const sendChatPush = async (message) => {
  if (!configurePush()) return
  const subscriptions = await pushSubscriptions()
    .find({ user: new mongoose.Types.ObjectId(message.recipient._id) })
    .toArray()
  const results = await Promise.all(
    subscriptions.map(async (subscription) => {
      try {
        await webPush.sendNotification(
          { endpoint: subscription.endpoint, keys: subscription.keys },
          JSON.stringify({
            title: `Mensaje de ${message.sender.fullName || message.sender.username}`,
            body: message.body,
            url: '/chat',
            tag: `chat-${message.sender._id}`
          })
        )
        return 'sent'
      } catch (error) {
        if ([401, 403, 404, 410].includes(error.statusCode)) {
          await pushSubscriptions().deleteOne({ _id: subscription._id })
          return 'stale'
        }
        console.error(
          'Push de chat rechazado:',
          error.statusCode || error.message
        )
        return 'failed'
      }
    })
  )
  return results.reduce(
    (summary, result) => ({ ...summary, [result]: summary[result] + 1 }),
    { sent: 0, stale: 0, failed: 0 }
  )
}

const authenticate = async (token) => {
  if (!token || !process.env.SECURITY_JM) return null
  try {
    const claims = jwt.verify(token, process.env.SECURITY_JM, {
      algorithms: ['HS256']
    })
    if (!claims?.id || claims.sv !== release) return null
    if (!mongoose.isValidObjectId(claims.id)) return null
    const user = await users().findOne(
      { _id: new mongoose.Types.ObjectId(claims.id) },
      { projection: { username: 1, fullName: 1, tokenVersion: 1, isAdmin: 1 } }
    )
    if (!user || (user.tokenVersion ?? 0) !== (claims.tv ?? 0)) return null
    return user
  } catch {
    return null
  }
}

const broadcast = (message) => {
  const sender = String(message.sender._id)
  const recipient = String(message.recipient._id)
  for (const client of clients) {
    if (client.readyState !== 1) continue
    if (client.userId === sender || client.userId === recipient)
      client.send(
        JSON.stringify({ type: 'chat:message', message: serialize(message) })
      )
  }
}

const sendSocketError = (ws, message) => {
  if (ws.readyState === 1)
    ws.send(JSON.stringify({ type: 'chat:error', message }))
}

await app.prepare()

// Warm up MongoDB before accepting the first browser request. Without this,
// the dashboard cards can all wait on the same cold connection at startup.
if (mongoose.connection.readyState !== 1) {
  try {
    await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      maxPoolSize: 10,
      minPoolSize: 2
    })
  } catch (error) {
    console.error(
      `No se pudo precalentar la conexión a MongoDB: ${error.message}`
    )
  }
}

const server = createServer((req, res) => handle(req, res))
const wss = new WebSocketServer({
  noServer: true,
  maxPayload: 64 * 1024,
  handleProtocols: (protocols) => [...protocols][0] || false
})

server.on('upgrade', async (request, socket, head) => {
  const url = new URL(request.url, `http://${request.headers.host}`)
  if (url.pathname !== '/ws') return
  try {
    if (mongoose.connection.readyState !== 1)
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 10
      })
    const token =
      parseCookies(request.headers.cookie || '')['jm-auth'] ||
      tokenFromWebSocketProtocol(
        request.headers['sec-websocket-protocol'] || ''
      )
    const user = await authenticate(token)
    if (!user) {
      socket.write('HTTP/1.1 401 Unauthorized\r\n\r\n')
      socket.destroy()
      return
    }
    wss.handleUpgrade(request, socket, head, (ws) =>
      wss.emit('connection', ws, user)
    )
  } catch {
    socket.destroy()
  }
})

wss.on('connection', (ws, user) => {
  ws.userId = String(user._id)
  ws.isAlive = true
  ws.messageTimes = []
  clients.add(ws)
  ws.send(JSON.stringify({ type: 'ready' }))
  ws.on('pong', () => {
    ws.isAlive = true
  })
  ws.on('message', async (raw) => {
    try {
      const now = Date.now()
      ws.messageTimes = ws.messageTimes.filter((time) => now - time < 10_000)
      if (ws.messageTimes.length >= 30) {
        ws.close(1008, 'Too many messages')
        return
      }
      ws.messageTimes.push(now)
      const data = JSON.parse(raw.toString())
      if (data.type !== 'chat:send') return
      const body = typeof data.body === 'string' ? data.body.trim() : ''
      const recipientId =
        typeof data.recipientId === 'string' ? data.recipientId : ''
      if (
        !body ||
        body.length > 2000 ||
        !mongoose.isValidObjectId(recipientId) ||
        recipientId === ws.userId
      ) {
        sendSocketError(ws, 'El mensaje o destinatario no es válido')
        return
      }
      const recipient = await users().findOne(
        { _id: new mongoose.Types.ObjectId(recipientId) },
        { projection: { username: 1, fullName: 1 } }
      )
      if (!recipient) {
        sendSocketError(ws, 'El destinatario no existe')
        return
      }
      const sender = {
        _id: user._id,
        username: user.username,
        fullName: user.fullName
      }
      const messageNow = new Date()
      const message = {
        _id: new mongoose.Types.ObjectId(),
        sender: sender._id,
        recipient: recipient._id,
        body,
        readAt: null,
        createdAt: messageNow,
        updatedAt: messageNow
      }
      await chatMessages().insertOne(message)
      const payload = { ...message, sender, recipient }
      broadcast(payload)
      sendChatPush(payload).catch((error) => {
        console.error(
          'No se pudo enviar el aviso push del chat:',
          error.message
        )
      })
    } catch (error) {
      console.error('Error procesando mensaje WebSocket:', error.message)
      sendSocketError(ws, 'No se pudo enviar el mensaje')
    }
  })
  ws.on('close', () => clients.delete(ws))
})

const heartbeat = setInterval(() => {
  for (const client of clients) {
    if (client.isAlive === false) {
      clients.delete(client)
      client.terminate()
      continue
    }
    client.isAlive = false
    client.ping()
  }
}, 30_000)
heartbeat.unref?.()

server.listen(port, () =>
  console.log(`> JM Panel listening at http://localhost:${port}`)
)
