/**
 * Database startup. Runs once, before the first request.
 * Legacy cleanups run before the server accepts requests.
 */
import mongoose from 'mongoose'
import dotenv from 'dotenv'
import { ensureAttendanceIndexes } from '../models/attendance.model'
import { dropLegacyEmail, migrateUsers } from '../models/users.model'
import { notifyUsersOfRelease } from '../utils/releaseNotification'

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
  await mongoose.connect(getMongoUri(), { serverSelectionTimeoutMS: 15000 })

  // These are maintenance tasks, not prerequisites for serving an API request.
  // Running them in the request path made every serverless cold start wait for
  // index inspection, migrations, and push notifications.
  Promise.all([
    ensureAttendanceIndexes(),
    migrateUsers(),
    dropLegacyEmail(),
    notifyUsersOfRelease()
  ]).catch((error) => {
    console.error(`Mantenimiento de base de datos fallido: ${error.message}`)
  })

  console.log(
    `Se ha conectado correctamente a la base de datos ${mongoose.connection.name}`
  )
}
export default connection
