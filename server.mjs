import { createServer } from 'node:http'
import next from 'next'
import mongoose from 'mongoose'
import jwt from 'jsonwebtoken'
import dotenv from 'dotenv'
import { WebSocketServer } from 'ws'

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
const userSchema = new mongoose.Schema({}, { strict: false, collection: 'users' })
userSchema.statics.findAuthState = function (id) {
  return this.findById(id).select('tokenVersion isAdmin').lean()
}
const User = mongoose.models.User || mongoose.model('User', userSchema)
const ChatMessage =
  mongoose.models.ChatMessage ||
  mongoose.model(
    'ChatMessage',
    new mongoose.Schema(
      {
        sender: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true
        },
        recipient: {
          type: mongoose.Schema.Types.ObjectId,
          ref: 'User',
          required: true
        },
        body: { type: String, required: true, trim: true, maxlength: 2000 }
      },
      { timestamps: true, collection: 'chatmessages' }
    )
  )

const clients = new Set()
const safeUser = (user) => ({
  id: String(user._id),
  username: user.username || '',
  fullName: user.fullName || ''
})
const serialize = (message) => ({
  id: String(message._id),
  body: message.body,
  createdAt: message.createdAt,
  sender: safeUser(message.sender),
  recipient: safeUser(message.recipient)
})

const authenticate = async (token) => {
  if (!token || !process.env.SECURITY_JM) return null
  try {
    const claims = jwt.verify(token, process.env.SECURITY_JM, {
      algorithms: ['HS256']
    })
    if (!claims?.id || claims.sv !== release) return null
    const user = await User.findById(claims.id)
      .select('_id username fullName tokenVersion isAdmin')
      .lean()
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

await app.prepare()
const server = createServer((req, res) => handle(req, res))
const wss = new WebSocketServer({ noServer: true })

server.on('upgrade', async (request, socket, head) => {
  const url = new URL(request.url, `http://${request.headers.host}`)
  if (url.pathname !== '/ws') return
  try {
    if (mongoose.connection.readyState !== 1)
      await mongoose.connect(uri, {
        serverSelectionTimeoutMS: 5000,
        maxPoolSize: 10
      })
    const user = await authenticate(url.searchParams.get('token'))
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
  clients.add(ws)
  ws.send(JSON.stringify({ type: 'ready' }))
  ws.on('message', async (raw) => {
    try {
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
      )
        return
      const recipient = await User.findById(recipientId)
        .select('_id username fullName')
        .lean()
      if (!recipient) return
      const sender = {
        _id: user._id,
        username: user.username,
        fullName: user.fullName
      }
      const message = await ChatMessage.create({
        sender: sender._id,
        recipient: recipient._id,
        body
      })
      broadcast({ ...message.toObject(), sender, recipient })
    } catch {
      /* Ignore malformed client frames. */
    }
  })
  ws.on('close', () => clients.delete(ws))
})

server.listen(port, () =>
  console.log(`> JM Panel listening at http://localhost:${port}`)
)
