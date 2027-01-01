import { createServer } from 'node:http'
import next from 'next'
import mongoose from 'mongoose'
import dotenv from 'dotenv'

dotenv.config({ path: ['.env.local', '.env'], quiet: true })
const dev = process.env.NODE_ENV !== 'production'
const port = Number(process.env.PORT || 3000)
const app = next({ dev, webpack: true })
const handle = app.getRequestHandler()

const uri =
  process.env.MONGODB_URI ||
  `mongodb+srv://${encodeURIComponent(process.env.MONGO_USER || '')}:${encodeURIComponent(process.env.MONGO_PASSWORD || '')}@cluster0.c1x9mou.mongodb.net/${encodeURIComponent(process.env.MONGO_DB_NAME || '')}?appName=Cluster0&retryWrites=true&w=majority`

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
server.listen(port, () =>
  console.log(`> JM Panel listening at http://localhost:${port}`)
)
