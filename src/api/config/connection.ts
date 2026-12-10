/**
 * Database startup. Runs once, before the first request.
 * Legacy cleanups run before the server accepts requests.
 */
import mongoose from 'mongoose'
import dotenv from 'dotenv'
import { ensureAttendanceIndexes } from '../models/attendance.model'
import { dropLegacyEmail, migrateUsers } from '../models/users.model'

dotenv.config({ quiet: true })

// Atlas uses MONGODB_URI. Loose variables stay for older environments.
export const getMongoUri = () => {
  if (process.env.MONGODB_URI) return process.env.MONGODB_URI
  const { MONGO_USER, MONGO_PASSWORD, MONGO_DB_NAME } = process.env
  const user = encodeURIComponent(MONGO_USER || '')
  const password = encodeURIComponent(MONGO_PASSWORD || '')
  const database = encodeURIComponent(MONGO_DB_NAME || '')
  return `mongodb+srv://${user}:${password}@cluster0.c1x9mou.mongodb.net/${database}?appName=Cluster0&retryWrites=true&w=majority`
}

const connection = async () => {
  if (mongoose.connection.readyState === 1) return

  await mongoose.connect(getMongoUri(), {
    serverSelectionTimeoutMS: 8000,
    connectTimeoutMS: 8000,
    maxPoolSize: 10
  })

  // These are maintenance tasks, not prerequisites for serving an API request.
  // Running them in the request path made every serverless cold start wait for
  // index inspection and migrations.
  // Maintenance is not part of serving the first request. Defer it so index
  // inspection/migrations do not compete with the first authenticated query
  // after a serverless cold start.
  setTimeout(() => {
    Promise.all([
      ensureAttendanceIndexes(),
      migrateUsers(),
      dropLegacyEmail()
    ]).catch((error) => {
      console.error(`Mantenimiento de base de datos fallido: ${error.message}`)
    })
  }, 0)

  console.log(
    `Se ha conectado correctamente a la base de datos ${mongoose.connection.name}`
  )
}
export default connection
